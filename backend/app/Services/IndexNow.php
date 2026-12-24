<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/** Tells participating search engines (Bing, Yandex and others) about changed pages. */
class IndexNow
{
    public function __construct(private Settings $settings, private SiteUrl $url) {}

    /** Ownership key, also served at /{key}.txt. Created on first use. */
    public function key(): string
    {
        return Setting::firstOrCreate(['group' => 'indexnow'], ['value' => ['key' => Str::lower(Str::random(32))]])->value['key'];
    }

    /** Submits after the response is sent, when the admin has switched it on. */
    public function changed(string ...$paths): void
    {
        if (! $this->settings->get('seo.indexNowEnabled') || ! $this->settings->get('seo.indexable') || $this->isLocal()) {
            return;
        }
        dispatch(function () use ($paths) {
            try {
                $response = app(IndexNow::class)->submit($paths);
                if ($response->failed()) {
                    Log::warning('IndexNow rejected a submission', ['status' => $response->status()]);
                }
            } catch (Throwable $e) {
                report($e);
            }
        })->afterResponse();
    }

    public function submit(array $paths): Response
    {
        $key = $this->key();

        return Http::timeout(10)->post('https://api.indexnow.org/indexnow', [
            'host' => parse_url($this->url->base(), PHP_URL_HOST),
            'key' => $key,
            'keyLocation' => $this->url->to("/{$key}.txt"),
            'urlList' => array_map(fn ($p) => $this->url->to($p), array_values(array_unique($paths))),
        ]);
    }

    /** Search engines cannot reach a development machine, so never submit from one. */
    public function isLocal(): bool
    {
        $host = (string) parse_url($this->url->base(), PHP_URL_HOST);

        return $host === 'localhost' || str_ends_with($host, '.test') || filter_var($host, FILTER_VALIDATE_IP) !== false;
    }
}

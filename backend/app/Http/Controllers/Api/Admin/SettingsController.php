<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailLog;
use App\Services\IndexNow;
use App\Services\Seo;
use App\Services\Settings;
use App\Services\SiteUrl;
use App\Services\StoreMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class SettingsController extends Controller
{
    public function __construct(private Settings $settings) {}

    public function index()
    {
        return response()->json($this->settings->forAdmin());
    }

    public function update(Request $request, string $group)
    {
        abort_unless($this->settings->has($group), 404);
        $this->settings->update($group, $request->all());

        return response()->json(collect($this->settings->forAdmin())->firstWhere('key', $group));
    }

    public function testMail(Request $request, StoreMailer $mailer)
    {
        $data = $request->validate(['to' => ['required', 'email']]);
        try {
            $mailer->sendTest($data['to']);
        } catch (Throwable $e) {
            throw ValidationException::withMessages(['to' => 'Could not send: '.Str::limit($e->getMessage(), 400)]);
        }

        return response()->json(['message' => "Test email sent to {$data['to']}."]);
    }

    public function mailLogs()
    {
        return response()->json(EmailLog::latest('id')->limit(20)->get()->map(fn ($l) => [
            'id' => (string) $l->id,
            'recipient' => $l->recipient,
            'subject' => $l->subject,
            'status' => $l->status,
            'error' => $l->error,
            'createdAt' => $l->created_at->toIso8601String(),
        ]));
    }

    public function indexing(Seo $seo, SiteUrl $url)
    {
        return response()->json([
            'sitemapUrl' => $url->to('/sitemap.xml'),
            'robotsUrl' => $url->to('/robots.txt'),
            'pageCount' => count($seo->indexablePaths()),
        ]);
    }

    public function submitIndexing(Seo $seo, IndexNow $indexNow)
    {
        $paths = array_column($seo->indexablePaths(), 'path');
        if (! $paths) {
            throw ValidationException::withMessages(['indexing' => 'Indexing is switched off for this store.']);
        }
        if ($indexNow->isLocal()) {
            throw ValidationException::withMessages(['indexing' => 'Search engines cannot reach this address. Set your public site URL first.']);
        }
        try {
            $response = $indexNow->submit($paths);
        } catch (Throwable $e) {
            throw ValidationException::withMessages(['indexing' => 'Could not reach IndexNow: '.Str::limit($e->getMessage(), 300)]);
        }
        if ($response->failed()) {
            throw ValidationException::withMessages(['indexing' => "IndexNow rejected the request (HTTP {$response->status()}). Check that your site URL is correct and public."]);
        }

        return response()->json(['message' => count($paths).' pages submitted.']);
    }
}

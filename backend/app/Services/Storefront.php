<?php

namespace App\Services;

use App\Models\Page;

/** The settings payload the browser app starts from. */
class Storefront
{
    public function __construct(private Settings $settings) {}

    public function settings(): array
    {
        return $this->settings->public() + [
            'footerPages' => Page::visible()->where('show_in_footer', true)->orderBy('sort_order')->orderBy('id')
                ->get(['slug', 'title'])->map(fn ($p) => ['label' => $p->title, 'url' => "/page/{$p->slug}"])->all(),
            'gaId' => $this->settings->get('seo.gaId'),
        ];
    }
}

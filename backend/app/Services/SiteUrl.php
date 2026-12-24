<?php

namespace App\Services;

/** Builds absolute links on the public store domain. */
class SiteUrl
{
    public function __construct(private Settings $settings) {}

    public function base(): string
    {
        return rtrim($this->settings->get('seo.siteUrl') ?: config('app.url'), '/');
    }

    /** Site paths become absolute; full URLs are returned unchanged. */
    public function to(string $path): string
    {
        return preg_match('~^https?://~i', $path) ? $path : $this->base().'/'.ltrim($path, '/');
    }
}

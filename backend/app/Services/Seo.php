<?php

namespace App\Services;

use App\Models\Game;
use App\Models\Page;
use Illuminate\Support\Str;

/**
 * Works out the search metadata of every storefront path. Used when serving the
 * page and by the browser app as visitors navigate, so the two always agree.
 */
class Seo
{
    public function __construct(private Settings $settings, private SiteUrl $url) {}

    /** @return array{status: int, title: string, description: string, canonical: string, robots: string, image: string, type: string, jsonLd: array, content: string} */
    public function forPath(string $path): array
    {
        $path = '/'.trim(parse_url($path, PHP_URL_PATH) ?: '', '/');
        $seo = $this->settings->group('seo');

        if ($path === '/') {
            $games = $this->games();

            return $this->build($path, $seo['homeTitle'], $seo['homeDescription'], [
                'rawTitle' => true,
                'jsonLd' => [$this->organization(), ['@type' => 'WebSite', 'name' => $this->siteName(), 'url' => $this->url->to('/')], $this->itemList($games)],
                'content' => $this->gameLinks($games),
            ]);
        }
        if ($path === '/games') {
            $games = $this->games();

            return $this->build($path, $seo['gamesTitle'], $seo['gamesDescription'], [
                'jsonLd' => [$this->itemList($games), $this->breadcrumbs([$seo['gamesTitle'] => '/games'])],
                'content' => $this->gameLinks($games),
            ]);
        }
        if ($path === '/track') {
            return $this->build($path, $seo['trackTitle'], $seo['trackDescription']);
        }
        if ($path === '/checkout' || preg_match('~^/order/[\w-]+$~', $path)) {
            return $this->build($path, $path === '/checkout' ? 'Checkout' : 'Order Status', '', ['noindex' => true]);
        }
        if (preg_match('~^/admin(/|$)~', $path)) {
            return $this->build($path, 'Admin', '', ['noindex' => true]);
        }
        if (preg_match('~^/game/([\w-]+)$~', $path, $m) && $game = Game::visible()->with('denominations')->firstWhere('slug', $m[1])) {
            return $this->game($game, $path, $seo);
        }
        if (preg_match('~^/page/([\w-]+)$~', $path, $m) && $page = Page::visible()->firstWhere('slug', $m[1])) {
            return $this->build($path, $page->meta_title ?: $page->title, $page->meta_description ?: $this->excerpt(strip_tags($page->html())), [
                'noindex' => $page->noindex,
                'type' => 'article',
                'jsonLd' => [$this->breadcrumbs([$page->title => $path])],
                'content' => $page->html(),
            ]);
        }

        return $this->build($path, 'Page not found', '', ['status' => 404, 'noindex' => true]);
    }

    /** Paths that belong in the sitemap, with their last change and image. */
    public function indexablePaths(): array
    {
        if (! $this->settings->get('seo.indexable')) {
            return [];
        }
        $games = Game::visible()->where('noindex', false)->ordered()->get();
        $latest = $games->max('updated_at');
        $paths = [
            ['path' => '/', 'lastmod' => $latest, 'image' => null],
            ['path' => '/games', 'lastmod' => $latest, 'image' => null],
            ['path' => '/track', 'lastmod' => null, 'image' => null],
        ];
        foreach ($games as $game) {
            $paths[] = ['path' => "/game/{$game->slug}", 'lastmod' => $game->updated_at, 'image' => $game->cover_image ?: null];
        }
        foreach (Page::visible()->where('noindex', false)->orderBy('sort_order')->get() as $page) {
            $paths[] = ['path' => "/page/{$page->slug}", 'lastmod' => $page->updated_at, 'image' => null];
        }

        return $paths;
    }

    private function game(Game $game, string $path, array $seo): array
    {
        $packages = $game->denominations->where('active', true);
        $low = $packages->min('price');
        $words = [
            '{game}' => $game->title,
            '{currency}' => $game->currency_name,
            '{publisher}' => $game->publisher,
            '{price}' => $low === null ? '' : $this->settings->money($low),
        ];
        $jsonLd = [$this->breadcrumbs([$seo['gamesTitle'] => '/games', $game->title => $path])];
        if ($packages->isNotEmpty()) {
            // No aggregateRating: the store's ratings are typed in by the admin, and
            // search engines penalise review markup that is not from real customers.
            $jsonLd[] = [
                '@type' => 'Product',
                'name' => trim("{$game->title} {$game->currency_name}"),
                'description' => $game->description ?: $game->title,
                'image' => $game->cover_image ? [$this->url->to($game->cover_image)] : [],
                'brand' => ['@type' => 'Brand', 'name' => $game->publisher ?: $game->title],
                'offers' => [
                    '@type' => 'AggregateOffer',
                    'priceCurrency' => $this->settings->get('general.currencyCode'),
                    'lowPrice' => $low,
                    'highPrice' => $packages->max('price'),
                    'offerCount' => $packages->count(),
                    'availability' => 'https://schema.org/InStock',
                    'url' => $this->url->to($path),
                ],
            ];
        }
        $rows = $packages->map(fn ($d) => '<li>'.e($d->name).': '.e($this->settings->money($d->price)).'</li>')->implode('');

        return $this->build(
            $path,
            $game->meta_title ?: strtr($seo['gameTitle'], $words),
            $game->meta_description ?: strtr($seo['gameDescription'], $words),
            [
                'noindex' => $game->noindex,
                'image' => $game->banner_image ?: $game->cover_image,
                'type' => 'product',
                'jsonLd' => $jsonLd,
                'content' => '<p>'.e($game->description)."</p><ul>{$rows}</ul>",
            ],
        );
    }

    private function build(string $path, string $title, string $description, array $extra = []): array
    {
        $seo = $this->settings->group('seo');
        $indexable = $seo['indexable'] && ! ($extra['noindex'] ?? false);
        $image = ($extra['image'] ?? '') ?: $seo['ogImage'];

        return [
            'status' => $extra['status'] ?? 200,
            'title' => ($extra['rawTitle'] ?? false) ? $title : strtr($seo['titleTemplate'], ['{title}' => $title, '{site}' => $this->siteName()]),
            'description' => $description,
            'canonical' => $this->url->to($path),
            'robots' => $indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow',
            'image' => $image ? $this->url->to($image) : '',
            'type' => $extra['type'] ?? 'website',
            'jsonLd' => $indexable ? array_map(fn ($d) => ['@context' => 'https://schema.org'] + $d, $extra['jsonLd'] ?? []) : [],
            'content' => '<h1>'.e($title).'</h1><p>'.e($description).'</p>'.($extra['content'] ?? ''),
        ];
    }

    private function games()
    {
        return Game::visible()->where('noindex', false)->ordered()->get(['id', 'slug', 'title']);
    }

    private function siteName(): string
    {
        return $this->settings->get('general.siteName');
    }

    private function organization(): array
    {
        $general = $this->settings->group('general');

        return array_filter([
            '@type' => 'Organization',
            'name' => $general['siteName'],
            'url' => $this->url->to('/'),
            'logo' => $general['logo'] ? $this->url->to($general['logo']) : null,
            'email' => $general['supportEmail'] ?: null,
            'sameAs' => $this->settings->get('seo.socialLinks') ?: null,
        ]);
    }

    private function itemList($games): array
    {
        return [
            '@type' => 'ItemList',
            'itemListElement' => $games->values()->map(fn ($g, $i) => [
                '@type' => 'ListItem', 'position' => $i + 1, 'name' => $g->title, 'url' => $this->url->to("/game/{$g->slug}"),
            ])->all(),
        ];
    }

    private function breadcrumbs(array $trail): array
    {
        $items = [];
        foreach (['Home' => '/'] + $trail as $name => $path) {
            $items[] = ['@type' => 'ListItem', 'position' => count($items) + 1, 'name' => $name, 'item' => $this->url->to($path)];
        }

        return ['@type' => 'BreadcrumbList', 'itemListElement' => $items];
    }

    private function gameLinks($games): string
    {
        return '<ul>'.$games->map(fn ($g) => '<li><a href="/game/'.e($g->slug).'">'.e($g->title).'</a></li>')->implode('').'</ul>';
    }

    private function excerpt(string $text): string
    {
        return Str::limit(Str::squish(html_entity_decode($text)), 155);
    }
}

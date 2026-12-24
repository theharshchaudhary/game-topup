<?php

namespace App\Http\Controllers;

use App\Services\IndexNow;
use App\Services\Seo;
use App\Services\Settings;
use App\Services\SiteUrl;
use App\Services\Storefront;
use Illuminate\Http\Request;

/** Serves the built browser app and the files search engines read. */
class SiteController extends Controller
{
    public function __construct(private Settings $settings, private SiteUrl $url) {}

    /** The app shell with this page's metadata already in the HTML, so crawlers need no JavaScript. */
    public function app(Request $request, Seo $seo, Storefront $storefront)
    {
        $shell = public_path('spa/index.html');
        if (! is_file($shell)) {
            return response('The storefront has not been built yet. Run "npm run build" in the frontend folder.', 503);
        }

        $page = $seo->forPath($request->path());
        $head = view('head', ['seo' => $page, 'settings' => $this->settings])->render();
        $html = file_get_contents($shell);
        // The shell carries its own title and description for the dev server.
        $html = preg_replace('~<!--seo-->.*?<!--/seo-->~s', '', $html);
        $boot = json_encode(['settings' => $storefront->settings()], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $html = strtr($html, [
            '</head>' => $head.'</head>',
            '<div id="root"></div>' => '<div id="root"></div><noscript>'.$page['content'].'</noscript><script type="application/json" id="boot">'.$boot.'</script>',
        ]);

        return response($html, $page['status'])->withHeaders([
            'Content-Type' => 'text/html; charset=utf-8',
            'Cache-Control' => 'no-cache',
            'X-Robots-Tag' => $page['robots'],
        ]);
    }

    public function sitemap(Seo $seo)
    {
        return response()->view('sitemap', ['pages' => $seo->indexablePaths(), 'url' => $this->url])
            ->header('Content-Type', 'application/xml; charset=utf-8');
    }

    public function robots()
    {
        if (! $this->settings->get('seo.indexable')) {
            $lines = ['User-agent: *', 'Disallow: /'];
        } else {
            // Checkout and order pages stay crawlable so their noindex tag is seen.
            $lines = ['User-agent: *', 'Disallow: /admin', 'Allow: /'];
            if ($extra = trim($this->settings->get('seo.robotsExtra'))) {
                array_push($lines, '', $extra);
            }
            array_push($lines, '', 'Sitemap: '.$this->url->to('/sitemap.xml'));
        }

        return response(implode("\n", $lines)."\n")->header('Content-Type', 'text/plain; charset=utf-8');
    }

    public function indexNowKey(string $key, IndexNow $indexNow)
    {
        abort_unless(hash_equals($indexNow->key(), $key), 404);

        return response($key)->header('Content-Type', 'text/plain');
    }
}

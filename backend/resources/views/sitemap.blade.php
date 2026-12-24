{!! '<?xml version="1.0" encoding="UTF-8"?>' !!}
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
@foreach ($pages as $page)
<url>
<loc>{{ $url->to($page['path']) }}</loc>
@if ($page['lastmod'])
<lastmod>{{ $page['lastmod']->toIso8601String() }}</lastmod>
@endif
@if ($page['image'])
<image:image><image:loc>{{ $url->to($page['image']) }}</image:loc></image:image>
@endif
</url>
@endforeach
</urlset>

<title>{{ $seo['title'] }}</title>
<meta name="description" content="{{ $seo['description'] }}">
<meta name="robots" content="{{ $seo['robots'] }}">
<link rel="canonical" href="{{ $seo['canonical'] }}">
<meta property="og:site_name" content="{{ $settings->get('general.siteName') }}">
<meta property="og:type" content="{{ $seo['type'] }}">
<meta property="og:title" content="{{ $seo['title'] }}">
<meta property="og:description" content="{{ $seo['description'] }}">
<meta property="og:url" content="{{ $seo['canonical'] }}">
@if ($seo['image'])
<meta property="og:image" content="{{ $seo['image'] }}">
@endif
<meta name="twitter:card" content="summary_large_image">
@if ($settings->get('seo.twitterHandle'))
<meta name="twitter:site" content="{{ '@'.ltrim($settings->get('seo.twitterHandle'), '@') }}">
@endif
@foreach (['google-site-verification' => 'googleVerification', 'msvalidate.01' => 'bingVerification', 'yandex-verification' => 'yandexVerification'] as $name => $key)
@if ($settings->get("seo.{$key}"))
<meta name="{{ $name }}" content="{{ $settings->get("seo.{$key}") }}">
@endif
@endforeach
@foreach ($seo['jsonLd'] as $data)
<script type="application/ld+json">{!! json_encode($data, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
@endforeach

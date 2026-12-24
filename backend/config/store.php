<?php

/*
|--------------------------------------------------------------------------
| Editable store settings
|--------------------------------------------------------------------------
|
| Every group below becomes a tab in Admin > Settings, and every field a form
| control. This file only declares what exists and its starting value: the live
| values are stored in the `settings` table and edited from the admin panel.
|
| Field types: text, textarea, markdown, number, boolean, color, image, icon,
| select (needs options), tags (list of strings), list (needs fields), secret.
| Groups with `public => false` are never sent to the storefront.
|
*/

$text = fn (string $label, string $default = '', array $extra = []) => ['type' => 'text', 'label' => $label, 'default' => $default] + $extra;
$area = fn (string $label, string $default = '', array $extra = []) => ['type' => 'textarea', 'label' => $label, 'default' => $default] + $extra;
$bool = fn (string $label, bool $default, array $extra = []) => ['type' => 'boolean', 'label' => $label, 'default' => $default] + $extra;
$number = fn (string $label, int|float $default, array $extra = []) => ['type' => 'number', 'label' => $label, 'default' => $default] + $extra;

$image = fn (int $id) => "https://images.pexels.com/photos/{$id}/pexels-photo-{$id}.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";

$emails = [
    'orderPending' => ['Order received (customer)', true, 'We received your order {{reference}}',
        "# Thanks for your order!\n\nWe received order **{{reference}}** and are waiting for your payment of **{{total}}** via {{payment_method}}.\n\n{{items}}\n\n**How to pay**\n\n{{payment_instructions}}\n\n[Track your order]({{order_url}})"],
    'orderPaid' => ['Payment confirmed (customer)', true, 'Payment received for {{reference}}',
        "# Payment received\n\nYour payment of **{{total}}** for order **{{reference}}** is confirmed. We are preparing your top up now.\n\n[Track your order]({{order_url}})"],
    'orderProcessing' => ['Order processing (customer)', false, 'Order {{reference}} is being processed',
        "# Almost there\n\nOrder **{{reference}}** is being delivered to your game account.\n\n[Track your order]({{order_url}})"],
    'orderCompleted' => ['Order completed (customer)', true, 'Your top up {{reference}} is complete',
        "# Top up delivered!\n\nOrder **{{reference}}** is complete.\n\n{{items}}\n\n**Total:** {{total}}\n\n[View your order]({{order_url}})"],
    'orderFailed' => ['Order failed (customer)', true, 'There was a problem with order {{reference}}',
        "# We could not complete your order\n\nOrder **{{reference}}** failed. If you were charged, reply with your reference number and we will help.\n\n[View your order]({{order_url}})"],
    'orderRefunded' => ['Order refunded (customer)', true, 'Order {{reference}} has been refunded',
        "# Refund issued\n\nOrder **{{reference}}** ({{total}}) has been refunded.\n\n[View your order]({{order_url}})"],
    'orderExpired' => ['Order expired (customer)', false, 'Order {{reference}} has expired',
        "# Order expired\n\nWe did not receive a payment for order **{{reference}}**, so it has expired. You are welcome to order again at {{store_url}}."],
    'adminNewOrder' => ['New order alert (you)', true, 'New order {{reference}}: {{total}}',
        "# New order\n\n**{{reference}}** from {{email}}, {{total}} via {{payment_method}}.\n\n{{items}}"],
];
$emailFields = [];
foreach ($emails as $key => [$label, $enabled, $subject, $body]) {
    $emailFields += [
        $key.'Enabled' => $bool("Send: {$label}", $enabled, ['section' => $label]),
        $key.'Subject' => $text('Subject', $subject, ['section' => $label, 'required' => true]),
        $key.'Body' => ['type' => 'markdown', 'label' => 'Message (Markdown)', 'default' => $body, 'section' => $label, 'required' => true],
    ];
}

return [

    // First admin account, created by the seeder.
    'admin' => [
        'name' => env('ADMIN_NAME', 'Store Admin'),
        'email' => env('ADMIN_EMAIL', 'admin@topup.store'),
        'password' => env('ADMIN_PASSWORD'),
        'token_hours' => (int) env('ADMIN_TOKEN_HOURS', 12),
    ],

    'groups' => [

        'general' => [
            'label' => 'General',
            'public' => true,
            'fields' => [
                'siteName' => $text('Store name', 'TopUpZone', ['section' => 'Brand', 'required' => true]),
                'logo' => ['type' => 'image', 'label' => 'Logo', 'default' => '', 'section' => 'Brand', 'help' => 'Leave empty to use the lightning icon.'],
                'favicon' => ['type' => 'image', 'label' => 'Favicon', 'default' => '', 'section' => 'Brand', 'help' => 'Square PNG, at least 48x48.'],
                'supportEmail' => $text('Support email', 'support@topupzone.gg', ['section' => 'Contact', 'format' => 'email']),
                'timezone' => $text('Timezone', 'Asia/Jakarta', ['section' => 'Region', 'required' => true, 'format' => 'timezone', 'help' => 'Used by the dashboard, for example Asia/Jakarta or Asia/Kolkata.']),
                'currencyCode' => $text('Currency code', 'IDR', ['section' => 'Region', 'required' => true, 'max' => 3, 'format' => 'currency', 'help' => 'ISO 4217 code, used for search engine pricing data.']),
                'currencySymbol' => $text('Currency symbol', 'Rp', ['section' => 'Region', 'required' => true, 'max' => 8]),
                'currencyPosition' => ['type' => 'select', 'label' => 'Symbol position', 'default' => 'before-space', 'section' => 'Region', 'options' => ['before' => 'Before ($10)', 'before-space' => 'Before with space (Rp 10)', 'after' => 'After (10$)', 'after-space' => 'After with space (10 $)']],
                'currencyDecimals' => $number('Decimal places', 0, ['section' => 'Region', 'min' => 0, 'max' => 2, 'integer' => true]),
                'thousandsSeparator' => ['type' => 'select', 'label' => 'Thousands separator', 'default' => 'dot', 'section' => 'Region', 'options' => ['dot' => 'Dot', 'comma' => 'Comma', 'space' => 'Space', 'none' => 'None']],
                'decimalSeparator' => ['type' => 'select', 'label' => 'Decimal separator', 'default' => 'comma', 'section' => 'Region', 'options' => ['comma' => 'Comma', 'dot' => 'Dot']],
            ],
        ],

        'theme' => [
            'label' => 'Theme',
            'public' => true,
            'fields' => [
                'primaryColor' => ['type' => 'color', 'label' => 'Primary colour', 'default' => '#34d399', 'help' => 'Buttons, links and highlights.'],
                'accentColor' => ['type' => 'color', 'label' => 'Accent colour', 'default' => '#22d3ee', 'help' => 'Gradients and secondary icons.'],
            ],
        ],

        'home' => [
            'label' => 'Homepage',
            'public' => true,
            'fields' => [
                'heroBadge' => $text('Badge', 'Instant delivery, 24/7', ['section' => 'Hero']),
                'heroTitle' => $text('Headline', 'Top up your favorite games in', ['section' => 'Hero', 'required' => true]),
                'heroHighlight' => $text('Highlighted ending', 'seconds', ['section' => 'Hero']),
                'heroText' => $area('Text', 'Diamonds, UC, Genesis Crystals and more, delivered to your account with great prices and secure local payments.', ['section' => 'Hero']),
                'heroImage' => ['type' => 'image', 'label' => 'Background image', 'default' => $image(9072216), 'section' => 'Hero'],
                'heroPrimaryLabel' => $text('Primary button', 'Start Top Up', ['section' => 'Hero']),
                'heroPrimaryUrl' => $text('Primary button link', '/games', ['section' => 'Hero', 'format' => 'link']),
                'heroSecondaryLabel' => $text('Secondary button', 'Track an Order', ['section' => 'Hero']),
                'heroSecondaryUrl' => $text('Secondary button link', '/track', ['section' => 'Hero', 'format' => 'link']),
                'stats' => ['type' => 'list', 'label' => 'Stats', 'section' => 'Hero', 'default' => [], 'help' => 'Numbers shown under the hero, for example "24/7" and "Support". Leave empty to hide. Publish only figures you can back up.', 'fields' => [
                    'value' => $text('Value'), 'label' => $text('Label'),
                ]],
                'perks' => ['type' => 'list', 'label' => 'Perks', 'section' => 'Perks', 'default' => [
                    ['icon' => 'timer', 'title' => 'Fast Delivery', 'text' => 'Orders are processed as soon as payment is confirmed.'],
                    ['icon' => 'shield', 'title' => 'Secure', 'text' => 'We never ask for your game password.'],
                    ['icon' => 'percent', 'title' => 'Great Prices', 'text' => 'Fair rates and regular promo codes.'],
                    ['icon' => 'headset', 'title' => 'Real Support', 'text' => 'Contact us any time with your order reference.'],
                ], 'fields' => ['icon' => ['type' => 'icon', 'label' => 'Icon', 'default' => 'zap'], 'title' => $text('Title'), 'text' => $text('Text')]],
                'featuredTitle' => $text('Featured title', 'Featured Games', ['section' => 'Game sections']),
                'featuredText' => $text('Featured subtitle', 'Hand-picked titles', ['section' => 'Game sections']),
                'featuredCount' => $number('Featured games shown', 3, ['section' => 'Game sections', 'min' => 0, 'max' => 12, 'integer' => true]),
                'popularTitle' => $text('Popular title', 'Most Popular', ['section' => 'Game sections']),
                'popularText' => $text('Popular subtitle', 'The titles gamers top up the most', ['section' => 'Game sections']),
                'popularCount' => $number('Popular games shown', 8, ['section' => 'Game sections', 'min' => 0, 'max' => 24, 'integer' => true]),
                'stepsTitle' => $text('Title', 'Top up in 3 easy steps', ['section' => 'How it works']),
                'stepsText' => $text('Subtitle', 'From selection to in-game credit in a few taps.', ['section' => 'How it works']),
                'steps' => ['type' => 'list', 'label' => 'Steps', 'section' => 'How it works', 'default' => [
                    ['title' => 'Pick your game & package', 'text' => 'Choose the denomination that fits your budget.'],
                    ['title' => 'Enter your player ID', 'text' => 'No login or password required, just your game ID.'],
                    ['title' => 'Pay & receive', 'text' => 'Choose a payment method and follow the instructions.'],
                ], 'fields' => ['title' => $text('Title'), 'text' => $text('Text')]],
                'ctaTitle' => $text('Title', 'Ready to level up your game?', ['section' => 'Call to action', 'help' => 'Leave empty to hide this section.']),
                'ctaText' => $area('Text', 'Browse the full catalog and top up in minutes.', ['section' => 'Call to action']),
                'ctaLabel' => $text('Button', 'Browse all games', ['section' => 'Call to action']),
                'ctaUrl' => $text('Button link', '/games', ['section' => 'Call to action', 'format' => 'link']),
                'ctaImage' => ['type' => 'image', 'label' => 'Background image', 'default' => $image(9072388), 'section' => 'Call to action'],
            ],
        ],

        'navigation' => [
            'label' => 'Header & Footer',
            'public' => true,
            'fields' => [
                'announcement' => $text('Announcement bar', '', ['section' => 'Header', 'help' => 'Shown above the header on every page. Leave empty to hide.']),
                'headerLinks' => ['type' => 'list', 'label' => 'Header links', 'section' => 'Header', 'default' => [
                    ['label' => 'Home', 'url' => '/'], ['label' => 'Games', 'url' => '/games'], ['label' => 'Track Order', 'url' => '/track'],
                ], 'fields' => ['label' => $text('Label'), 'url' => $text('Link', '', ['format' => 'link'])]],
                'footerText' => $area('About text', 'A simple way to top up your favorite games.', ['section' => 'Footer']),
                'footerLinks' => ['type' => 'list', 'label' => 'Quick links', 'section' => 'Footer', 'help' => 'Pages marked "show in footer" are added automatically.', 'default' => [
                    ['label' => 'All Games', 'url' => '/games'], ['label' => 'Track Order', 'url' => '/track'],
                ], 'fields' => ['label' => $text('Label'), 'url' => $text('Link', '', ['format' => 'link'])]],
                'supportLines' => ['type' => 'list', 'label' => 'Support contacts', 'section' => 'Footer', 'default' => [
                    ['label' => 'support@topupzone.gg', 'url' => 'mailto:support@topupzone.gg'],
                ], 'fields' => ['label' => $text('Label'), 'url' => $text('Link (optional)', '', ['format' => 'link'])]],
                'copyright' => $text('Copyright', '© {year} TopUpZone. All rights reserved.', ['section' => 'Footer', 'help' => '{year} becomes the current year.']),
                'disclaimer' => $text('Disclaimer', 'All game trademarks are property of their respective owners.', ['section' => 'Footer']),
            ],
        ],

        'catalog' => [
            'label' => 'Catalog',
            'public' => true,
            'fields' => [
                'title' => $text('Games page title', 'All Games', ['required' => true]),
                'text' => $text('Games page subtitle', 'Choose a game to see available top up packages.'),
                'genres' => ['type' => 'tags', 'label' => 'Genres', 'default' => ['MOBA', 'FPS', 'Battle Royale', 'RPG', 'Sports', 'Casual', 'Strategy'], 'help' => 'Offered when editing a game. One per line.'],
                'gameNotes' => ['type' => 'tags', 'label' => 'Notes under the order button', 'default' => ['Safe: no password needed'], 'help' => 'One per line.'],
                'maxQuantity' => $number('Maximum quantity per item', 99, ['min' => 1, 'max' => 9999, 'integer' => true]),
            ],
        ],

        'checkout' => [
            'label' => 'Checkout',
            'public' => true,
            'fields' => [
                'paymentCategories' => ['type' => 'list', 'label' => 'Payment categories', 'default' => [
                    ['name' => 'E-Wallet', 'icon' => 'smartphone'], ['name' => 'QRIS', 'icon' => 'qr'], ['name' => 'Virtual Account', 'icon' => 'bank'],
                    ['name' => 'Convenience Store', 'icon' => 'store'], ['name' => 'Card', 'icon' => 'card'],
                ], 'help' => 'Payment methods are grouped in this order.', 'fields' => ['name' => $text('Name'), 'icon' => ['type' => 'icon', 'label' => 'Icon', 'default' => 'card']]],
                'promoHint' => $text('Promo hint', 'Try code WELCOME10 for 10% off.', ['help' => 'Leave empty to hide.']),
                'successTitle' => $text('Success title', 'Order placed successfully!', ['required' => true]),
                'successText' => $text('Success text', 'Complete your payment and we will deliver your top up.'),
                'termsText' => $area('Terms note', 'By placing an order you agree to our [terms of service](/page/terms) and [refund policy](/page/refund-policy).', ['help' => 'Links use [text](/link).']),
                'expireMinutes' => $number('Expire unpaid orders after (minutes)', 0, ['min' => 0, 'max' => 100000, 'integer' => true, 'help' => '0 = never. Needs the Laravel scheduler. Keep at 0 if you confirm payments by hand and may be slow to do it.']),
            ],
        ],

        'seo' => [
            'label' => 'SEO & Indexing',
            'public' => false,
            'fields' => [
                'siteUrl' => $text('Public site URL', '', ['section' => 'Basics', 'format' => 'url', 'help' => 'Your domain, for example https://topupzone.gg. Used for canonical links, the sitemap and links in emails. Empty uses APP_URL.']),
                'indexable' => $bool('Allow search engines to index this store', true, ['section' => 'Basics']),
                'titleTemplate' => $text('Title template', '{title} | {site}', ['section' => 'Basics', 'required' => true, 'help' => '{title} is the page title, {site} your store name.']),
                'homeTitle' => $text('Homepage title', 'TopUpZone: Instant Game Top Ups', ['section' => 'Page titles & descriptions', 'required' => true]),
                'homeDescription' => $area('Homepage description', 'Top up Diamonds, UC, Genesis Crystals and more with secure local payments and fast delivery.', ['section' => 'Page titles & descriptions', 'max' => 320]),
                'gamesTitle' => $text('Games page title', 'All Games', ['section' => 'Page titles & descriptions', 'required' => true]),
                'gamesDescription' => $area('Games page description', 'Browse every game we support and compare top up packages.', ['section' => 'Page titles & descriptions', 'max' => 320]),
                'trackTitle' => $text('Track page title', 'Track Your Order', ['section' => 'Page titles & descriptions', 'required' => true]),
                'trackDescription' => $area('Track page description', 'Check the status of your game top up with your order reference.', ['section' => 'Page titles & descriptions', 'max' => 320]),
                'gameTitle' => $text('Game title pattern', '{game} Top Up: Buy {currency}', ['section' => 'Page titles & descriptions', 'required' => true, 'help' => 'Used when a game has no SEO title of its own. Supports {game}, {currency}, {publisher}, {price}.']),
                'gameDescription' => $area('Game description pattern', 'Buy {currency} for {game} from {price}. Fast delivery and secure payment.', ['section' => 'Page titles & descriptions', 'max' => 320]),
                'ogImage' => ['type' => 'image', 'label' => 'Default share image', 'default' => $image(9072216), 'section' => 'Social', 'help' => 'Ideally 1200x630.'],
                'twitterHandle' => $text('X / Twitter handle', '', ['section' => 'Social', 'max' => 30]),
                'socialLinks' => ['type' => 'tags', 'label' => 'Social profile URLs', 'default' => [], 'section' => 'Social', 'help' => 'One per line. Added to your organisation data.'],
                'googleVerification' => $text('Google Search Console code', '', ['section' => 'Search engines', 'help' => 'The content value of the verification meta tag.']),
                'bingVerification' => $text('Bing Webmaster code', '', ['section' => 'Search engines']),
                'yandexVerification' => $text('Yandex Webmaster code', '', ['section' => 'Search engines']),
                'gaId' => $text('Google Analytics ID', '', ['section' => 'Search engines', 'format' => 'ga', 'help' => 'For example G-ABC123XYZ.']),
                'robotsExtra' => $area('Extra robots.txt rules', '', ['section' => 'Search engines']),
                'indexNowEnabled' => $bool('Notify search engines instantly (IndexNow)', false, ['section' => 'Search engines', 'help' => 'Pings Bing, Yandex and others when games or pages change. Google does not take part: submit /sitemap.xml in Search Console.']),
            ],
        ],

        'mail' => [
            'label' => 'Email (SMTP)',
            'public' => false,
            'fields' => [
                'enabled' => $bool('Send emails', false),
                'host' => $text('SMTP host', '', ['section' => 'Server', 'help' => 'For example smtp.gmail.com.']),
                'port' => $number('Port', 587, ['section' => 'Server', 'min' => 1, 'max' => 65535, 'integer' => true]),
                'encryption' => ['type' => 'select', 'label' => 'Encryption', 'default' => 'tls', 'section' => 'Server', 'options' => ['tls' => 'STARTTLS (usually 587)', 'ssl' => 'SSL/TLS (usually 465)', 'none' => 'None']],
                'username' => $text('Username', '', ['section' => 'Server']),
                'password' => ['type' => 'secret', 'label' => 'Password', 'default' => '', 'section' => 'Server', 'help' => 'Stored encrypted. For Gmail use an app password.'],
                'fromAddress' => $text('From address', '', ['section' => 'Sender', 'format' => 'email']),
                'fromName' => $text('From name', 'TopUpZone', ['section' => 'Sender']),
                'adminRecipients' => ['type' => 'tags', 'label' => 'Send new order alerts to', 'default' => [], 'section' => 'Sender', 'format' => 'email', 'help' => 'One address per line.'],
            ],
        ],

        'emails' => [
            'label' => 'Email Templates',
            'public' => false,
            'help' => 'Available placeholders: {{reference}}, {{status}}, {{total}}, {{subtotal}}, {{fee}}, {{discount}}, {{email}}, {{payment_method}}, {{payment_instructions}}, {{items}}, {{order_url}}, {{store_name}}, {{store_url}}.',
            'fields' => $emailFields,
        ],
    ],
];

<?php

namespace Database\Seeders;

use App\Http\Controllers\Api\Admin\AuthController;
use App\Models\Game;
use App\Models\Page;
use App\Models\PaymentMethod;
use App\Models\PromoCode;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Safe to run again: each part is skipped once it has data. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->admin();
        $catalog = require __DIR__.'/catalog.php';

        if (Game::doesntExist()) {
            foreach ($catalog['games'] as $i => $row) {
                $packages = $row['denominations'];
                unset($row['denominations']);
                $game = Game::create($row + ['sort_order' => $i]);
                foreach ($packages as $j => [$name, $amount, $price, $bonus, $badge]) {
                    $game->denominations()->create(compact('name', 'amount', 'price', 'bonus', 'badge') + ['sort_order' => $j]);
                }
            }
        }

        if (PaymentMethod::doesntExist()) {
            foreach ($catalog['payment_methods'] as $i => [$category, $name, $provider, $flat, $percent]) {
                PaymentMethod::create([
                    'category' => $category, 'name' => $name, 'provider' => $provider,
                    'fee_flat' => $flat, 'fee_percent' => $percent, 'sort_order' => $i,
                    'instructions' => "Contact support with your order reference to receive {$name} payment details. (Store owner: replace this text in Admin > Payments.)",
                ]);
            }
        }

        if (PromoCode::doesntExist()) {
            PromoCode::create(['code' => 'WELCOME10', 'type' => 'percent', 'value' => 10, 'min_spend' => 50000, 'max_discount' => 25000]);
            PromoCode::create(['code' => 'MLBB5', 'type' => 'flat', 'value' => 5000, 'min_spend' => 40000, 'usage_limit' => 1000]);
            PromoCode::create(['code' => 'WEEKEND', 'type' => 'percent', 'value' => 5, 'max_discount' => 10000]);
        }

        if (Page::doesntExist()) {
            $draft = "*This is placeholder text. Replace it in Admin > Pages before you launch.*\n\n";
            foreach ([
                ['terms', 'Terms of Service', "## Orders\n\nDescribe how orders are placed, paid and delivered.\n\n## Your responsibilities\n\nExplain that customers must enter the correct game account details."],
                ['refund-policy', 'Refund Policy', "## When we refund\n\nDescribe when a customer can get a refund and how long it takes."],
                ['privacy', 'Privacy Policy', "## What we collect\n\nWe store your email address, game account ID and order details so we can deliver your order."],
            ] as $i => [$slug, $title, $body]) {
                // Hidden from search engines until the owner has written real text.
                Page::create(['slug' => $slug, 'title' => $title, 'body' => $draft.$body, 'sort_order' => $i, 'noindex' => true]);
            }
        }
    }

    private function admin(): void
    {
        if (User::exists()) {
            return;
        }
        $admin = config('store.admin');
        // The demo password is public, so never fall back to it on a live server.
        $password = $admin['password'] ?: (app()->isProduction() ? Str::password(16) : AuthController::DEMO_PASSWORD);
        User::create(['name' => $admin['name'], 'email' => $admin['email'], 'password' => $password]);
        $this->command?->info("Admin: {$admin['email']}".($admin['password'] ? '' : " / {$password}"));
    }
}

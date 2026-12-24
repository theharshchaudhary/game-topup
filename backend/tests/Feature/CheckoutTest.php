<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\PromoCode;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    private function line(string $slug, int $index = 0, array $extra = []): array
    {
        $game = Game::with('denominations')->firstWhere('slug', $slug);

        return $extra + ['gameId' => (string) $game->id, 'denominationId' => (string) $game->denominations[$index]->id, 'quantity' => 1, 'userId' => '12345678'];
    }

    private function payload(array $items, array $extra = []): array
    {
        $method = (string) PaymentMethod::firstWhere('provider', $extra['provider'] ?? 'bca')->id;
        unset($extra['provider']);
        $quote = $this->postJson('/api/checkout/quote', ['items' => $items, 'paymentMethodId' => $method, 'promoCode' => $extra['promoCode'] ?? null])->assertOk();

        return $extra + ['items' => $items, 'paymentMethodId' => $method, 'contactEmail' => 'player@example.com', 'expectedTotal' => $quote->json('total')];
    }

    public function test_order_keeps_each_games_own_player_and_server(): void
    {
        $items = [
            $this->line('mobile-legends', 0, ['userId' => '111', 'serverId' => '2001', 'quantity' => 2]),
            $this->line('valorant', 0, ['userId' => 'Jett#EUW']),
        ];
        $response = $this->postJson('/api/orders', $this->payload($items))->assertCreated();

        // 2 x 21000 + 55000 + 4000 virtual account fee
        $response->assertJson(['status' => 'pending', 'subtotal' => 97000, 'fee' => 4000, 'total' => 101000])
            ->assertJsonPath('items.0.userId', '111')->assertJsonPath('items.0.serverId', '2001')
            ->assertJsonPath('items.1.userId', 'Jett#EUW')->assertJsonPath('items.1.serverId', null);
    }

    public function test_tracking_masks_the_customer_email(): void
    {
        $reference = $this->postJson('/api/orders', $this->payload([$this->line('free-fire', 3)]))->json('reference');
        $this->getJson('/api/orders/'.strtolower($reference))->assertOk()->assertJsonPath('contactEmail', 'pl****@example.com');
        $this->getJson('/api/orders/INV-NOPE')->assertNotFound();
    }

    public function test_browser_supplied_prices_are_ignored_and_changes_are_reported(): void
    {
        $payload = $this->payload([$this->line('free-fire', 3, ['price' => 1])]);
        $payload['expectedTotal'] = 1;
        $this->postJson('/api/orders', $payload)->assertUnprocessable()->assertJsonValidationErrors('expectedTotal');
        $this->assertSame(0, Order::count());
    }

    public function test_percentage_promo_is_capped_and_fee_uses_the_subtotal(): void
    {
        // 468000 x 10% = 46800, capped at 25000. DANA charges 1.5% of the subtotal.
        $items = [$this->line('mobile-legends', 9, ['serverId' => '2001'])];
        $this->postJson('/api/orders', $this->payload($items, ['promoCode' => 'welcome10', 'provider' => 'dana']))
            ->assertCreated()->assertJson(['discount' => 25000, 'fee' => 7020, 'total' => 450020, 'promoCode' => 'WELCOME10']);
    }

    public function test_promo_limits_are_enforced_and_failed_orders_give_the_use_back(): void
    {
        PromoCode::where('code', 'WEEKEND')->update(['usage_limit' => 1]);
        $items = [$this->line('free-fire', 4)];
        $first = $this->payload($items, ['promoCode' => 'WEEKEND']);
        $this->postJson('/api/orders', $first)->assertCreated();
        $this->postJson('/api/orders', $first)->assertJsonValidationErrors('promoCode');

        Order::first()->update(['status' => 'failed']);
        $this->postJson('/api/orders', $first)->assertCreated();
    }

    public function test_promo_problems_are_explained(): void
    {
        $quote = fn (string $code) => $this->postJson('/api/checkout/quote', ['items' => [$this->line('free-fire')], 'promoCode' => $code])->assertOk()->json('promoError');
        $this->assertSame('Minimum spend of Rp 50.000 required.', $quote('WELCOME10'));
        $this->assertSame('Promo code not found or inactive.', $quote('NOPE'));
        PromoCode::where('code', 'WEEKEND')->update(['expires_at' => now()->subDays(2)->format('Y-m-d')]);
        $this->assertSame('This promo has expired.', $quote('WEEKEND'));
    }

    public function test_invalid_accounts_and_unavailable_items_are_rejected(): void
    {
        $method = ['paymentMethodId' => (string) PaymentMethod::first()->id, 'contactEmail' => 'a@example.com', 'expectedTotal' => 1];
        $post = fn (array $line) => $this->postJson('/api/orders', $method + ['items' => [$line]]);
        $post($this->line('free-fire', 0, ['userId' => 'abc']))->assertJsonValidationErrors('items.0.userId');
        $post($this->line('mobile-legends', 0, ['serverId' => '9999']))->assertJsonValidationErrors('items.0.serverId');
        $post($this->line('free-fire', 0, ['quantity' => 0]))->assertJsonValidationErrors('items.0.quantity');

        $line = $this->line('free-fire');
        Game::where('slug', 'free-fire')->update(['active' => false]);
        $post($line)->assertJsonValidationErrors('items.0');
    }

    public function test_status_emails_follow_the_templates_and_escape_customer_input(): void
    {
        $this->saveSettings('mail', ['enabled' => true, 'host' => 'smtp.example.com', 'fromAddress' => 'shop@example.com', 'adminRecipients' => ['owner@example.com']])->assertOk();
        $this->saveSettings('emails', ['orderPendingSubject' => 'Hi {{reference}}'])->assertOk();

        $order = $this->postJson('/api/orders', $this->payload([$this->line('valorant', 0, ['userId' => '<b>x</b>'])]))->assertCreated();
        $this->app->terminate();
        $sent = Mail::mailer('store')->getSymfonyTransport()->messages();
        $this->assertDatabaseHas('email_logs', ['recipient' => 'player@example.com', 'subject' => 'Hi '.$order->json('reference'), 'status' => 'sent']);
        $this->assertDatabaseHas('email_logs', ['recipient' => 'owner@example.com', 'status' => 'sent']);
        $html = $sent->last()->getOriginalMessage()->getHtmlBody();
        $this->assertStringContainsString('&lt;b&gt;x&lt;/b&gt;', $html);
        $this->assertStringNotContainsString('{{', $html);
    }

    public function test_stale_orders_expire_only_when_enabled(): void
    {
        $this->postJson('/api/orders', $this->payload([$this->line('free-fire')]))->assertCreated();
        $this->travel(2)->hours();
        $this->artisan('orders:expire');
        $this->assertSame('pending', Order::first()->status);
        $this->saveSettings('checkout', ['expireMinutes' => 60])->assertOk();
        $this->artisan('orders:expire');
        $this->assertSame('expired', Order::first()->status);
    }
}

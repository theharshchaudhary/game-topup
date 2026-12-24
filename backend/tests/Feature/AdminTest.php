<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\Order;
use App\Models\Page;
use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminTest extends TestCase
{
    public function test_every_admin_route_needs_a_login(): void
    {
        $checked = 0;
        foreach (Route::getRoutes() as $route) {
            if (str_starts_with($route->uri(), 'api/admin/') && $route->uri() !== 'api/admin/login') {
                $method = $route->methods()[0];
                $this->json($method, preg_replace('/\{\w+\}/', '1', $route->uri()))->assertUnauthorized();
                $checked++;
            }
        }
        $this->assertGreaterThan(25, $checked);
    }

    public function test_login_issues_a_token_and_locks_out_guessing(): void
    {
        $login = fn (string $password) => $this->postJson('/api/admin/login', ['email' => 'admin@topup.store', 'password' => $password]);
        $token = $login('admin123')->assertOk()->assertJsonPath('user.usesDemoPassword', true)->json('token');
        $this->withToken($token)->getJson('/api/admin/me')->assertOk();
        foreach (range(1, 5) as $_) {
            $login('wrong')->assertUnprocessable();
        }
        $this->assertStringContainsString('Too many attempts', $login('admin123')->assertUnprocessable()->json('message'));
    }

    public function test_game_edits_keep_package_ids_and_drop_removed_ones(): void
    {
        $game = collect($this->asAdmin()->getJson('/api/admin/games')->json())->firstWhere('slug', 'valorant');
        $keep = $game['denominations'][1];
        $keep['price'] = 99999;
        $game['denominations'] = [$keep, ['id' => 'new-1', 'name' => 'Fresh', 'amount' => 5, 'price' => 10, 'active' => false]];
        $game['bannerImage'] = 'javascript:alert(1)';
        $this->putJson("/api/admin/games/{$game['id']}", $game)->assertJsonValidationErrors('bannerImage');
        $game['bannerImage'] = '/uploads/a.png';
        $saved = $this->putJson("/api/admin/games/{$game['id']}", $game)->assertOk()->json();
        $this->assertCount(2, $saved['denominations']);
        $this->assertSame($keep['id'], $saved['denominations'][0]['id']);

        // Hidden packages never reach the storefront.
        $this->getJson('/api/games/valorant')->assertOk()->assertJsonCount(1, 'denominations')->assertJsonPath('denominations.0.price', 99999);
    }

    public function test_hidden_games_disappear_from_the_store(): void
    {
        Game::where('slug', 'valorant')->update(['active' => false]);
        $this->getJson('/api/games/valorant')->assertNotFound();
        $this->getJson('/api/games')->assertOk()->assertJsonCount(9);
        $this->asAdmin()->getJson('/api/admin/games')->assertJsonCount(10);
    }

    public function test_settings_validate_and_never_reveal_secrets(): void
    {
        $this->saveSettings('mail', ['password' => 'hunter2', 'host' => 'smtp.example.com'])->assertOk()->assertDontSee('hunter2')
            ->assertJsonPath('values.password', '');
        $this->assertStringNotContainsString('hunter2', json_encode(Setting::find('mail')->value));
        // Saving again with the box left blank keeps the password.
        $this->saveSettings('mail', ['host' => 'smtp2.example.com'])->assertOk();
        $this->assertSame('hunter2', app(\App\Services\Settings::class)->secret('mail.password'));

        $public = $this->getJson('/api/settings')->assertOk();
        $this->assertArrayNotHasKey('mail', $public->json());
        $public->assertDontSee('smtp2.example.com');

        $this->saveSettings('theme', ['primaryColor' => 'red;}'])->assertJsonValidationErrors('primaryColor');
        $this->saveSettings('navigation', ['headerLinks' => [['label' => 'x', 'url' => 'javascript:alert(1)']]])->assertUnprocessable();
        $this->putJson('/api/admin/settings/nope', [])->assertNotFound();
    }

    public function test_every_settings_group_saves_its_own_defaults(): void
    {
        foreach (array_keys(config('store.groups')) as $group) {
            $this->saveSettings($group, [])->assertOk();
        }
    }

    public function test_orders_can_be_filtered_updated_and_counted(): void
    {
        foreach (['completed' => 5000, 'pending' => 7000] as $status => $total) {
            $order = Order::create(['reference' => "INV-{$status}", 'status' => $status, 'subtotal' => $total, 'total' => $total, 'payment_method_name' => 'X', 'contact_email' => "{$status}@example.com"]);
            $order->items()->create(['game_title' => 'Roblox', 'denomination_name' => '80', 'quantity' => 1, 'price' => $total, 'player_id' => 'Bob']);
        }
        $this->asAdmin()->getJson('/api/admin/orders?status=pending')->assertJsonCount(1, 'data')->assertJsonPath('meta.awaiting', 1);
        $this->getJson('/api/admin/orders?search=completed@')->assertJsonCount(1, 'data')->assertJsonPath('data.0.contactEmail', 'completed@example.com');
        $this->getJson('/api/admin/stats')->assertJson(['revenue' => 5000, 'orders' => 2, 'pendingOrders' => 1])
            ->assertJsonPath('topGames.0.revenue', 5000)->assertJsonPath('revenueByDay.6.total', 5000);
        $this->patchJson('/api/admin/orders/'.$order->id.'/status', ['status' => 'bogus'])->assertUnprocessable();
        $this->patchJson('/api/admin/orders/'.$order->id.'/status', ['status' => 'completed'])->assertOk();
        $this->getJson('/api/admin/stats')->assertJson(['revenue' => 12000]);
    }

    public function test_uploads_accept_images_only(): void
    {
        Storage::fake('uploads');
        $url = $this->asAdmin()->postJson('/api/admin/uploads', ['file' => UploadedFile::fake()->image('a.png', 50, 50)])->assertCreated()->json('url');
        Storage::disk('uploads')->assertExists(str_replace('/uploads/', '', $url));
        $this->postJson('/api/admin/uploads', ['file' => UploadedFile::fake()->createWithContent('a.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')])->assertUnprocessable();
        $this->postJson('/api/admin/uploads', ['file' => UploadedFile::fake()->createWithContent('a.php', '<?php echo 1;')])->assertUnprocessable();
    }

    public function test_seo_metadata_sitemap_and_robots(): void
    {
        $this->saveSettings('seo', ['siteUrl' => 'https://shop.example'])->assertOk();
        $this->getJson('/api/seo?path=/game/valorant')->assertJson([
            'status' => 200, 'title' => 'VALORANT Top Up: Buy VP | TopUpZone', 'canonical' => 'https://shop.example/game/valorant',
        ])->assertJsonPath('jsonLd.1.offers.lowPrice', 55000);
        $this->assertStringStartsWith('noindex', $this->getJson('/api/seo?path=/order/INV-X')->json('robots'));
        $this->getJson('/api/seo?path=/nope')->assertJsonPath('status', 404);

        Page::where('slug', 'terms')->update(['noindex' => false]);
        $map = $this->get('/sitemap.xml')->assertOk()->getContent();
        $this->assertNotFalse(simplexml_load_string($map));
        $this->assertStringContainsString('https://shop.example/game/valorant', $map);
        $this->assertStringContainsString('/page/terms', $map);
        $this->assertStringNotContainsString('/page/privacy', $map);
        $this->get('/robots.txt')->assertSee('Sitemap: https://shop.example/sitemap.xml');

        $this->saveSettings('seo', ['indexable' => false]);
        $this->get('/robots.txt')->assertSee("Disallow: /\n", false);
    }

    public function test_indexnow_submits_changes_only_when_enabled(): void
    {
        Http::fake(['api.indexnow.org/*' => Http::response('', 200)]);
        $save = function () {
            $page = $this->asAdmin()->getJson('/api/admin/pages')->json('0');
            $this->putJson("/api/admin/pages/{$page['id']}", $page)->assertOk();
            $this->app->terminate();
        };
        $save();
        Http::assertNothingSent();
        $this->saveSettings('seo', ['siteUrl' => 'https://shop.example', 'indexNowEnabled' => true])->assertOk();
        $save();
        Http::assertSent(fn ($r) => $r['host'] === 'shop.example' && $r['urlList'] === ['https://shop.example/page/terms']);
        $key = Setting::find('indexnow')->value['key'];
        $this->get("/{$key}.txt")->assertOk()->assertSee($key);
        $this->get('/'.str_repeat('a', 32).'.txt')->assertNotFound();
    }
}

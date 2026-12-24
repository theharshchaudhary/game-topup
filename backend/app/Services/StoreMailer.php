<?php

namespace App\Services;

use App\Models\EmailLog;
use App\Models\Order;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/** Sends email through the SMTP server and templates configured in the admin panel. */
class StoreMailer
{
    public function __construct(private Settings $settings, private SiteUrl $url) {}

    /** Queues the customer email for the order's current status, sent after the response. */
    public function orderStatusChanged(Order $order): void
    {
        $this->later('order'.ucfirst($order->status), [$order->contact_email], $order);
    }

    public function newOrderAlert(Order $order): void
    {
        $this->later('adminNewOrder', $this->settings->get('mail.adminRecipients'), $order);
    }

    /** Sends immediately and throws, so the admin sees the real SMTP error. */
    public function sendTest(string $to): void
    {
        $store = $this->settings->get('general.siteName');
        $this->send($to, "Test email from {$store}", '<h1>It works!</h1><p>Your SMTP settings are correct.</p>');
    }

    /** Subject and HTML body of a template, filled in for one order. */
    public function render(string $template, Order $order): array
    {
        $templates = $this->settings->group('emails');
        $values = $this->placeholders($order);

        $subject = Str::squish($this->fill($templates["{$template}Subject"], $values));

        // Markdown is rendered first and values inserted escaped, so customer
        // input can never add markup or links to an email.
        $html = Str::markdown($templates["{$template}Body"], ['html_input' => 'strip', 'allow_unsafe_links' => false]);
        $escaped = array_map(fn ($v) => nl2br(e($v)), $values);
        $escaped['payment_instructions'] = preg_replace('~^<p>|</p>$~', '', trim(Str::markdown($values['payment_instructions'], ['html_input' => 'strip', 'allow_unsafe_links' => false])));
        $escaped['items'] = view('emails.items', ['order' => $order, 'settings' => $this->settings])->render();
        $html = str_replace('<p>{{items}}</p>', '{{items}}', $html);
        // Placeholders inside link targets come out of the Markdown renderer URL-encoded.
        $html = preg_replace('/%7B%7B(\w+)%7D%7D/i', '{{$1}}', $html);

        return [$subject, $this->fill($html, $escaped)];
    }

    private function later(string $template, array $recipients, Order $order): void
    {
        if (! $recipients || ! $this->settings->get('mail.enabled') || ! $this->settings->get("emails.{$template}Enabled")) {
            return;
        }
        $id = $order->id;
        dispatch(function () use ($template, $recipients, $id) {
            $order = Order::with('items')->find($id);
            if (! $order) {
                return;
            }
            $mailer = app(StoreMailer::class);
            [$subject, $html] = $mailer->render($template, $order);
            foreach ($recipients as $to) {
                try {
                    $mailer->send($to, $subject, $html);
                } catch (Throwable $e) {
                    report($e);
                }
            }
        })->afterResponse();
    }

    public function send(string $to, string $subject, string $html): void
    {
        $config = $this->settings->group('mail');
        try {
            if ($config['host'] === '' || $config['fromAddress'] === '') {
                throw new RuntimeException('Set the SMTP host and From address first.');
            }
            $this->configure($config);
            $body = view('emails.layout', [
                'html' => $html,
                'store' => $this->settings->get('general.siteName'),
                'color' => $this->settings->get('theme.primaryColor'),
                'url' => $this->url->to('/'),
            ])->render();
            Mail::mailer('store')->html($body, function ($message) use ($to, $subject, $config) {
                $message->to($to)->subject($subject)->from($config['fromAddress'], $config['fromName']);
                if ($support = $this->settings->get('general.supportEmail')) {
                    $message->replyTo($support);
                }
            });
            EmailLog::create(['recipient' => $to, 'subject' => Str::limit($subject, 250), 'status' => 'sent']);
        } catch (Throwable $e) {
            EmailLog::create(['recipient' => $to, 'subject' => Str::limit($subject, 250), 'status' => 'failed', 'error' => Str::limit($e->getMessage(), 1000)]);
            throw $e;
        }
    }

    private function configure(array $config): void
    {
        config(['mail.mailers.store' => [
            // Tests swap the transport so nothing leaves the machine.
            'transport' => app()->runningUnitTests() ? 'array' : 'smtp',
            'scheme' => $config['encryption'] === 'ssl' ? 'smtps' : 'smtp',
            'host' => $config['host'],
            'port' => $config['port'],
            'username' => $config['username'] ?: null,
            'password' => $this->settings->secret('mail.password') ?: null,
            'timeout' => 10,
            'auto_tls' => $config['encryption'] !== 'none',
            'require_tls' => $config['encryption'] === 'tls',
        ]]);
        Mail::purge('store');
    }

    private function placeholders(Order $order): array
    {
        $money = fn (float $v) => $this->settings->money($v);

        return [
            'reference' => $order->reference,
            'status' => $order->status,
            'total' => $money($order->total),
            'subtotal' => $money($order->subtotal),
            'fee' => $money($order->fee),
            'discount' => $money($order->discount),
            'email' => $order->contact_email,
            'payment_method' => $order->payment_method_name,
            'payment_instructions' => (string) $order->payment_instructions,
            'items' => $order->items->map(fn ($i) => "{$i->game_title} {$i->denomination_name} x{$i->quantity}")->implode(', '),
            'order_url' => $this->url->to("/order/{$order->reference}"),
            'store_name' => $this->settings->get('general.siteName'),
            'store_url' => $this->url->to('/'),
        ];
    }

    private function fill(string $template, array $values): string
    {
        return preg_replace_callback('/\{\{\s*(\w+)\s*\}\}/', fn ($m) => $values[$m[1]] ?? $m[0], $template);
    }
}

<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\Settings;
use App\Services\StoreMailer;
use Illuminate\Console\Command;

class ExpireOrders extends Command
{
    protected $signature = 'orders:expire';

    protected $description = 'Expire unpaid orders older than the limit set in Admin > Settings > Checkout';

    public function handle(Settings $settings, StoreMailer $mailer): int
    {
        $minutes = $settings->get('checkout.expireMinutes');
        if ($minutes < 1) {
            return self::SUCCESS;
        }
        $count = 0;
        Order::where('status', 'pending')->where('created_at', '<', now()->subMinutes($minutes))
            ->eachById(function (Order $order) use ($mailer, &$count) {
                // Conditional update: an admin may have confirmed the payment meanwhile.
                if (Order::whereKey($order->id)->where('status', 'pending')->update(['status' => 'expired'])) {
                    $mailer->orderStatusChanged($order->refresh());
                    $count++;
                }
            });
        $this->info("{$count} orders expired.");

        return self::SUCCESS;
    }
}

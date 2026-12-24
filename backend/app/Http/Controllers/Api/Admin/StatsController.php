<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\OrderItem;
use App\Services\Settings;

class StatsController extends Controller
{
    public function __invoke(Settings $settings)
    {
        $timezone = $settings->get('general.timezone');
        $start = now($timezone)->startOfDay()->subDays(6);
        $days = [];
        for ($i = 0; $i < 7; $i++) {
            $days[$start->copy()->addDays($i)->format('Y-m-d')] = 0.0;
        }
        Order::where('status', 'completed')->where('created_at', '>=', $start->copy()->utc())
            ->get(['created_at', 'total'])
            ->each(function ($o) use (&$days, $timezone) {
                $days[$o->created_at->timezone($timezone)->format('Y-m-d')] += $o->total;
            });

        $topGames = OrderItem::join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.status', 'completed')
            ->groupBy('order_items.game_title')
            ->selectRaw('order_items.game_title as title, max(order_items.game_icon) as icon, count(distinct orders.id) as orders_count, sum(order_items.price * order_items.quantity) as revenue')
            ->orderByDesc('revenue')->limit(5)->get();

        return response()->json([
            'revenue' => (float) Order::where('status', 'completed')->sum('total'),
            'orders' => Order::count(),
            'completedOrders' => Order::where('status', 'completed')->count(),
            'pendingOrders' => Order::whereIn('status', ['pending', 'paid', 'processing'])->count(),
            'customers' => Order::distinct()->count('contact_email'),
            'revenueByDay' => array_map(fn ($date, $total) => ['date' => $date, 'total' => $total], array_keys($days), $days),
            'topGames' => $topGames->map(fn ($g) => ['title' => $g->title, 'icon' => $g->icon, 'orders' => (int) $g->orders_count, 'revenue' => (float) $g->revenue]),
            'recentOrders' => OrderResource::collection(Order::with('items')->latest()->latest('id')->limit(6)->get()),
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\StoreMailer;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::in(Order::STATUSES)],
            'search' => ['nullable', 'string', 'max:120'],
            'perPage' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
        $orders = Order::with('items')->latest()->latest('id')
            ->when($data['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($data['search'] ?? null, function ($q, $search) {
                $like = '%'.addcslashes($search, '%_\\').'%';
                $q->where(fn ($q) => $q->where('reference', 'like', $like)
                    ->orWhere('contact_email', 'like', $like)
                    ->orWhereHas('items', fn ($q) => $q->where('game_title', 'like', $like)->orWhere('player_id', 'like', $like)));
            })
            ->paginate($data['perPage'] ?? 25);

        return OrderResource::collection($orders)->additional(['meta' => [
            'awaiting' => Order::whereIn('status', ['pending', 'paid', 'processing'])->count(),
        ]]);
    }

    public function updateStatus(Request $request, Order $order, StoreMailer $mailer)
    {
        $data = $request->validate(['status' => ['required', Rule::in(Order::STATUSES)]]);
        $order->update($data);
        if ($order->wasChanged('status')) {
            $mailer->orderStatusChanged($order);
        }

        return new OrderResource($order->load('items'));
    }

    public function destroy(Order $order)
    {
        $order->delete();

        return response()->noContent();
    }
}

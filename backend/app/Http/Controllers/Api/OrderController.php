<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\PromoCode;
use App\Services\OrderPricer;
use App\Services\Settings;
use App\Services\StoreMailer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function __construct(private OrderPricer $pricer, private Settings $settings) {}

    /** Prices a cart without saving anything, so checkout always shows what will be charged. */
    public function quote(Request $request)
    {
        $data = $request->validate($this->itemRules() + [
            'paymentMethodId' => ['nullable', 'string'],
            'promoCode' => ['nullable', 'string', 'max:40'],
        ]);
        $lines = $this->pricer->resolve($data['items'], checkAccount: false);
        $method = isset($data['paymentMethodId']) ? PaymentMethod::where('active', true)->find($data['paymentMethodId']) : null;

        $promo = null;
        $problem = null;
        if (filled($data['promoCode'] ?? null)) {
            $promo = PromoCode::firstWhere('code', strtoupper($data['promoCode']));
            $problem = $this->pricer->promoProblem($promo, $this->pricer->totals($lines, null, null)['subtotal']);
        }

        return response()->json($this->pricer->totals($lines, $method, $problem ? null : $promo) + [
            'promoCode' => $promo && ! $problem ? $promo->code : null,
            'promoError' => $problem,
            'items' => array_map(fn ($l) => ['denominationId' => (string) $l['denomination']->id, 'price' => $l['price']], $lines),
        ]);
    }

    public function store(Request $request, StoreMailer $mailer)
    {
        $data = $request->validate($this->itemRules() + [
            'paymentMethodId' => ['required', 'string'],
            'contactEmail' => ['required', 'email:rfc', 'max:190'],
            'promoCode' => ['nullable', 'string', 'max:40'],
            'expectedTotal' => ['required', 'numeric'],
        ], [], ['contactEmail' => 'contact email', 'paymentMethodId' => 'payment method']);

        $order = DB::transaction(function () use ($data) {
            $lines = $this->pricer->resolve($data['items']);
            $method = PaymentMethod::where('active', true)->find($data['paymentMethodId']);
            if (! $method) {
                throw ValidationException::withMessages(['paymentMethodId' => 'This payment method is no longer available. Please choose another.']);
            }

            $promo = null;
            if (filled($data['promoCode'] ?? null)) {
                // Locked so two checkouts cannot both take the last redemption.
                $promo = PromoCode::where('code', strtoupper($data['promoCode']))->lockForUpdate()->first();
                if ($problem = $this->pricer->promoProblem($promo, $this->pricer->totals($lines, null, null)['subtotal'])) {
                    throw ValidationException::withMessages(['promoCode' => $problem]);
                }
            }

            $totals = $this->pricer->totals($lines, $method, $promo);
            if (abs($totals['total'] - (float) $data['expectedTotal']) >= 0.005) {
                throw ValidationException::withMessages(['expectedTotal' => 'Prices have changed since you opened checkout. Please review the new total.']);
            }

            $order = Order::create($totals + [
                'reference' => Order::newReference(),
                'status' => 'pending',
                'payment_method_id' => $method->id,
                'payment_method_name' => $method->name,
                'payment_instructions' => $method->instructions,
                'payment_image' => $method->image,
                'promo_code_id' => $promo?->id,
                'promo_code' => $promo?->code,
                'contact_email' => $data['contactEmail'],
            ]);
            $order->items()->createMany(array_map(fn ($l) => [
                'game_id' => $l['game']->id,
                'denomination_id' => $l['denomination']->id,
                'game_title' => $l['game']->title,
                'game_icon' => $l['game']->icon_image ?: $l['game']->cover_image,
                'denomination_name' => $l['denomination']->name,
                'quantity' => $l['quantity'],
                'price' => $l['price'],
                'player_id' => $l['userId'],
                'server_id' => $l['serverId'],
            ], $lines));

            return $order;
        });

        $mailer->orderStatusChanged($order);
        $mailer->newOrderAlert($order);

        return OrderResource::masked($order->load('items'))->response()->setStatusCode(201);
    }

    public function show(string $reference)
    {
        return OrderResource::masked(Order::with('items')->where('reference', strtoupper($reference))->firstOrFail());
    }

    private function itemRules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1', 'max:20'],
            'items.*.gameId' => ['required', 'string'],
            'items.*.denominationId' => ['required', 'string'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.$this->settings->get('catalog.maxQuantity')],
            'items.*.userId' => ['nullable', 'string', 'max:120'],
            'items.*.serverId' => ['nullable', 'string', 'max:120'],
        ];
    }
}

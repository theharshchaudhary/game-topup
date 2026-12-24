<?php

namespace App\Services;

use App\Models\Game;
use App\Models\PaymentMethod;
use App\Models\PromoCode;
use Illuminate\Validation\ValidationException;

/** The only place order totals are computed. Prices from the browser are never trusted. */
class OrderPricer
{
    public function __construct(private Settings $settings) {}

    /**
     * Resolves cart lines against the live catalogue.
     *
     * @param  array<int, array{gameId: string, denominationId: string, quantity: int, userId?: ?string, serverId?: ?string}>  $lines
     * @return array<int, array{game: Game, denomination: \App\Models\Denomination, quantity: int, price: float, userId: ?string, serverId: ?string}>
     */
    public function resolve(array $lines, bool $checkAccount = true): array
    {
        $games = Game::visible()->with('denominations')->findMany(array_column($lines, 'gameId'))->keyBy('id');
        $resolved = [];

        foreach ($lines as $i => $line) {
            $game = $games->get($line['gameId']);
            $denomination = $game?->denominations->first(
                fn ($d) => $d->active && (string) $d->id === (string) $line['denominationId'],
            );
            if (! $denomination) {
                throw ValidationException::withMessages(["items.{$i}" => 'An item in your cart is no longer available. Please remove it and try again.']);
            }
            $userId = $game->requires_user_id ? trim((string) ($line['userId'] ?? '')) : null;
            $serverId = $game->requires_server_id ? trim((string) ($line['serverId'] ?? '')) : null;
            if ($checkAccount) {
                $this->checkAccount($game, $userId, $serverId, $i);
            }
            $resolved[] = [
                'game' => $game,
                'denomination' => $denomination,
                'quantity' => (int) $line['quantity'],
                'price' => $denomination->price,
                'userId' => $userId,
                'serverId' => $serverId,
            ];
        }

        return $resolved;
    }

    /** @return array{subtotal: float, fee: float, discount: float, total: float} */
    public function totals(array $resolved, ?PaymentMethod $method, ?PromoCode $promo): array
    {
        $decimals = $this->settings->decimals();
        $subtotal = round(array_sum(array_map(fn ($l) => $l['price'] * $l['quantity'], $resolved)), $decimals);
        $fee = $method ? round($method->fee_flat + $subtotal * $method->fee_percent / 100, $decimals) : 0.0;
        $discount = 0.0;
        if ($promo) {
            $discount = $promo->type === 'percent' ? $subtotal * $promo->value / 100 : $promo->value;
            if ($promo->max_discount > 0) {
                $discount = min($discount, $promo->max_discount);
            }
            $discount = round(min($discount, $subtotal), $decimals);
        }

        return ['subtotal' => $subtotal, 'fee' => $fee, 'discount' => $discount, 'total' => round($subtotal + $fee - $discount, $decimals)];
    }

    /** Returns why a promo cannot be used, or null when it can. */
    public function promoProblem(?PromoCode $promo, float $subtotal): ?string
    {
        return match (true) {
            ! $promo || ! $promo->active => 'Promo code not found or inactive.',
            $promo->expires_at && $promo->expires_at->format('Y-m-d') < now($this->settings->get('general.timezone'))->format('Y-m-d') => 'This promo has expired.',
            $promo->usage_limit > 0 && $promo->redemptions()->count() >= $promo->usage_limit => 'This promo has reached its usage limit.',
            $subtotal < $promo->min_spend => "Minimum spend of {$this->settings->money($promo->min_spend)} required.",
            default => null,
        };
    }

    private function checkAccount(Game $game, ?string $userId, ?string $serverId, int $i): void
    {
        if ($game->requires_user_id) {
            $valid = match ($game->user_id_format) {
                'numeric' => preg_match('/^\d+$/', $userId),
                'alphanumeric' => preg_match('/^[\pL\pN]+$/u', $userId),
                default => $userId !== '',
            };
            if (! $valid) {
                throw ValidationException::withMessages(["items.{$i}.userId" => "Please enter a valid {$game->user_id_label} for {$game->title}."]);
            }
        }
        if ($game->requires_server_id) {
            $options = $game->server_options ?: [];
            if ($serverId === '' || ($options && ! in_array($serverId, $options, true))) {
                throw ValidationException::withMessages(["items.{$i}.serverId" => "Please choose a valid server for {$game->title}."]);
            }
        }
    }
}

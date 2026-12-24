<?php

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/** @mixin Order */
class OrderResource extends JsonResource
{
    private bool $masked = false;

    /** For the public tracking page, where anyone holding the reference can look. */
    public static function masked(Order $order): self
    {
        $resource = new self($order);
        $resource->masked = true;

        return $resource;
    }

    public function toArray(Request $request): array
    {
        $first = $this->items->first();

        return [
            'id' => (string) $this->id,
            'reference' => $this->reference,
            'status' => $this->status,
            'subtotal' => $this->subtotal,
            'fee' => $this->fee,
            'discount' => $this->discount,
            'total' => $this->total,
            'paymentMethodName' => $this->payment_method_name,
            'paymentInstructions' => (string) $this->payment_instructions,
            'paymentImage' => $this->payment_image,
            'promoCode' => $this->promo_code,
            'contactEmail' => $this->masked ? $this->maskEmail($this->contact_email) : $this->contact_email,
            'createdAt' => $this->created_at->toIso8601String(),
            'updatedAt' => $this->updated_at->toIso8601String(),
            'gameTitle' => $this->items->pluck('game_title')->unique()->implode(', ') ?: null,
            'userId' => $first?->player_id,
            'items' => $this->items->map(fn ($i) => [
                'gameId' => $i->game_id === null ? null : (string) $i->game_id,
                'gameTitle' => $i->game_title,
                'gameIcon' => $i->game_icon,
                'denominationId' => $i->denomination_id === null ? null : (string) $i->denomination_id,
                'denominationName' => $i->denomination_name,
                'quantity' => $i->quantity,
                'price' => $i->price,
                'userId' => $i->player_id,
                'serverId' => $i->server_id,
            ])->all(),
        ];
    }

    private function maskEmail(string $email): string
    {
        return Str::mask(Str::before($email, '@'), '*', 2).'@'.Str::after($email, '@');
    }
}

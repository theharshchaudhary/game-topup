<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PromoCode */
class PromoCodeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'code' => $this->code,
            'type' => $this->type,
            'value' => $this->value,
            'minSpend' => $this->min_spend,
            'maxDiscount' => $this->max_discount,
            'usageLimit' => $this->usage_limit,
            'usedCount' => $this->redemptions_count ?? $this->redemptions()->count(),
            'active' => $this->active,
            'expiresAt' => $this->expires_at?->format('Y-m-d'),
        ];
    }
}

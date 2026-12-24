<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PaymentMethod */
class PaymentMethodResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'category' => $this->category,
            'name' => $this->name,
            'provider' => $this->provider,
            'feeFlat' => $this->fee_flat,
            'feePercent' => $this->fee_percent,
            'instructions' => (string) $this->instructions,
            'image' => $this->image,
            'active' => $this->active,
            'sortOrder' => $this->sort_order,
        ];
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PromoCode extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'value' => 'float',
            'min_spend' => 'float',
            'max_discount' => 'float',
            'expires_at' => 'date:Y-m-d',
        ];
    }

    /**
     * Orders that consume a redemption. Usage is counted from these rather than
     * stored, so failed, expired and refunded orders hand their redemption back.
     */
    public function redemptions(): HasMany
    {
        return $this->hasMany(Order::class)->whereNotIn('status', Order::VOID_STATUSES);
    }
}

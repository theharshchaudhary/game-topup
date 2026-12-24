<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    public const STATUSES = ['pending', 'paid', 'processing', 'completed', 'failed', 'refunded', 'expired'];

    public const VOID_STATUSES = ['failed', 'refunded', 'expired'];

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['subtotal' => 'float', 'fee' => 'float', 'discount' => 'float', 'total' => 'float'];
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * References double as the lookup key on the public tracking page, so they
     * must not be guessable. Ambiguous characters (0/O, 1/I) are left out.
     */
    public static function newReference(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        do {
            $code = '';
            for ($i = 0; $i < 10; $i++) {
                $code .= $alphabet[random_int(0, 31)];
            }
            $reference = 'INV-'.$code;
        } while (self::where('reference', $reference)->exists());

        return $reference;
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Game extends Model
{
    public const USER_ID_FORMATS = ['numeric', 'alphanumeric', 'any'];

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'featured' => 'boolean',
            'popular' => 'boolean',
            'active' => 'boolean',
            'requires_user_id' => 'boolean',
            'requires_server_id' => 'boolean',
            'noindex' => 'boolean',
            'server_options' => 'array',
            'ratings' => 'float',
        ];
    }

    public function denominations(): HasMany
    {
        return $this->hasMany(Denomination::class)->orderBy('sort_order')->orderBy('id');
    }

    public function scopeVisible(Builder $query): void
    {
        $query->where('active', true);
    }

    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('sort_order')->orderBy('id');
    }
}

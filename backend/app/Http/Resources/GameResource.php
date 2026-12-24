<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Game */
class GameResource extends JsonResource
{
    /** Set for admin responses, which also include hidden packages and SEO fields. */
    public static function admin($game): array
    {
        return self::shape($game, true);
    }

    public function toArray(Request $request): array
    {
        return self::shape($this->resource, false);
    }

    private static function shape($g, bool $admin): array
    {
        $data = [
            'id' => (string) $g->id,
            'slug' => $g->slug,
            'title' => $g->title,
            'publisher' => $g->publisher,
            'genre' => $g->genre,
            'description' => (string) $g->description,
            'currencyName' => $g->currency_name,
            'currencyIcon' => $g->currency_icon,
            'coverImage' => $g->cover_image,
            'bannerImage' => $g->banner_image ?: $g->cover_image,
            'iconImage' => $g->icon_image ?: $g->cover_image,
            'featured' => $g->featured,
            'popular' => $g->popular,
            'active' => $g->active,
            'sortOrder' => $g->sort_order,
            'ratings' => $g->ratings,
            'playersOnline' => $g->players_online,
            'requiresUserId' => $g->requires_user_id,
            'userIdLabel' => $g->user_id_label,
            'userIdPlaceholder' => $g->user_id_placeholder,
            'userIdHelp' => $g->user_id_help,
            'userIdFormat' => $g->user_id_format,
            'requiresServerId' => $g->requires_server_id,
            'serverOptions' => $g->server_options ?? [],
            'denominations' => $g->denominations
                ->filter(fn ($d) => $admin || $d->active)
                ->map(fn ($d) => [
                    'id' => (string) $d->id,
                    'name' => $d->name,
                    'amount' => $d->amount,
                    'price' => $d->price,
                    'bonus' => $d->bonus,
                    'badge' => $d->badge,
                    'active' => $d->active,
                ])->values()->all(),
        ];

        return $admin ? [
            ...$data,
            'bannerImage' => $g->banner_image,
            'iconImage' => $g->icon_image,
            'metaTitle' => (string) $g->meta_title,
            'metaDescription' => (string) $g->meta_description,
            'noindex' => $g->noindex,
        ] : $data;
    }
}

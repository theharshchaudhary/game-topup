<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Page */
class PageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'body' => $this->body,
            'metaTitle' => (string) $this->meta_title,
            'metaDescription' => (string) $this->meta_description,
            'noindex' => $this->noindex,
            'active' => $this->active,
            'showInFooter' => $this->show_in_footer,
            'sortOrder' => $this->sort_order,
            'updatedAt' => $this->updated_at->toIso8601String(),
        ];
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\GameResource;
use App\Http\Resources\PaymentMethodResource;
use App\Models\Game;
use App\Models\Page;
use App\Models\PaymentMethod;
use App\Services\Seo;
use App\Services\Storefront;
use Illuminate\Http\Request;

class StoreController extends Controller
{
    public function settings(Storefront $storefront)
    {
        return response()->json($storefront->settings());
    }

    public function seo(Request $request, Seo $seo)
    {
        $request->validate(['path' => ['required', 'string', 'max:500']]);

        return response()->json($seo->forPath($request->query('path')));
    }

    public function games()
    {
        return GameResource::collection(Game::visible()->ordered()->with('denominations')->get());
    }

    public function game(string $slug)
    {
        return new GameResource(Game::visible()->with('denominations')->where('slug', $slug)->firstOrFail());
    }

    public function paymentMethods()
    {
        return PaymentMethodResource::collection(PaymentMethod::where('active', true)->orderBy('sort_order')->orderBy('id')->get());
    }

    public function page(string $slug)
    {
        $page = Page::visible()->where('slug', $slug)->firstOrFail();

        return response()->json(['slug' => $page->slug, 'title' => $page->title, 'html' => $page->html(), 'updatedAt' => $page->updated_at->toIso8601String()]);
    }
}

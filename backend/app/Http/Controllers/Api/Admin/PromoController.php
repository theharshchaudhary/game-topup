<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PromoCodeResource;
use App\Models\PromoCode;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PromoController extends Controller
{
    public function index()
    {
        return PromoCodeResource::collection(PromoCode::withCount('redemptions')->latest('id')->get());
    }

    public function store(Request $request)
    {
        return $this->save($request, new PromoCode)->response()->setStatusCode(201);
    }

    public function update(Request $request, PromoCode $promo)
    {
        return $this->save($request, $promo);
    }

    public function destroy(PromoCode $promo)
    {
        $promo->delete();

        return response()->noContent();
    }

    private function save(Request $request, PromoCode $promo): PromoCodeResource
    {
        $request->merge(['code' => strtoupper(trim((string) $request->input('code')))]);
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', 'regex:/^[A-Z0-9_-]+$/', Rule::unique('promo_codes')->ignore($promo)],
            'type' => ['required', Rule::in(['percent', 'flat'])],
            'value' => ['required', 'numeric', 'gt:0', $request->input('type') === 'percent' ? 'max:100' : 'max:999999999999'],
            'minSpend' => ['required', 'numeric', 'min:0', 'max:999999999999'],
            'maxDiscount' => ['nullable', 'numeric', 'min:0', 'max:999999999999'],
            'usageLimit' => ['required', 'integer', 'min:0', 'max:4000000000'],
            'active' => ['required', 'boolean'],
            'expiresAt' => ['nullable', 'date_format:Y-m-d'],
        ], ['code.regex' => 'Codes may only use letters, numbers, hyphens and underscores.']);
        $promo->fill([
            'code' => $data['code'],
            'type' => $data['type'],
            'value' => $data['value'],
            'min_spend' => $data['minSpend'],
            'max_discount' => $data['type'] === 'percent' ? ($data['maxDiscount'] ?? null) : null,
            'usage_limit' => $data['usageLimit'],
            'active' => $data['active'],
            'expires_at' => $data['expiresAt'] ?? null,
        ])->save();

        return new PromoCodeResource($promo);
    }
}

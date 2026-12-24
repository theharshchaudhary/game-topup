<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentMethodResource;
use App\Models\PaymentMethod;
use Illuminate\Http\Request;

class PaymentMethodController extends Controller
{
    public function index()
    {
        return PaymentMethodResource::collection(PaymentMethod::orderBy('sort_order')->orderBy('id')->get());
    }

    public function store(Request $request)
    {
        return $this->save($request, new PaymentMethod)->response()->setStatusCode(201);
    }

    public function update(Request $request, PaymentMethod $paymentMethod)
    {
        return $this->save($request, $paymentMethod);
    }

    public function destroy(PaymentMethod $paymentMethod)
    {
        $paymentMethod->delete();

        return response()->noContent();
    }

    private function save(Request $request, PaymentMethod $method): PaymentMethodResource
    {
        $data = $request->validate([
            'category' => ['required', 'string', 'max:60'],
            'name' => ['required', 'string', 'max:120'],
            'provider' => ['nullable', 'string', 'max:60'],
            'feeFlat' => ['required', 'numeric', 'min:0', 'max:999999999999'],
            'feePercent' => ['required', 'numeric', 'min:0', 'max:100'],
            'instructions' => ['nullable', 'string', 'max:5000'],
            'image' => ['nullable', 'string', 'max:2048', 'regex:~^(/(?!/)|https?://)~i'],
            'active' => ['required', 'boolean'],
            'sortOrder' => ['required', 'integer', 'min:0', 'max:100000'],
        ]);
        $method->fill([
            'category' => $data['category'],
            'name' => $data['name'],
            'provider' => $data['provider'] ?? '',
            'fee_flat' => $data['feeFlat'],
            'fee_percent' => $data['feePercent'],
            'instructions' => $data['instructions'] ?? '',
            'image' => $data['image'] ?? '',
            'active' => $data['active'],
            'sort_order' => $data['sortOrder'],
        ])->save();

        return new PaymentMethodResource($method);
    }
}

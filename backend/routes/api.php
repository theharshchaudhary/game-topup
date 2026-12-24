<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\StoreController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:store')->group(function () {
    Route::get('settings', [StoreController::class, 'settings']);
    Route::get('seo', [StoreController::class, 'seo']);
    Route::get('games', [StoreController::class, 'games']);
    Route::get('games/{slug}', [StoreController::class, 'game']);
    Route::get('pages/{slug}', [StoreController::class, 'page']);
    Route::get('payment-methods', [StoreController::class, 'paymentMethods']);
    Route::post('checkout/quote', [OrderController::class, 'quote']);
});
Route::post('orders', [OrderController::class, 'store'])->middleware('throttle:orders');
Route::get('orders/{reference}', [OrderController::class, 'show'])->middleware('throttle:tracking');

Route::prefix('admin')->group(function () {
    Route::post('login', [Admin\AuthController::class, 'login'])->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [Admin\AuthController::class, 'logout']);
        Route::get('me', [Admin\AuthController::class, 'me']);
        Route::put('me', [Admin\AuthController::class, 'update'])->middleware('throttle:login');

        Route::get('stats', Admin\StatsController::class);
        Route::apiResource('games', Admin\GameController::class)->except('show');
        Route::apiResource('promos', Admin\PromoController::class)->except('show');
        Route::apiResource('payment-methods', Admin\PaymentMethodController::class)->except('show');
        Route::apiResource('pages', Admin\PageController::class)->except('show');
        Route::get('orders', [Admin\OrderController::class, 'index']);
        Route::patch('orders/{order}/status', [Admin\OrderController::class, 'updateStatus']);
        Route::delete('orders/{order}', [Admin\OrderController::class, 'destroy']);
        Route::post('uploads', [Admin\UploadController::class, 'store']);

        Route::get('settings', [Admin\SettingsController::class, 'index']);
        Route::put('settings/{group}', [Admin\SettingsController::class, 'update']);
        Route::post('mail/test', [Admin\SettingsController::class, 'testMail']);
        Route::get('mail/logs', [Admin\SettingsController::class, 'mailLogs']);
        Route::get('indexing', [Admin\SettingsController::class, 'indexing']);
        Route::post('indexing/submit', [Admin\SettingsController::class, 'submitIndexing']);
    });
});

Route::fallback(fn () => response()->json(['message' => 'Not found.'], 404));

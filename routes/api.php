<?php

use App\Http\Controllers\Api\V1\CustomerController;
use App\Http\Controllers\Api\V1\PlanController;
use App\Http\Controllers\Api\V1\SubscriptionController;
use App\Http\Controllers\Api\V1\WebhookController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        DB::connection()->getPdo();
        Redis::ping();

        return response()->json([
            'status' => 'ok',
            'database' => 'connected',
            'redis' => 'connected',
            'timestamp' => now()->toIso8601String(),
        ]);
    });

    Route::post('/webhooks/payments', [WebhookController::class, 'handle'])
        ->middleware('webhook.signature');

    Route::middleware(['auth:sanctum', 'idempotency'])->group(function () {
        Route::apiResource('plans', PlanController::class)->only(['index', 'store', 'show']);
        Route::apiResource('customers', CustomerController::class)->only(['index', 'store', 'show']);
        Route::apiResource('subscriptions', SubscriptionController::class)->only(['index', 'store', 'show']);
        Route::patch('subscriptions/{subscription}/cancel', [SubscriptionController::class, 'cancel']);
    });
});

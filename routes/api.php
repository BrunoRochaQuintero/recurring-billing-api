<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CustomerController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\InvoiceController;
use App\Http\Controllers\Api\V1\PlanController;
use App\Http\Controllers\Api\V1\SubscriptionController;
use App\Http\Controllers\Api\V1\WebhookController;
use App\Http\Controllers\Api\V1\WebhookEventController;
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

    Route::post('/auth/login', [AuthController::class, 'login']);

    Route::post('/webhooks/payments', [WebhookController::class, 'handle'])
        ->middleware('webhook.signature');

    Route::middleware(['auth:sanctum', 'idempotency'])->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::apiResource('plans', PlanController::class)->only(['index', 'store', 'show']);
        Route::apiResource('customers', CustomerController::class)->only(['index', 'store', 'show']);
        Route::apiResource('subscriptions', SubscriptionController::class)->only(['index', 'store', 'show']);
        Route::patch('subscriptions/{subscription}/cancel', [SubscriptionController::class, 'cancel']);
        Route::get('/invoices', [InvoiceController::class, 'index']);
        Route::get('/webhook-events', [WebhookEventController::class, 'index']);
    });
});

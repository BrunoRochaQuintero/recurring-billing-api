<?php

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
});

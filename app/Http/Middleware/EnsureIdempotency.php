<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class EnsureIdempotency
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethod('POST')) {
            return $next($request);
        }

        $idempotencyKey = $request->header('Idempotency-Key');

        if (blank($idempotencyKey)) {
            return $next($request);
        }

        $userId = $request->user()?->id ?? 'guest';
        $cacheKey = "idempotency:{$userId}:{$request->path()}:{$idempotencyKey}";

        if ($cached = Cache::get($cacheKey)) {
            return response($cached['body'], $cached['status'])
                ->withHeaders($cached['headers'])
                ->header('X-Idempotent-Replay', 'true');
        }

        $lock = Cache::lock("lock:{$cacheKey}", 10);

        if (! $lock->get()) {
            return response()->json([
                'message' => 'A request with this Idempotency-Key is already being processed.',
            ], 409);
        }

        try {
            if ($cached = Cache::get($cacheKey)) {
                return response($cached['body'], $cached['status'])
                    ->withHeaders($cached['headers'])
                    ->header('X-Idempotent-Replay', 'true');
            }

            /** @var Response $response */
            $response = $next($request);

            if ($response->isSuccessful()) {
                Cache::put($cacheKey, [
                    'status' => $response->getStatusCode(),
                    'headers' => ['Content-Type' => $response->headers->get('Content-Type', 'application/json')],
                    'body' => $response->getContent(),
                ], now()->addHours(24));
            }

            return $response;
        } finally {
            $lock->release();
        }
    }
}

<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\WebhookEventStatus;
use App\Http\Controllers\Controller;
use App\Jobs\HandleWebhookEventJob;
use App\Models\WebhookEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebhookController extends Controller
{
    public function handle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => ['required', 'string', 'max:150'],
            'event_type' => ['required', 'string', 'in:invoice.paid,invoice.payment_failed'],
            'data' => ['required', 'array'],
            'data.invoice_id' => ['required', 'uuid'],
        ]);

        $event = WebhookEvent::firstOrCreate(
            ['event_id' => $validated['event_id']],
            [
                'event_type' => $validated['event_type'],
                'payload' => $request->all(),
                'status' => WebhookEventStatus::Received,
            ]
        );

        if (! $event->wasRecentlyCreated) {
            return response()->json([
                'message' => 'Webhook event already received.',
                'event_id' => $event->event_id,
            ], 200);
        }

        HandleWebhookEventJob::dispatch($event->id);

        return response()->json([
            'message' => 'Webhook accepted for processing.',
            'event_id' => $event->event_id,
        ], 202);
    }
}

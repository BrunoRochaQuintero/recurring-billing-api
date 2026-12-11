<?php

namespace App\Jobs;

use App\Actions\Billing\ProcessPaymentWebhookAction;
use App\Models\WebhookEvent;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class HandleWebhookEventJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 15;

    public function __construct(
        public readonly string $webhookEventId
    ) {}

    public function handle(ProcessPaymentWebhookAction $action): void
    {
        $event = WebhookEvent::findOrFail($this->webhookEventId);
        $action->execute($event);
    }
}

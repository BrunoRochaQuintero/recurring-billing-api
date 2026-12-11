<?php

namespace App\Jobs;

use App\Actions\Billing\RenewSubscriptionAction;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ChargeSubscriptionJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 10;

    public function __construct(
        public readonly string $subscriptionId
    ) {}

    public function handle(RenewSubscriptionAction $action): void
    {
        $action->execute($this->subscriptionId);
    }
}

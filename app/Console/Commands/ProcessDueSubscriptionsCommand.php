<?php

namespace App\Console\Commands;

use App\Enums\SubscriptionStatus;
use App\Jobs\ChargeSubscriptionJob;
use App\Models\Subscription;
use Illuminate\Console\Command;

class ProcessDueSubscriptionsCommand extends Command
{
    protected $signature = 'billing:process-due';

    protected $description = 'Dispatch renewal jobs for active subscriptions whose next_billing_at is due';

    public function handle(): int
    {
        $dispatched = 0;

        Subscription::query()
            ->where('status', SubscriptionStatus::Active)
            ->where('next_billing_at', '<=', now())
            ->chunkById(100, function ($subscriptions) use (&$dispatched) {
                foreach ($subscriptions as $subscription) {
                    ChargeSubscriptionJob::dispatch($subscription->id);
                    $dispatched++;
                }
            });

        $this->info("Dispatched {$dispatched} subscription renewal job(s).");

        return self::SUCCESS;
    }
}

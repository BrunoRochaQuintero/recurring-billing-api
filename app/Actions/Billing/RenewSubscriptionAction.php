<?php

namespace App\Actions\Billing;

use App\Enums\InvoiceStatus;
use App\Enums\PlanInterval;
use App\Enums\SubscriptionStatus;
use App\Models\Invoice;
use App\Models\Subscription;
use Illuminate\Support\Facades\DB;

class RenewSubscriptionAction
{
    public function execute(string $subscriptionId): ?Invoice
    {
        return DB::transaction(function () use ($subscriptionId) {
            $subscription = Subscription::with('plan')
                ->whereKey($subscriptionId)
                ->lockForUpdate()
                ->first();

            if (! $subscription) {
                return null;
            }

            // Garante que ainda está ativa e realmente vencida após adquirir o lock
            if (
                $subscription->status !== SubscriptionStatus::Active ||
                $subscription->next_billing_at->isFuture()
            ) {
                return null;
            }

            $invoice = $subscription->invoices()->create([
                'amount_cents' => $subscription->plan->amount_cents,
                'status' => InvoiceStatus::Pending,
                'due_date' => now()->toDateString(),
            ]);

            $nextBilling = match ($subscription->plan->interval) {
                PlanInterval::Monthly => $subscription->next_billing_at->copy()->addMonth(),
                PlanInterval::Yearly => $subscription->next_billing_at->copy()->addYear(),
            };

            $subscription->update([
                'next_billing_at' => $nextBilling,
            ]);

            return $invoice;
        });
    }
}

<?php

namespace App\Actions\Billing;

use App\Enums\InvoiceStatus;
use App\Enums\PlanInterval;
use App\Enums\SubscriptionStatus;
use App\Models\Plan;
use App\Models\Subscription;
use Illuminate\Support\Facades\DB;

class CreateSubscriptionAction
{
    public function execute(string $customerId, string $planId): Subscription
    {
        return DB::transaction(function () use ($customerId, $planId) {
            $plan = Plan::findOrFail($planId);
            $now = now();

            $nextBilling = match ($plan->interval) {
                PlanInterval::Monthly => $now->copy()->addMonth(),
                PlanInterval::Yearly => $now->copy()->addYear(),
            };

            $subscription = Subscription::create([
                'customer_id' => $customerId,
                'plan_id' => $plan->id,
                'status' => SubscriptionStatus::Active,
                'next_billing_at' => $nextBilling,
            ]);

            $subscription->invoices()->create([
                'amount_cents' => $plan->amount_cents,
                'status' => InvoiceStatus::Pending,
                'due_date' => $now->toDateString(),
            ]);

            return $subscription->load(['customer', 'plan', 'invoices']);
        });
    }
}

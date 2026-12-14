<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\InvoiceStatus;
use App\Enums\PlanInterval;
use App\Enums\SubscriptionStatus;
use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Subscription;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $activeSubscriptions = Subscription::with('plan')
            ->where('status', SubscriptionStatus::Active)
            ->get();

        $mrrCents = $activeSubscriptions->sum(function (Subscription $sub) {
            return $sub->plan->interval === PlanInterval::Yearly
                ? (int) round($sub->plan->amount_cents / 12)
                : $sub->plan->amount_cents;
        });

        return response()->json([
            'data' => [
                'mrr_cents' => $mrrCents,
                'subscriptions' => [
                    'active' => $activeSubscriptions->count(),
                    'past_due' => Subscription::where('status', SubscriptionStatus::PastDue)->count(),
                    'canceled' => Subscription::where('status', SubscriptionStatus::Canceled)->count(),
                ],
                'invoices' => [
                    'pending_count' => Invoice::where('status', InvoiceStatus::Pending)->count(),
                    'pending_cents' => (int) Invoice::where('status', InvoiceStatus::Pending)->sum('amount_cents'),
                    'paid_count' => Invoice::where('status', InvoiceStatus::Paid)->count(),
                    'paid_cents' => (int) Invoice::where('status', InvoiceStatus::Paid)->sum('amount_cents'),
                    'failed_count' => Invoice::where('status', InvoiceStatus::Failed)->count(),
                ],
            ],
        ]);
    }
}

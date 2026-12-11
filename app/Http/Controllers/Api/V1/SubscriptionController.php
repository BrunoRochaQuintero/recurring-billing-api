<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Billing\CreateSubscriptionAction;
use App\Enums\SubscriptionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSubscriptionRequest;
use App\Http\Resources\SubscriptionResource;
use App\Models\Subscription;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SubscriptionController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $subscriptions = Subscription::with(['customer', 'plan'])->latest()->paginate();

        return SubscriptionResource::collection($subscriptions);
    }

    public function store(StoreSubscriptionRequest $request, CreateSubscriptionAction $action): JsonResponse
    {
        $subscription = $action->execute(
            customerId: $request->validated('customer_id'),
            planId: $request->validated('plan_id'),
        );

        return (new SubscriptionResource($subscription))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Subscription $subscription): SubscriptionResource
    {
        return new SubscriptionResource($subscription->load(['customer', 'plan', 'invoices']));
    }

    public function cancel(Subscription $subscription): SubscriptionResource
    {
        if ($subscription->status !== SubscriptionStatus::Canceled) {
            $subscription->update([
                'status' => SubscriptionStatus::Canceled,
                'canceled_at' => now(),
            ]);
        }

        return new SubscriptionResource($subscription->fresh(['customer', 'plan']));
    }
}

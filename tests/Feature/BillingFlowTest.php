<?php

use App\Enums\InvoiceStatus;
use App\Enums\SubscriptionStatus;
use App\Models\Customer;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
});

it('creates a subscription and generates the initial pending invoice', function () {
    $customer = Customer::factory()->create();
    $plan = Plan::factory()->create(['amount_cents' => 4990]);

    $response = $this->postJson('/api/v1/subscriptions', [
        'customer_id' => $customer->id,
        'plan_id' => $plan->id,
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', SubscriptionStatus::Active->value)
        ->assertJsonCount(1, 'data.invoices')
        ->assertJsonPath('data.invoices.0.amount_cents', 4990)
        ->assertJsonPath('data.invoices.0.status', InvoiceStatus::Pending->value);
});

it('prevents duplicate resource creation when reusing an Idempotency-Key', function () {
    $headers = ['Idempotency-Key' => 'idem-key-12345'];
    $payload = [
        'name' => 'Plano Gold',
        'amount_cents' => 7990,
        'interval' => 'monthly',
    ];

    $first = $this->postJson('/api/v1/plans', $payload, $headers)->assertCreated();
    $second = $this->postJson('/api/v1/plans', $payload, $headers)->assertCreated();

    $second->assertHeader('X-Idempotent-Replay', 'true');
    expect($first->json('data.id'))->toBe($second->json('data.id'));
    $this->assertDatabaseCount('plans', 1);
});

it('processes due subscriptions and generates renewal invoices', function () {
    $customer = Customer::factory()->create();
    $plan = Plan::factory()->create(['amount_cents' => 2990]);

    $subscription = Subscription::create([
        'customer_id' => $customer->id,
        'plan_id' => $plan->id,
        'status' => SubscriptionStatus::Active,
        'next_billing_at' => now()->subHour(),
    ]);

    $this->artisan('billing:process-due')->assertSuccessful();

    $this->assertDatabaseCount('invoices', 1);
    expect($subscription->fresh()->next_billing_at->isFuture())->toBeTrue();
});

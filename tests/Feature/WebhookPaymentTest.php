<?php

use App\Enums\InvoiceStatus;
use App\Enums\SubscriptionStatus;
use App\Enums\WebhookEventStatus;
use App\Models\Customer;
use App\Models\Plan;
use App\Models\Subscription;

it('rejects webhooks with invalid HMAC signature', function () {
    $payload = json_encode(['event_id' => 'evt_001', 'event_type' => 'invoice.paid']);

    $this->call('POST', '/api/v1/webhooks/payments', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_X_SIGNATURE' => 'invalid-signature'], $payload)->assertUnauthorized();
});

it('processes valid invoice.paid webhook and ignores duplicate event_id', function () {
    $customer = Customer::factory()->create();
    $plan = Plan::factory()->create(['amount_cents' => 4990]);
    $subscription = Subscription::create([
        'customer_id' => $customer->id,
        'plan_id' => $plan->id,
        'status' => SubscriptionStatus::PastDue,
        'next_billing_at' => now()->addMonth(),
    ]);
    $invoice = $subscription->invoices()->create([
        'amount_cents' => 4990,
        'status' => InvoiceStatus::Pending,
        'due_date' => now()->toDateString(),
    ]);

    $body = json_encode([
        'event_id' => 'evt_unique_999',
        'event_type' => 'invoice.paid',
        'data' => [
            'invoice_id' => $invoice->id,
        ],
    ]);

    $signature = hash_hmac('sha256', $body, config('services.webhook.secret'));
    $server = [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_SIGNATURE' => $signature,
    ];

    // 1.ª entrega: processa e baixa a fatura
    $this->call('POST', '/api/v1/webhooks/payments', [], [], [], $server, $body)
        ->assertAccepted();

    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Paid);
    expect($subscription->fresh()->status)->toBe(SubscriptionStatus::Active);
    $this->assertDatabaseHas('webhook_events', [
        'event_id' => 'evt_unique_999',
        'status' => WebhookEventStatus::Processed->value,
    ]);

    // 2.ª entrega duplicada: ignorada com 200 OK
    $this->call('POST', '/api/v1/webhooks/payments', [], [], [], $server, $body)
        ->assertOk()
        ->assertJsonPath('message', 'Webhook event already received.');

    $this->assertDatabaseCount('webhook_events', 1);
});

<?php

namespace App\Actions\Billing;

use App\Enums\InvoiceStatus;
use App\Enums\SubscriptionStatus;
use App\Enums\WebhookEventStatus;
use App\Models\Invoice;
use App\Models\WebhookEvent;
use Illuminate\Support\Facades\DB;
use Throwable;

class ProcessPaymentWebhookAction
{
    public function execute(WebhookEvent $event): void
    {
        if ($event->status === WebhookEventStatus::Processed) {
            return;
        }

        try {
            DB::transaction(function () use ($event) {
                $invoiceId = data_get($event->payload, 'data.invoice_id');
                $invoice = Invoice::with('subscription')
                    ->whereKey($invoiceId)
                    ->lockForUpdate()
                    ->firstOrFail();

                match ($event->event_type) {
                    'invoice.paid' => $this->markAsPaid($invoice),
                    'invoice.payment_failed' => $this->markAsFailed($invoice),
                    default => null,
                };

                $event->update([
                    'status' => WebhookEventStatus::Processed,
                    'processed_at' => now(),
                    'error_message' => null,
                ]);
            });
        } catch (Throwable $e) {
            $event->update([
                'status' => WebhookEventStatus::Failed,
                'error_message' => $e->getMessage(),
            ]);

            throw $e;
        }
    }

    private function markAsPaid(Invoice $invoice): void
    {
        if ($invoice->status === InvoiceStatus::Paid) {
            return;
        }

        $invoice->update([
            'status' => InvoiceStatus::Paid,
            'paid_at' => now(),
        ]);

        if ($invoice->subscription->status === SubscriptionStatus::PastDue) {
            $invoice->subscription->update([
                'status' => SubscriptionStatus::Active,
            ]);
        }
    }

    private function markAsFailed(Invoice $invoice): void
    {
        $invoice->update([
            'status' => InvoiceStatus::Failed,
        ]);

        if ($invoice->subscription->status === SubscriptionStatus::Active) {
            $invoice->subscription->update([
                'status' => SubscriptionStatus::PastDue,
            ]);
        }
    }
}

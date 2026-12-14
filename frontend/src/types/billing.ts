export type PlanInterval = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'past_due' | 'canceled';
export type InvoiceStatus = 'pending' | 'paid' | 'failed';
export type WebhookEventStatus = 'received' | 'processed' | 'failed';

export interface Plan {
  id: string;
  name: string;
  amount_cents: number;
  interval: PlanInterval;
  active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  document: string;
  external_id: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  subscription_id: string;
  amount_cents: number;
  status: InvoiceStatus;
  due_date: string;
  paid_at: string | null;
  subscription?: Subscription;
}

export interface Subscription {
  id: string;
  status: SubscriptionStatus;
  next_billing_at: string;
  canceled_at: string | null;
  customer?: Customer;
  plan?: Plan;
  invoices?: Invoice[];
  created_at: string;
}

export interface WebhookEvent {
  id: string;
  event_id: string;
  event_type: string;
  status: WebhookEventStatus;
  payload: Record<string, unknown>;
  error_message: string | null;
  processed_at: string | null;
  created_at: string;
}

export interface DashboardMetrics {
  mrr_cents: number;
  subscriptions: {
    active: number;
    past_due: number;
    canceled: number;
  };
  invoices: {
    pending_count: number;
    pending_cents: number;
    paid_count: number;
    paid_cents: number;
    failed_count: number;
  };
}
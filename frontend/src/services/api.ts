import type {
  Customer,
  DashboardMetrics,
  Invoice,
  Plan,
  Subscription,
  WebhookEvent,
} from '../types/billing';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1';
const WEBHOOK_SECRET = import.meta.env.VITE_WEBHOOK_SECRET ?? 'whsec_local_dev_secret_key';

export function getStoredToken(): string | null {
  return localStorage.getItem('billing_token');
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem('billing_token', token);
  } else {
    localStorage.removeItem('billing_token');
  }
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

async function signHmacSha256(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface RequestResult<T> {
  data: T;
  status: number;
  idempotencyKey?: string;
  replayed?: boolean;
}

async function request<T>(
  endpoint: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<RequestResult<T>> {
  const token = getStoredToken();
  const method = (options.method ?? 'GET').toUpperCase();
  const idempotencyKey =
    method === 'POST' ? (options.idempotencyKey ?? crypto.randomUUID()) : undefined;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    setStoredToken(null);
    window.dispatchEvent(new Event('auth:unauthorized'));
  }

  const text = await response.text();
  const json = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const firstError = json?.errors
      ? (Object.values(json.errors)[0] as string[])?.[0]
      : null;
    throw new Error(firstError ?? json?.message ?? 'Erro na requisição.');
  }

  return {
    data: json,
    status: response.status,
    idempotencyKey,
    replayed: response.headers.get('X-Idempotent-Replay') === 'true',
  };
}

export const billingApi = {
  async login(email: string, password: string) {
    const res = await request<{ token: string; user: { name: string; email: string } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    setStoredToken(res.data.token);
    return res.data;
  },

  async getDashboard(): Promise<DashboardMetrics> {
    const res = await request<{ data: DashboardMetrics }>('/dashboard');
    return res.data.data;
  },

  async getPlans(): Promise<Plan[]> {
    const res = await request<{ data: Plan[] }>('/plans');
    return res.data.data;
  },

  async createPlan(
    payload: { name: string; amount_cents: number; interval: 'monthly' | 'yearly' },
    idempotencyKey?: string
  ) {
    return request<{ data: Plan }>('/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
    });
  },

  async getCustomers(): Promise<Customer[]> {
    const res = await request<{ data: Customer[] }>('/customers');
    return res.data.data;
  },

  async createCustomer(
    payload: { name: string; email: string; document: string; external_id?: string },
    idempotencyKey?: string
  ) {
    return request<{ data: Customer }>('/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
    });
  },

  async getSubscriptions(): Promise<Subscription[]> {
    const res = await request<{ data: Subscription[] }>('/subscriptions');
    return res.data.data;
  },

  async createSubscription(
    payload: { customer_id: string; plan_id: string },
    idempotencyKey?: string
  ) {
    return request<{ data: Subscription }>('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
    });
  },

  async cancelSubscription(subscriptionId: string) {
    return request<{ data: Subscription }>(`/subscriptions/${subscriptionId}/cancel`, {
      method: 'PATCH',
    });
  },

  async getInvoices(): Promise<Invoice[]> {
    const res = await request<{ data: Invoice[] }>('/invoices');
    return res.data.data;
  },

  async getWebhookEvents(): Promise<WebhookEvent[]> {
    const res = await request<{ data: WebhookEvent[] }>('/webhook-events');
    return res.data.data;
  },

  async simulateWebhook(
    eventType: 'invoice.paid' | 'invoice.payment_failed',
    invoiceId: string,
    customEventId?: string
  ) {
    const eventId = customEventId ?? `evt_sim_${crypto.randomUUID().slice(0, 12)}`;
    const rawBody = JSON.stringify({
      event_id: eventId,
      event_type: eventType,
      data: { invoice_id: invoiceId },
    });

    const signature = await signHmacSha256(rawBody, WEBHOOK_SECRET);

    const response = await fetch(`${API_URL}/webhooks/payments`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Signature': signature,
      },
      body: rawBody,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message ?? 'Falha ao enviar webhook.');
    }

    return {
      status: response.status,
      eventId,
      message: data.message as string,
      duplicate: response.status === 200,
    };
  },
};
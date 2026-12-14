import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  RefreshCw,
  Repeat,
  Users,
  XCircle,
} from 'lucide-react';
import { billingApi, formatCurrency } from '../services/api';
import type { DashboardMetrics, Invoice } from '../types/billing';
import { StatusBadge } from './StatusBadge';

interface OverviewTabProps {
  metrics: DashboardMetrics | null;
  invoices: Invoice[];
  onRefresh: () => Promise<void>;
}

export function OverviewTab({ metrics, invoices, onRefresh }: OverviewTabProps) {
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [lastWebhook, setLastWebhook] = useState<{
    eventId: string;
    eventType: 'invoice.paid' | 'invoice.payment_failed';
    invoiceId: string;
    feedback: string;
    duplicate: boolean;
  } | null>(null);

  async function triggerWebhook(
    eventType: 'invoice.paid' | 'invoice.payment_failed',
    invoiceId: string,
    reuseEventId?: string
  ) {
    setSimulatingId(invoiceId);
    try {
      const res = await billingApi.simulateWebhook(eventType, invoiceId, reuseEventId);
      setLastWebhook({
        eventId: res.eventId,
        eventType,
        invoiceId,
        feedback: `HTTP ${res.status} — ${res.message}`,
        duplicate: res.duplicate,
      });
      // Pequeno delay para o worker Redis concluir a baixa antes de recarregar
      setTimeout(() => {
        void onRefresh();
      }, 600);
    } catch (err) {
      setLastWebhook({
        eventId: reuseEventId ?? 'erro',
        eventType,
        invoiceId,
        feedback: err instanceof Error ? err.message : 'Erro ao simular webhook.',
        duplicate: false,
      });
    } finally {
      setSimulatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>MRR (Receita Mensal)</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100">
            {formatCurrency(metrics?.mrr_cents ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Normalizado de planos mensais e anuais</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Assinaturas Ativas</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100">
            {metrics?.subscriptions.active ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics?.subscriptions.past_due ?? 0} inadimplentes · {metrics?.subscriptions.canceled ?? 0} canceladas
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Faturas Pagas</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100">
            {formatCurrency(metrics?.invoices.paid_cents ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics?.invoices.paid_count ?? 0} faturas liquidadas
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Faturas Pendentes</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100">
            {formatCurrency(metrics?.invoices.pending_cents ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics?.invoices.pending_count ?? 0} aguardando webhook · {metrics?.invoices.failed_count ?? 0} falhas
          </p>
        </div>
      </div>

      {/* Feedback do Simulador HMAC */}
      {lastWebhook && (
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            lastWebhook.duplicate
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-200'
          }`}
        >
          <div className="space-y-1 text-xs">
            <p className="font-semibold">
              Webhook HMAC-SHA256 Enviado ({lastWebhook.eventType})
            </p>
            <p className="font-mono text-slate-300">
              event_id: {lastWebhook.eventId} | Resposta: {lastWebhook.feedback}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              void triggerWebhook(lastWebhook.eventType, lastWebhook.invoiceId, lastWebhook.eventId)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer shrink-0"
          >
            <Repeat className="w-3.5 h-3.5" />
            Reenviar mesmo event_id (Testar Deduplicação)
          </button>
        </div>
      )}

      {/* Tabela de Faturas + Simulador */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Faturas & Simulador de Webhooks (HMAC-SHA256)
            </h2>
            <p className="text-xs text-slate-400">
              Dispare eventos assinados para testar a baixa assíncrona via Redis Worker
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-medium">Fatura ID</th>
                <th className="py-3 px-4 font-medium">Cliente / Plano</th>
                <th className="py-3 px-4 font-medium">Valor</th>
                <th className="py-3 px-4 font-medium">Vencimento</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Simular Webhook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Nenhuma fatura gerada ainda. Crie uma assinatura na aba Assinaturas.
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {invoice.id.slice(0, 8)}...
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-200">
                        {invoice.subscription?.customer?.name ?? 'Cliente'}
                      </div>
                      <div className="text-slate-500">
                        {invoice.subscription?.plan?.name ?? 'Plano'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-200">
                      {formatCurrency(invoice.amount_cents)}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{invoice.due_date}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        disabled={simulatingId === invoice.id || invoice.status === 'paid'}
                        onClick={() => void triggerWebhook('invoice.paid', invoice.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Pagar
                      </button>
                      <button
                        type="button"
                        disabled={simulatingId === invoice.id || invoice.status === 'paid'}
                        onClick={() => void triggerWebhook('invoice.payment_failed', invoice.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 text-rose-300 border border-rose-500/30 transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Falhar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
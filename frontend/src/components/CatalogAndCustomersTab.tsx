import { useState, type FormEvent } from 'react';
import { Plus, Repeat } from 'lucide-react';
import { billingApi, formatCurrency } from '../services/api';
import type { Customer, Plan } from '../types/billing';

interface CatalogAndCustomersTabProps {
  plans: Plan[];
  customers: Customer[];
  onRefresh: () => Promise<void>;
}

export function CatalogAndCustomersTab({
  plans,
  customers,
  onRefresh,
}: CatalogAndCustomersTabProps) {
  // Estado do formulário de Planos
  const [planName, setPlanName] = useState('');
  const [planAmount, setPlanAmount] = useState('49.90');
  const [planInterval, setPlanInterval] = useState<'monthly' | 'yearly'>('monthly');
  const [lastPlanReq, setLastPlanReq] = useState<{
    key: string;
    payload: { name: string; amount_cents: number; interval: 'monthly' | 'yearly' };
    replayed: boolean;
  } | null>(null);

  // Estado do formulário de Clientes
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custDoc, setCustDoc] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleCreatePlan(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const amountCents = Math.round(parseFloat(planAmount.replace(',', '.')) * 100);
    const payload = { name: planName, amount_cents: amountCents, interval: planInterval };

    try {
      const res = await billingApi.createPlan(payload);
      setLastPlanReq({
        key: res.idempotencyKey ?? '',
        payload,
        replayed: Boolean(res.replayed),
      });
      setPlanName('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar plano.');
    }
  }

  async function handleReplayPlan() {
    if (!lastPlanReq) return;
    try {
      const res = await billingApi.createPlan(lastPlanReq.payload, lastPlanReq.key);
      setLastPlanReq({ ...lastPlanReq, replayed: Boolean(res.replayed) });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao reenviar plano.');
    }
  }

  async function handleCreateCustomer(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await billingApi.createCustomer({
        name: custName,
        email: custEmail,
        document: custDoc.replace(/\D/g, ''),
      });
      setCustName('');
      setCustEmail('');
      setCustDoc('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar cliente.');
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      {lastPlanReq && (
        <div className="p-4 rounded-xl bg-slate-900 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-semibold text-indigo-300">
              {lastPlanReq.replayed
                ? 'X-Idempotent-Replay: true (Resposta devolvida do cache Redis sem duplicar!)'
                : 'Plano criado com chave de idempotência:'}
            </p>
            <p className="font-mono text-slate-400 mt-0.5">Idempotency-Key: {lastPlanReq.key}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleReplayPlan()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 transition cursor-pointer shrink-0"
          >
            <Repeat className="w-3.5 h-3.5" />
            Reenviar POST com mesma Key
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Seção Planos */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-100">Planos de Assinatura</h2>

          <form onSubmit={handleCreatePlan} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Nome (ex: Plano Pro)"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
            />
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="Valor R$"
              value={planAmount}
              onChange={(e) => setPlanAmount(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
            />
            <div className="flex gap-2">
              <select
                value={planInterval}
                onChange={(e) => setPlanInterval(e.target.value as 'monthly' | 'yearly')}
                className="flex-1 px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
              >
                <option value="monthly">Mensal</option>
                <option value="yearly">Anual</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-800 border-t border-slate-800">
            {plans.map((plan) => (
              <div key={plan.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-slate-200">{plan.name}</p>
                  <p className="font-mono text-slate-500 text-[11px]">{plan.id}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-emerald-400">
                    {formatCurrency(plan.amount_cents)}
                  </p>
                  <p className="text-slate-400">
                    {plan.interval === 'monthly' ? 'Mensal' : 'Anual'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Seção Clientes */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-100">Clientes</h2>

          <form onSubmit={handleCreateCustomer} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Nome / Empresa"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
            />
            <input
              type="email"
              required
              placeholder="E-mail"
              value={custEmail}
              onChange={(e) => setCustEmail(e.target.value)}
              className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="CPF/CNPJ"
                value={custDoc}
                onChange={(e) => setCustDoc(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-800 border-t border-slate-800">
            {customers.map((customer) => (
              <div key={customer.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-slate-200">{customer.name}</p>
                  <p className="text-slate-400">{customer.email}</p>
                </div>
                <span className="font-mono text-slate-500">{customer.document}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
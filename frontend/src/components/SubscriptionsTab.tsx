import { useState, type FormEvent } from 'react';
import { Ban, Plus } from 'lucide-react';
import { billingApi, formatCurrency } from '../services/api';
import type { Customer, Plan, Subscription } from '../types/billing';
import { StatusBadge } from './StatusBadge';

interface SubscriptionsTabProps {
    subscriptions: Subscription[];
    customers: Customer[];
    plans: Plan[];
    onRefresh: () => Promise<void>;
}

export function SubscriptionsTab({
    subscriptions,
    customers,
    plans,
    onRefresh,
}: SubscriptionsTabProps) {
    const [customerId, setCustomerId] = useState('');
    const [planId, setPlanId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cancelingId, setCancelingId] = useState<string | null>(null);

    async function handleCreate(e: FormEvent) {
        e.preventDefault();
        if (!customerId || !planId) return;
        setLoading(true);
        setError(null);

        try {
            await billingApi.createSubscription({ customer_id: customerId, plan_id: planId });
            await onRefresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao criar assinatura.');
        } finally {
            setLoading(false);
        }
    }

    async function handleCancel(id: string) {
        setCancelingId(id);
        setError(null);
        try {
            await billingApi.cancelSubscription(id);
            await onRefresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao cancelar assinatura.');
        } finally {
            setCancelingId(null);
        }
    }

    return (
        <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold text-slate-100 mb-3">Nova Assinatura Recorrente</h2>
                <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                        required
                        value={customerId}
                        onChange={(e) => setCustomerId(e.target.value)}
                        className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
                    >
                        <option value="">Selecione o Cliente...</option>
                        {customers.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name} ({c.email})
                            </option>
                        ))}
                    </select>

                    <select
                        required
                        value={planId}
                        onChange={(e) => setPlanId(e.target.value)}
                        className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs"
                    >
                        <option value="">Selecione o Plano...</option>
                        {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name} — {formatCurrency(p.amount_cents)} ({p.interval})
                            </option>
                        ))}
                    </select>

                    <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        {loading ? 'Criando...' : 'Assinar e Gerar 1ª Fatura'}
                    </button>
                </form>

                {error && (
                    <p className="mt-3 text-xs text-rose-400">{error}</p>
                )}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                        <tr>
                            <th className="py-3 px-4 font-medium">Cliente</th>
                            <th className="py-3 px-4 font-medium">Plano</th>
                            <th className="py-3 px-4 font-medium">Próxima Cobrança</th>
                            <th className="py-3 px-4 font-medium">Status</th>
                            <th className="py-3 px-4 font-medium text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {subscriptions.map((sub) => (
                            <tr key={sub.id} className="hover:bg-slate-800/40">
                                <td className="py-3 px-4 font-medium text-slate-200">
                                    {sub.customer?.name ?? sub.id}
                                </td>
                                <td className="py-3 px-4 text-slate-300">
                                    {sub.plan?.name} ({formatCurrency(sub.plan?.amount_cents ?? 0)})
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-400">
                                    {new Date(sub.next_billing_at).toLocaleString('pt-BR')}
                                </td>
                                <td className="py-3 px-4">
                                    <StatusBadge status={sub.status} />
                                </td>
                                <td className="py-3 px-4 text-right">
                                    {sub.status !== 'canceled' && (
                                        <button
                                            type="button"
                                            disabled={cancelingId === sub.id}
                                            onClick={() => void handleCancel(sub.id)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-500/20 disabled:opacity-50 text-slate-300 hover:text-rose-300 border border-slate-700 transition cursor-pointer"
                                        >
                                            <Ban className="w-3.5 h-3.5" />
                                            {cancelingId === sub.id ? 'Cancelando...' : 'Cancelar'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
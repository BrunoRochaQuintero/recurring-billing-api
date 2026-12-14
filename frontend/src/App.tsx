import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CreditCard,
  Layers,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { CatalogAndCustomersTab } from './components/CatalogAndCustomersTab';
import { LoginScreen } from './components/LoginScreen';
import { OverviewTab } from './components/OverviewTab';
import { SubscriptionsTab } from './components/SubscriptionsTab';
import { WebhookLogsTab } from './components/WebhookLogsTab';
import { billingApi, getStoredToken, setStoredToken } from './services/api';
import type {
  Customer,
  DashboardMetrics,
  Invoice,
  Plan,
  Subscription,
  WebhookEvent,
} from './types/billing';

type Tab = 'overview' | 'subscriptions' | 'catalog' | 'webhooks';

export function App() {
  const [authenticated, setAuthenticated] = useState<boolean>(() => Boolean(getStoredToken()));
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [refreshKey, setRefreshKey] = useState(0);

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<WebhookEvent[]>([]);

  const triggerRefresh = useCallback(async () => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setAuthenticated(false);
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (!authenticated) return;

    let isMounted = true;

    async function fetchData() {
      const [m, p, c, s, i, w] = await Promise.all([
        billingApi.getDashboard(),
        billingApi.getPlans(),
        billingApi.getCustomers(),
        billingApi.getSubscriptions(),
        billingApi.getInvoices(),
        billingApi.getWebhookEvents(),
      ]);

      if (!isMounted) return;

      setMetrics(m);
      setPlans(p);
      setCustomers(c);
      setSubscriptions(s);
      setInvoices(i);
      setWebhookEvents(w);
    }

    void fetchData();

    return () => {
      isMounted = false;
    };
  }, [authenticated, refreshKey]);

  function handleLogout() {
    setStoredToken(null);
    setAuthenticated(false);
  }

  if (!authenticated) {
    return <LoginScreen onSuccess={() => setAuthenticated(true)} />;
  }

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Visão Geral & Faturas', icon: LayoutDashboard },
    { id: 'subscriptions', label: 'Assinaturas', icon: CreditCard },
    { id: 'catalog', label: 'Planos & Clientes', icon: Layers },
    { id: 'webhooks', label: 'Logs de Webhooks', icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
            <span className="font-semibold tracking-tight text-sm">
              Recurring Billing <span className="text-slate-500 font-normal">/ Console</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="http://localhost:8000/docs/api"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-slate-400 hover:text-indigo-400 transition"
            >
              OpenAPI Docs ↗
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <nav className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {activeTab === 'overview' && (
          <OverviewTab metrics={metrics} invoices={invoices} onRefresh={triggerRefresh} />
        )}
        {activeTab === 'subscriptions' && (
          <SubscriptionsTab
            subscriptions={subscriptions}
            customers={customers}
            plans={plans}
            onRefresh={triggerRefresh}
          />
        )}
        {activeTab === 'catalog' && (
          <CatalogAndCustomersTab plans={plans} customers={customers} onRefresh={triggerRefresh} />
        )}
        {activeTab === 'webhooks' && <WebhookLogsTab events={webhookEvents} />}
      </main>
    </div>
  );
}

export default App;
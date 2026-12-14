import type { WebhookEvent } from '../types/billing';
import { StatusBadge } from './StatusBadge';

interface WebhookLogsTabProps {
  events: WebhookEvent[];
}

export function WebhookLogsTab({ events }: WebhookLogsTabProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-800">
        <h2 className="text-sm font-semibold text-slate-100">
          Auditoria de Eventos Webhook (`webhook_events` jsonb)
        </h2>
        <p className="text-xs text-slate-400">
          Histórico imutável de eventos recebidos, validados via HMAC e processados em fila
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4 font-medium">Event ID</th>
              <th className="py-3 px-4 font-medium">Tipo</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Processado em</th>
              <th className="py-3 px-4 font-medium">Payload (JSONB)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {events.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  Nenhum evento de webhook registrado ainda.
                </td>
              </tr>
            ) : (
              events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-indigo-300">{event.event_id}</td>
                  <td className="py-3 px-4 font-mono text-slate-200">{event.event_type}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={event.status} />
                  </td>
                  <td className="py-3 px-4 text-slate-400">
                    {event.processed_at
                      ? new Date(event.processed_at).toLocaleString('pt-BR')
                      : 'Na fila...'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400 max-w-md truncate">
                    {JSON.stringify(event.payload)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
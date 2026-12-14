interface StatusBadgeProps {
  status: string;
}

const STATUS_STYLES: Record<string, { label: string; classes: string }> = {
  active: { label: 'Ativa', classes: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  paid: { label: 'Paga', classes: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  processed: { label: 'Processado', classes: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  pending: { label: 'Pendente', classes: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  received: { label: 'Recebido', classes: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  past_due: { label: 'Inadimplente', classes: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  failed: { label: 'Falhou', classes: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  canceled: { label: 'Cancelada', classes: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? {
    label: status,
    classes: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style.classes}`}>
      {style.label}
    </span>
  );
}
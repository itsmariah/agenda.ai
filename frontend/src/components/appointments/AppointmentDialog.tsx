import { useEffect } from 'react';
import { CalendarDays, Clock, MessageSquareText, Phone, Scissors, UserRound, X } from 'lucide-react';
import { Badge, Button, STATUS_LABELS, STATUS_TONES } from '../ui';
import { formatBRL, formatTime } from '../../lib/format';
import type { AdminAppointment } from './types';

/** Próximos passos possíveis a partir de cada status. */
const TRANSITIONS: Record<string, { status: string; label: string; variant: 'primary' | 'secondary' | 'danger' }[]> = {
  PENDING: [
    { status: 'CONFIRMED', label: 'Confirmar', variant: 'primary' },
    { status: 'CANCELLED', label: 'Cancelar', variant: 'danger' },
  ],
  CONFIRMED: [
    { status: 'COMPLETED', label: 'Concluir', variant: 'primary' },
    { status: 'NO_SHOW', label: 'Não compareceu', variant: 'secondary' },
    { status: 'CANCELLED', label: 'Cancelar', variant: 'danger' },
  ],
  COMPLETED: [{ status: 'CONFIRMED', label: 'Desfazer conclusão', variant: 'secondary' }],
  NO_SHOW: [{ status: 'CONFIRMED', label: 'Desfazer falta', variant: 'secondary' }],
  CANCELLED: [{ status: 'PENDING', label: 'Reabrir', variant: 'secondary' }],
};

const dateFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

interface Props {
  appointment: AdminAppointment | null;
  busy: boolean;
  onClose: () => void;
  onUpdateStatus: (id: string, status: string) => void;
}

function Row({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 text-sm text-gray-700 dark:text-slate-300">
      <Icon size={16} className="shrink-0 mt-0.5 text-gray-400 dark:text-slate-500" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export default function AppointmentDialog({ appointment: a, busy, onClose, onUpdateStatus }: Props) {
  useEffect(() => {
    if (!a) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [a, onClose]);

  if (!a) return null;
  const start = new Date(a.startTime);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/60 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="appt-title"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div className="min-w-0">
            <Badge tone={STATUS_TONES[a.status] ?? 'gray'}>{STATUS_LABELS[a.status] ?? a.status}</Badge>
            <h2 id="appt-title" className="mt-2 text-lg font-semibold text-gray-900 dark:text-slate-100 truncate">
              {a.client.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 px-6">
          <Row icon={CalendarDays}>
            <span className="capitalize">{dateFmt.format(start)}</span>
          </Row>
          <Row icon={Clock}>
            <span className="tabular-nums">
              {formatTime(a.startTime)} – {formatTime(a.endTime)}
            </span>
          </Row>
          <Row icon={Scissors}>
            {a.service.name} · <span className="font-medium">{formatBRL(a.service.price)}</span>
          </Row>
          <Row icon={UserRound}>{a.employee.name}</Row>
          {a.client.phone && (
            <Row icon={Phone}>
              <a href={`tel:${a.client.phone}`} className="text-accent-600 dark:text-accent-400 hover:underline">
                {a.client.phone}
              </a>
            </Row>
          )}
          {a.notes && (
            <Row icon={MessageSquareText}>
              <span className="italic">"{a.notes}"</span>
            </Row>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-100 dark:border-white/10 p-4">
          {(TRANSITIONS[a.status] ?? []).map((t) => (
            <Button key={t.status} size="sm" variant={t.variant} disabled={busy} onClick={() => onUpdateStatus(a.id, t.status)}>
              {t.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

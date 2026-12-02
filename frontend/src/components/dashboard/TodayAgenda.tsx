import { Link } from 'react-router-dom';
import { Check, CheckCheck, CalendarDays, UserX, X, type LucideIcon } from 'lucide-react';
import { Badge, EmptyState, STATUS_LABELS, STATUS_TONES } from '../ui';
import { formatTime } from '../../lib/format';

export interface AgendaItem {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  client: { name: string; phone?: string };
  employee: { name: string };
  service: { name: string };
}

interface Action {
  status: string;
  label: string;
  icon: LucideIcon;
  tone: string;
}

const ACTIONS: Record<string, Action[]> = {
  PENDING: [
    { status: 'CONFIRMED', label: 'Confirmar', icon: Check, tone: 'hover:text-accent-600 dark:hover:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-400/10' },
    { status: 'CANCELLED', label: 'Cancelar', icon: X, tone: 'hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-400/10' },
  ],
  CONFIRMED: [
    { status: 'COMPLETED', label: 'Marcar como concluído', icon: CheckCheck, tone: 'hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-400/10' },
    { status: 'NO_SHOW', label: 'Cliente não compareceu', icon: UserX, tone: 'hover:text-gray-900 dark:hover:text-slate-100 hover:bg-gray-100 dark:hover:bg-white/10' },
  ],
};

interface TodayAgendaProps {
  items: AgendaItem[];
  busyId: string | null;
  onUpdateStatus: (id: string, status: string) => void;
}

export default function TodayAgenda({ items, busyId, onUpdateStatus }: TodayAgendaProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="Nenhum atendimento hoje"
        description="Os agendamentos do dia aparecem aqui."
        className="py-8"
      />
    );
  }

  const now = Date.now();

  return (
    <ul className="-mx-2 divide-y divide-gray-100 dark:divide-white/5">
      {items.map((a) => {
        const past = new Date(a.endTime).getTime() < now;
        const actions = ACTIONS[a.status] ?? [];
        return (
          <li key={a.id} className={`flex items-center gap-3 px-2 py-3 ${past && actions.length === 0 ? 'opacity-60' : ''}`}>
            <div className="w-12 shrink-0 text-sm font-semibold tabular-nums text-gray-900 dark:text-slate-100">
              {formatTime(a.startTime)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{a.client.name}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                {a.service.name} · {a.employee.name}
              </p>
            </div>
            {actions.length > 0 ? (
              <div className="flex items-center gap-1">
                {actions.map(({ status, label, icon: Icon, tone }) => (
                  <button
                    key={status}
                    type="button"
                    title={label}
                    aria-label={`${label}: ${a.client.name} às ${formatTime(a.startTime)}`}
                    disabled={busyId === a.id}
                    onClick={() => onUpdateStatus(a.id, status)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 dark:text-slate-500 transition-colors disabled:opacity-40 ${tone}`}
                  >
                    <Icon size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <Badge tone={STATUS_TONES[a.status] ?? 'gray'}>{STATUS_LABELS[a.status] ?? a.status}</Badge>
            )}
          </li>
        );
      })}
      <li className="px-2 pt-3">
        <Link to="/admin/appointments" className="text-sm font-medium text-accent-600 dark:text-accent-400 hover:underline">
          Ver todos os agendamentos →
        </Link>
      </li>
    </ul>
  );
}

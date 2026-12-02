import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../lib/api';
import { formatBRL, formatTime, localDateKey } from '../../lib/format';
import { Badge, Button, Card, EmptyState, PageHeader, STATUS_LABELS, STATUS_TONES } from '../../components/ui';
import WeekCalendar from '../../components/appointments/WeekCalendar';
import AppointmentDialog from '../../components/appointments/AppointmentDialog';
import { STATUS_BLOCK_CLASSES, type AdminAppointment } from '../../components/appointments/types';

type View = 'day' | 'week';

interface Employee {
  id: string;
  name: string;
  schedules: { startTime: string; endTime: string }[];
}

const DEFAULT_START = 8;
const DEFAULT_END = 18;
const dayTitleFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const shortFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });

function startOfWeek(d: Date) {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); // semana começa na segunda
  return r;
}

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function parseKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export default function Appointments() {
  const [estId, setEstId] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [view, setView] = useState<View>('week');
  const [anchor, setAnchor] = useState(() => localDateKey());
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [result, setResult] = useState<{ key: string; items: AdminAppointment[] }>({ key: '', items: [] });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/establishments/my').then(({ data }) => {
      setEstId(data.id);
      api.get(`/establishments/${data.id}/employees`).then(({ data: emps }) => setEmployees(emps));
    });
  }, []);

  const anchorDate = parseKey(anchor);
  const weekStart = startOfWeek(anchorDate);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(parseKey(anchor)), i)), [anchor]);
  const range =
    view === 'day'
      ? { from: anchor, to: anchor }
      : { from: localDateKey(weekStart), to: localDateKey(addDays(weekStart, 6)) };
  const requestKey = estId ? `${range.from}|${range.to}` : '';
  const loading = requestKey !== '' && result.key !== requestKey;

  useEffect(() => {
    if (!estId) return;
    const [from, to] = requestKey.split('|');
    let cancelled = false;
    api.get(`/appointments/establishment/${estId}`, { params: { from, to } }).then(({ data }) => {
      if (!cancelled) setResult({ key: requestKey, items: data });
    });
    return () => {
      cancelled = true;
    };
  }, [estId, requestKey]);

  const appointments = useMemo(
    () => result.items.filter((a) => employeeFilter === 'all' || a.employee.id === employeeFilter),
    [result.items, employeeFilter],
  );
  const selected = result.items.find((a) => a.id === selectedId) ?? null;

  // Faixa de horas da grade: expediente dos profissionais, ampliada se houver agendamento fora dele.
  const [startHour, endHour] = useMemo(() => {
    const scheds = employees
      .filter((e) => employeeFilter === 'all' || e.id === employeeFilter)
      .flatMap((e) => e.schedules);
    let start = scheds.length ? Math.min(...scheds.map((s) => Number(s.startTime.slice(0, 2)))) : DEFAULT_START;
    let end = scheds.length ? Math.max(...scheds.map((s) => Math.ceil(Number(s.endTime.slice(0, 2)) + Number(s.endTime.slice(3)) / 60))) : DEFAULT_END;
    for (const a of appointments) {
      const s = new Date(a.startTime);
      const e = new Date(a.endTime);
      start = Math.min(start, s.getHours());
      end = Math.max(end, e.getHours() + (e.getMinutes() > 0 ? 1 : 0));
    }
    return [start, Math.min(Math.max(end, start + 1), 24)];
  }, [employees, employeeFilter, appointments]);

  const closeDialog = useCallback(() => setSelectedId(null), []);

  async function updateStatus(id: string, status: string) {
    setBusy(true);
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      setResult((r) => ({ ...r, items: r.items.map((a) => (a.id === id ? { ...a, status } : a)) }));
    } finally {
      setBusy(false);
    }
  }

  function shift(direction: -1 | 1) {
    setAnchor(localDateKey(addDays(anchorDate, direction * (view === 'day' ? 1 : 7))));
  }

  const title =
    view === 'day'
      ? dayTitleFmt.format(anchorDate)
      : `${shortFmt.format(weekStart)} – ${shortFmt.format(addDays(weekStart, 6))} de ${addDays(weekStart, 6).getFullYear()}`;
  const activeCount = appointments.filter((a) => a.status !== 'CANCELLED').length;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <PageHeader
        title="Agendamentos"
        subtitle={loading ? 'Carregando...' : `${activeCount} ${activeCount === 1 ? 'agendamento' : 'agendamentos'} ${view === 'day' ? 'neste dia' : 'nesta semana'}`}
        action={
          <div className="inline-flex rounded-lg border border-gray-200 dark:border-white/10 p-0.5 bg-white dark:bg-slate-900" role="tablist">
            {(['day', 'week'] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  view === v
                    ? 'bg-accent-600 dark:bg-accent-500 text-white'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {v === 'day' ? 'Dia' : 'Semana'}
              </button>
            ))}
          </div>
        }
      />

      {/* Barra de navegação e filtros */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label={view === 'day' ? 'Dia anterior' : 'Semana anterior'}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-white/10 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-white/5"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label={view === 'day' ? 'Próximo dia' : 'Próxima semana'}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-white/10 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-white/5"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <Button variant="secondary" size="md" onClick={() => setAnchor(localDateKey())}>
          Hoje
        </Button>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100 first-letter:uppercase">{title}</h2>

        <div className="ml-auto flex items-center gap-2">
          <input
            type="date"
            value={anchor}
            onChange={(e) => e.target.value && setAnchor(e.target.value)}
            aria-label="Ir para a data"
            className="px-3 py-2 border border-gray-300 dark:border-white/15 bg-white dark:bg-white/5 text-gray-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            aria-label="Filtrar por profissional"
            className="px-3 py-2 border border-gray-300 dark:border-white/15 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
          >
            <option value="all">Todos os profissionais</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {view === 'week' ? (
        <>
          <WeekCalendar
            days={days}
            appointments={appointments}
            startHour={startHour}
            endHour={endHour}
            showEmployee={employeeFilter === 'all'}
            onSelect={(a) => setSelectedId(a.id)}
          />
          {/* Legenda de status */}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-600 dark:text-slate-400">
            {['PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'].map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded-sm border-l-[3px] ${STATUS_BLOCK_CLASSES[s].replace('line-through', '')}`} />
                {STATUS_LABELS[s]}
              </span>
            ))}
          </div>
        </>
      ) : !loading && appointments.length === 0 ? (
        <Card>
          <EmptyState icon={CalendarDays} title="Nenhum agendamento neste dia" />
        </Card>
      ) : (
        <div className="space-y-2">
          {appointments.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedId(a.id)}
              className="w-full text-left flex items-center gap-4 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 p-4 hover:border-accent-300 dark:hover:border-accent-400/40 transition-colors"
            >
              <div className="w-16 shrink-0 text-center tabular-nums">
                <p className="font-semibold text-gray-900 dark:text-slate-100">{formatTime(a.startTime)}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400">{formatTime(a.endTime)}</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-gray-900 dark:text-slate-100 truncate ${a.status === 'CANCELLED' ? 'line-through opacity-60' : ''}`}>
                  {a.client.name}
                </p>
                <p className="text-sm text-gray-500 dark:text-slate-400 truncate">
                  {a.service.name} · {a.employee.name}
                </p>
              </div>
              <p className="hidden sm:block text-sm font-semibold tabular-nums text-gray-700 dark:text-slate-300 shrink-0">
                {formatBRL(a.service.price)}
              </p>
              <Badge tone={STATUS_TONES[a.status] ?? 'gray'}>{STATUS_LABELS[a.status] ?? a.status}</Badge>
            </button>
          ))}
        </div>
      )}

      <AppointmentDialog appointment={selected} busy={busy} onClose={closeDialog} onUpdateStatus={updateStatus} />
    </div>
  );
}

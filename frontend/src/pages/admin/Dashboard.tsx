import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Receipt,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import api from '../../lib/api';
import { formatBRL, greeting, localDateKey } from '../../lib/format';
import { Button, Card, PageHeader } from '../../components/ui';
import DailyChart, { type DailyPoint } from '../../components/dashboard/DailyChart';
import TodayAgenda, { type AgendaItem } from '../../components/dashboard/TodayAgenda';
import SetupChecklist, { type SetupStep } from '../../components/dashboard/SetupChecklist';

interface Stats {
  total: number;
  thisMonth: number;
  lastMonth: number;
  cancelledThisMonth: number;
  noShowThisMonth: number;
  completedThisMonth: number;
  completedLastMonth: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  daily: DailyPoint[];
  byService: { serviceId: string; serviceName: string; count: number }[];
  byEmployee: { employeeId: string; employeeName: string; count: number }[];
}

interface Establishment {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
}

/** Variação percentual; null quando não há base de comparação. */
function delta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function Delta({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null) return <span className="text-gray-400 dark:text-slate-500">sem base no mês passado</span>;
  if (value === 0) return <span className="text-gray-500 dark:text-slate-400">igual ao mês passado</span>;
  const up = value > 0;
  const good = invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-0.5">
      <span className={`inline-flex items-center gap-0.5 font-medium ${good ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
        <Icon size={14} />
        {Math.abs(value)}%
      </span>
      <span className="text-gray-500 dark:text-slate-400">&nbsp;vs. mês passado</span>
    </span>
  );
}

function StatCard({ label, value, icon: Icon, footer }: { label: string; value: ReactNode; icon: LucideIcon; footer?: ReactNode }) {
  return (
    <Card padding="sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
        <span className="w-8 h-8 rounded-lg bg-accent-50 dark:bg-accent-400/10 text-accent-600 dark:text-accent-400 flex items-center justify-center">
          <Icon size={16} />
        </span>
      </div>
      <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-slate-100 mt-2">{value}</p>
      {footer && <p className="text-xs mt-1.5">{footer}</p>}
    </Card>
  );
}

function RankList({ items, empty }: { items: { id: string; name: string; count: number }[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-gray-400 dark:text-slate-500">{empty}</p>;
  const max = Math.max(...items.map((i) => i.count));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id}>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-700 dark:text-slate-300 truncate">{item.name}</span>
            <span className="ml-3 shrink-0 font-medium tabular-nums text-gray-900 dark:text-slate-100">{item.count}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-gray-100 dark:bg-white/5 overflow-hidden">
            <div className="h-full rounded-full bg-accent-600 dark:bg-accent-500" style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const [est, setEst] = useState<Establishment | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [today, setToday] = useState<AgendaItem[]>([]);
  const [setup, setSetup] = useState<SetupStep[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadStats = useCallback((estId: string) => {
    api.get(`/appointments/establishment/${estId}/stats`).then(({ data }) => setStats(data));
  }, []);

  useEffect(() => {
    api.get('/establishments/my').then(async ({ data }) => {
      setEst(data);
      loadStats(data.id);
      const [agenda, services, employees] = await Promise.all([
        api.get(`/appointments/establishment/${data.id}`, { params: { date: localDateKey() } }),
        api.get(`/establishments/${data.id}/services`),
        api.get(`/establishments/${data.id}/employees`),
      ]);
      setToday(agenda.data.filter((a: AgendaItem) => a.status !== 'CANCELLED'));
      const emps: { schedules: unknown[] }[] = employees.data;
      setSetup([
        { done: services.data.length > 0, title: 'Cadastre um serviço', description: 'Nome, duração e preço do que você oferece.', to: '/admin/services' },
        { done: emps.length > 0, title: 'Adicione um funcionário', description: 'Quem realiza os atendimentos.', to: '/admin/employees' },
        { done: emps.some((e) => e.schedules.length > 0), title: 'Defina os horários de trabalho', description: 'Sem horários, nenhum horário aparece para os clientes.', to: '/admin/employees' },
        { done: Boolean(data.address && data.phone), title: 'Complete os dados do negócio', description: 'Endereço e telefone aparecem para os clientes.', to: '/admin/settings' },
      ]);
    });
  }, [loadStats]);

  async function updateStatus(id: string, status: string) {
    setBusyId(id);
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      setToday((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)).filter((a) => a.status !== 'CANCELLED'));
      if (est) loadStats(est.id);
    } finally {
      setBusyId(null);
    }
  }

  const setupIncomplete = setup?.some((s) => !s.done);
  const todayLabel = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const avgTicket = stats && stats.completedThisMonth > 0 ? stats.revenueThisMonth / stats.completedThisMonth : null;
  const avgTicketLast = stats && stats.completedLastMonth > 0 ? stats.revenueLastMonth / stats.completedLastMonth : null;
  const lossRate = stats && stats.thisMonth > 0 ? Math.round(((stats.cancelledThisMonth + stats.noShowThisMonth) / stats.thisMonth) * 100) : 0;
  const pendingToday = today.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <PageHeader
        title={`${greeting()}, ${user?.name?.split(' ')[0]}`}
        subtitle={todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1)}
        action={
          <Link to="/admin/appointments">
            <Button className="flex items-center gap-2">
              <CalendarDays size={16} />
              Ver agenda
            </Button>
          </Link>
        }
      />

      {setupIncomplete && setup && (
        <div className="mb-6">
          <SetupChecklist steps={setup} />
        </div>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Faturamento do mês"
              icon={CircleDollarSign}
              value={formatBRL(stats.revenueThisMonth)}
              footer={<Delta value={delta(stats.revenueThisMonth, stats.revenueLastMonth)} />}
            />
            <StatCard
              label="Agendamentos do mês"
              icon={CalendarDays}
              value={stats.thisMonth}
              footer={<Delta value={delta(stats.thisMonth, stats.lastMonth)} />}
            />
            <StatCard
              label="Ticket médio"
              icon={Receipt}
              value={avgTicket !== null ? formatBRL(avgTicket) : '—'}
              footer={
                avgTicket !== null && avgTicketLast !== null ? (
                  <Delta value={delta(avgTicket, avgTicketLast)} />
                ) : (
                  <span className="text-gray-400 dark:text-slate-500">por atendimento concluído</span>
                )
              }
            />
            <StatCard
              label="Cancelamentos e faltas"
              icon={UserX}
              value={`${lossRate}%`}
              footer={
                <span className="text-gray-500 dark:text-slate-400 tabular-nums">
                  {stats.cancelledThisMonth} {stats.cancelledThisMonth === 1 ? 'cancelado' : 'cancelados'} · {stats.noShowThisMonth}{' '}
                  {stats.noShowThisMonth === 1 ? 'falta' : 'faltas'} no mês
                </span>
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-6 mt-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <div className="flex items-baseline justify-between mb-6">
                <h2 className="font-semibold text-gray-900 dark:text-slate-100">Agendamentos nos últimos 30 dias</h2>
                <span className="text-sm tabular-nums text-gray-500 dark:text-slate-400">
                  {stats.daily.reduce((s, d) => s + d.total, 0)} no período
                </span>
              </div>
              <DailyChart data={stats.daily} />
            </Card>

            <Card>
              <div className="flex items-baseline justify-between mb-2">
                <h2 className="font-semibold text-gray-900 dark:text-slate-100">Agenda de hoje</h2>
                {pendingToday > 0 && (
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                    {pendingToday} {pendingToday === 1 ? 'pendente' : 'pendentes'}
                  </span>
                )}
              </div>
              <TodayAgenda items={today} busyId={busyId} onUpdateStatus={updateStatus} />
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 mt-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-semibold text-gray-900 dark:text-slate-100 mb-4">Serviços mais realizados</h2>
              <RankList
                items={stats.byService.map((s) => ({ id: s.serviceId, name: s.serviceName, count: s.count }))}
                empty="Aparece aqui quando houver atendimentos concluídos."
              />
            </Card>
            <Card>
              <h2 className="font-semibold text-gray-900 dark:text-slate-100 mb-4">Funcionários mais ativos</h2>
              <RankList
                items={stats.byEmployee.map((e) => ({ id: e.employeeId, name: e.employeeName, count: e.count }))}
                empty="Aparece aqui quando houver atendimentos concluídos."
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

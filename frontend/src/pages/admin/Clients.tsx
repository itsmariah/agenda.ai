import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, Mail, Phone, Repeat, Search, UserPlus, Users, X } from 'lucide-react';
import api from '../../lib/api';
import { formatBRL, formatTime } from '../../lib/format';
import { Badge, Card, EmptyState, PageHeader, STATUS_LABELS, STATUS_TONES } from '../../components/ui';

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  totalAppointments: number;
  completed: number;
  cancelled: number;
  noShow: number;
  totalSpent: number;
  firstAppointment: string;
  lastVisit: string | null;
  nextAppointment: string | null;
}

interface HistoryItem {
  id: string;
  startTime: string;
  status: string;
  notes?: string | null;
  employee: { name: string };
  service: { name: string; price: string | number };
}

type SortKey = 'lastVisit' | 'totalSpent' | 'completed' | 'name';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'lastVisit', label: 'Visita mais recente' },
  { key: 'totalSpent', label: 'Maior gasto' },
  { key: 'completed', label: 'Mais visitas' },
  { key: 'name', label: 'Nome (A–Z)' },
];

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const shortDateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });

/** Busca sem diferenciar acentos e maiúsculas. */
function normalize(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function Avatar({ client, size = 36 }: { client: Pick<Client, 'name' | 'avatarUrl'>; size?: number }) {
  return client.avatarUrl ? (
    <img src={client.avatarUrl} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      className="shrink-0 rounded-full bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300 font-semibold flex items-center justify-center"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {client.name.charAt(0).toUpperCase()}
    </span>
  );
}

function SummaryTile({ icon: Icon, label, value, hint }: { icon: typeof Users; label: string; value: string | number; hint: string }) {
  return (
    <Card padding="sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
        <span className="w-8 h-8 rounded-lg bg-accent-50 dark:bg-accent-400/10 text-accent-600 dark:text-accent-400 flex items-center justify-center">
          <Icon size={16} />
        </span>
      </div>
      <p className="text-2xl font-bold tabular-nums text-gray-900 dark:text-slate-100 mt-2">{value}</p>
      <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{hint}</p>
    </Card>
  );
}

function ClientPanel({ estId, client, onClose }: { estId: string; client: Client; onClose: () => void }) {
  const [history, setHistory] = useState<{ clientId: string; items: HistoryItem[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.get(`/appointments/establishment/${estId}/clients/${client.id}`).then(({ data }) => {
      if (!cancelled) setHistory({ clientId: client.id, items: data });
    });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKey);
    };
  }, [estId, client.id, onClose]);

  const items = history?.clientId === client.id ? history.items : null;
  const attendance = client.completed + client.noShow > 0 ? Math.round((client.completed / (client.completed + client.noShow)) * 100) : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 dark:bg-black/50" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-panel-title"
        className="h-full w-full max-w-md overflow-y-auto bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start gap-3 border-b border-gray-100 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 backdrop-blur p-6">
          <Avatar client={client} size={48} />
          <div className="flex-1 min-w-0">
            <h2 id="client-panel-title" className="text-lg font-semibold text-gray-900 dark:text-slate-100 truncate">
              {client.name}
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">Cliente desde {dateFmt.format(new Date(client.firstAppointment))}</p>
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

        <div className="p-6 space-y-6">
          <div className="space-y-2 text-sm">
            <a href={`mailto:${client.email}`} className="flex items-center gap-2 text-accent-600 dark:text-accent-400 hover:underline">
              <Mail size={15} /> {client.email}
            </a>
            {client.phone && (
              <a href={`tel:${client.phone}`} className="flex items-center gap-2 text-accent-600 dark:text-accent-400 hover:underline">
                <Phone size={15} /> {client.phone}
              </a>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Visitas', value: client.completed },
              { label: 'Total gasto', value: formatBRL(client.totalSpent) },
              { label: 'Comparecimento', value: attendance !== null ? `${attendance}%` : '—' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-gray-50 dark:bg-white/5 px-2 py-3">
                <dd className="font-semibold tabular-nums text-gray-900 dark:text-slate-100">{s.value}</dd>
                <dt className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">{s.label}</dt>
              </div>
            ))}
          </dl>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-3">Histórico</h3>
            {!items ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">Carregando...</p>
            ) : (
              <ol className="relative border-l border-gray-200 dark:border-white/10 ml-1.5 space-y-4">
                {items.map((h) => (
                  <li key={h.id} className="pl-5">
                    <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-gray-300 dark:bg-slate-600 ring-4 ring-white dark:ring-slate-900" />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-slate-100">{h.service.name}</p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 tabular-nums">
                          {dateFmt.format(new Date(h.startTime))}, {formatTime(h.startTime)} · {h.employee.name}
                        </p>
                        {h.notes && <p className="mt-1 text-xs italic text-gray-500 dark:text-slate-400">"{h.notes}"</p>}
                      </div>
                      <div className="shrink-0 text-right">
                        <Badge tone={STATUS_TONES[h.status] ?? 'gray'}>{STATUS_LABELS[h.status] ?? h.status}</Badge>
                        <p className="mt-1 text-xs tabular-nums text-gray-500 dark:text-slate-400">{formatBRL(h.service.price)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function Clients() {
  const [estId, setEstId] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[] | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('lastVisit');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    api.get('/establishments/my').then(({ data }) => {
      setEstId(data.id);
      return api.get(`/appointments/establishment/${data.id}/clients`).then(({ data: list }) => setClients(list));
    });
  }, []);

  const visible = useMemo(() => {
    if (!clients) return [];
    const q = normalize(query.trim());
    const digits = query.replace(/\D/g, '');
    const filtered = q
      ? clients.filter(
          (c) =>
            normalize(c.name).includes(q) ||
            normalize(c.email).includes(q) ||
            (digits.length >= 3 && (c.phone ?? '').replace(/\D/g, '').includes(digits)),
        )
      : clients;
    const time = (d: string | null) => (d ? new Date(d).getTime() : 0);
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'totalSpent':
          return b.totalSpent - a.totalSpent;
        case 'completed':
          return b.completed - a.completed;
        case 'name':
          return a.name.localeCompare(b.name, 'pt-BR');
        default:
          return time(b.lastVisit) - time(a.lastVisit) || time(b.firstAppointment) - time(a.firstAppointment);
      }
    });
  }, [clients, query, sort]);

  const summary = useMemo(() => {
    if (!clients) return null;
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const newThisMonth = clients.filter((c) => new Date(c.firstAppointment) >= monthStart).length;
    const withVisits = clients.filter((c) => c.completed > 0);
    const returning = withVisits.filter((c) => c.completed >= 2).length;
    return {
      total: clients.length,
      newThisMonth,
      returningPct: withVisits.length ? Math.round((returning / withVisits.length) * 100) : null,
      returning,
    };
  }, [clients]);

  const selected = clients?.find((c) => c.id === selectedId) ?? null;
  const closePanel = useCallback(() => setSelectedId(null), []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <PageHeader title="Clientes" subtitle="Quem já agendou no seu negócio, com histórico e gastos." />

      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
          <SummaryTile icon={Users} label="Clientes" value={summary.total} hint="já agendaram ao menos uma vez" />
          <SummaryTile icon={UserPlus} label="Novos este mês" value={summary.newThisMonth} hint="primeiro agendamento neste mês" />
          <SummaryTile
            icon={Repeat}
            label="Clientes que voltaram"
            value={summary.returningPct !== null ? `${summary.returningPct}%` : '—'}
            hint={`${summary.returning} com 2 ou mais visitas concluídas`}
          />
        </div>
      )}

      {clients && clients.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="Nenhum cliente ainda"
            description="Assim que alguém agendar um horário, ele aparece aqui com o histórico de visitas."
          />
        </Card>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-white/10 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 dark:border-white/10 p-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nome, e-mail ou telefone"
                aria-label="Buscar clientes"
                className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-white/15 bg-white dark:bg-white/5 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
              <ArrowDown size={14} />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Ordenar clientes"
                className="px-3 py-2 border border-gray-300 dark:border-white/15 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
              >
                {SORTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!clients ? (
            <p className="p-6 text-sm text-gray-500 dark:text-slate-400">Carregando...</p>
          ) : visible.length === 0 ? (
            <p className="p-6 text-sm text-gray-500 dark:text-slate-400">Nenhum cliente encontrado para "{query}".</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-gray-500 dark:text-slate-500">
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Telefone</th>
                    <th className="px-4 py-3 font-medium text-right">Visitas</th>
                    <th className="px-4 py-3 font-medium text-right">Total gasto</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Última visita</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Próximo horário</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {visible.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className="cursor-pointer hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setSelectedId(c.id)} className="flex items-center gap-3 text-left min-w-0">
                          <Avatar client={c} />
                          <span className="min-w-0">
                            <span className="block font-medium text-gray-900 dark:text-slate-100 truncate">{c.name}</span>
                            <span className="block text-xs text-gray-500 dark:text-slate-400 truncate">{c.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-gray-600 dark:text-slate-300 tabular-nums">{c.phone ?? '—'}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-900 dark:text-slate-100">{c.completed}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-gray-900 dark:text-slate-100">{formatBRL(c.totalSpent)}</td>
                      <td className="px-4 py-3 hidden lg:table-cell text-gray-600 dark:text-slate-300">
                        {c.lastVisit ? shortDateFmt.format(new Date(c.lastVisit)) : <span className="text-gray-400 dark:text-slate-500">Nunca</span>}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        {c.nextAppointment ? (
                          <span className="text-accent-700 dark:text-accent-300 font-medium tabular-nums">
                            {shortDateFmt.format(new Date(c.nextAppointment))}, {formatTime(c.nextAppointment)}
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {estId && selected && <ClientPanel estId={estId} client={selected} onClose={closePanel} />}
    </div>
  );
}

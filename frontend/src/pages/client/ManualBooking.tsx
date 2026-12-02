import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CalendarCheck, Check, Clock, MapPin, Shuffle } from 'lucide-react';
import api, { apiErrorMessage } from '../../lib/api';
import { formatBRL, formatTime, localDateKey } from '../../lib/format';
import { Button, Card, EmptyState } from '../../components/ui';

interface Establishment {
  id: string;
  name: string;
  description?: string;
  address?: string;
}

interface Service {
  id: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: string | number;
}

interface Employee {
  id: string;
  name: string;
  schedules: { dayOfWeek: string }[];
}

/** Horário disponível; com "sem preferência", guarda quais profissionais estão livres nele. */
interface Slot {
  iso: string;
  employeeIds: string[];
}

const ANY = 'any';
const DAYS_AHEAD = 14;
const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const weekdayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const monthFmt = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const longDateFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function nextDays(count: number): Date[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    return d;
  });
}

function formatDuration(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-3">
        <span
          className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold ${
            done ? 'bg-accent-600 dark:bg-accent-500 text-white' : 'border border-gray-300 dark:border-white/15 text-gray-500 dark:text-slate-400'
          }`}
        >
          {done ? <Check size={14} strokeWidth={3} /> : n}
        </span>
        <h2 className="font-semibold text-gray-900 dark:text-slate-100">{title}</h2>
      </div>
      <div className="pl-10">{children}</div>
    </section>
  );
}

function optionClasses(selected: boolean) {
  return `text-left rounded-xl border p-4 transition-colors ${
    selected
      ? 'border-accent-500 bg-accent-50 dark:border-accent-400 dark:bg-accent-400/10 ring-1 ring-accent-500 dark:ring-accent-400'
      : 'border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 hover:border-accent-300 dark:hover:border-accent-400/40'
  }`;
}

export default function ManualBooking() {
  const { estId } = useParams<{ estId: string }>();
  const [est, setEst] = useState<Establishment | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [serviceId, setServiceId] = useState<string | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  // Resultado da última busca de horários, marcado com a chave da busca que o gerou.
  const [slotsResult, setSlotsResult] = useState<{ key: string; slots: Slot[] }>({ key: '', slots: [] });
  const [slot, setSlot] = useState<Slot | null>(null);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [booked, setBooked] = useState<{ startTime: string; employee: { name: string } } | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);

  useEffect(() => {
    if (!estId) return;
    Promise.all([
      api.get(`/establishments/${estId}`),
      api.get(`/establishments/${estId}/services`),
      api.get(`/establishments/${estId}/employees`),
    ]).then(([e, s, emp]) => {
      setEst(e.data);
      setServices(s.data);
      setEmployees(emp.data.filter((x: Employee) => x.schedules.length > 0));
      setLoaded(true);
    });
  }, [estId]);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const candidates = useMemo(
    () => (employeeId === ANY ? employees : employees.filter((e) => e.id === employeeId)),
    [employeeId, employees],
  );
  const days = useMemo(() => nextDays(DAYS_AHEAD), []);
  const worksOn = (d: Date) => candidates.some((e) => e.schedules.some((s) => s.dayOfWeek === DAY_NAMES[d.getDay()]));

  const slotsKey = serviceId && date && employeeId ? `${serviceId}|${employeeId}|${date}|${slotsVersion}` : '';
  const loadingSlots = slotsKey !== '' && slotsResult.key !== slotsKey;
  const slots = loadingSlots ? [] : slotsResult.slots;

  // Busca os horários livres de cada profissional candidato e junta por horário.
  useEffect(() => {
    if (!slotsKey || candidates.length === 0) return;
    let cancelled = false;
    Promise.all(
      candidates.map((e) =>
        api
          .get<string[]>(`/establishments/${estId}/employees/${e.id}/slots`, { params: { serviceId, date } })
          .then(({ data }) => data.map((iso) => ({ iso, employeeId: e.id }))),
      ),
    )
      .then((lists) => {
        if (cancelled) return;
        const byTime = new Map<string, string[]>();
        for (const { iso, employeeId: id } of lists.flat()) {
          byTime.set(iso, [...(byTime.get(iso) ?? []), id]);
        }
        setSlotsResult({
          key: slotsKey,
          slots: [...byTime.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([iso, ids]) => ({ iso, employeeIds: ids })),
        });
      })
      .catch(() => !cancelled && setSlotsResult({ key: slotsKey, slots: [] }));
    return () => {
      cancelled = true;
    };
  }, [estId, serviceId, date, candidates, slotsKey]);

  function pickService(id: string) {
    setServiceId(id);
    setSlot(null);
    setError('');
  }
  function pickEmployee(id: string) {
    setEmployeeId(id);
    setDate(null);
    setSlot(null);
    setError('');
  }
  function pickDate(key: string) {
    setDate(key);
    setSlot(null);
    setError('');
  }

  async function confirm() {
    if (!service || !slot || !estId) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post(`/appointments/${estId}`, {
        serviceId: service.id,
        employeeId: slot.employeeIds[0],
        startTime: slot.iso,
        notes: notes.trim() || undefined,
      });
      setBooked(data);
    } catch (err) {
      setError(apiErrorMessage(err, 'Não foi possível concluir o agendamento.'));
      // O horário pode ter sido ocupado por outra pessoa: recarrega a lista.
      setSlot(null);
      setSlotsVersion((v) => v + 1);
    } finally {
      setSubmitting(false);
    }
  }

  if (booked && service) {
    return (
      <Card className="max-w-lg mx-auto text-center py-10">
        <span className="mx-auto w-14 h-14 rounded-full bg-green-100 dark:bg-green-400/15 text-green-600 dark:text-green-400 flex items-center justify-center">
          <CalendarCheck size={26} />
        </span>
        <h1 className="mt-5 text-xl font-bold text-gray-900 dark:text-slate-100">Agendamento solicitado!</h1>
        <p className="mt-2 text-gray-600 dark:text-slate-300">
          {service.name} com {booked.employee.name}
          <br />
          <span className="capitalize">{longDateFmt.format(new Date(booked.startTime))}</span>, às {formatTime(booked.startTime)}
        </p>
        <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
          O estabelecimento vai confirmar o horário. Você acompanha o status em Meus agendamentos.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/client/appointments">
            <Button>Ver meus agendamentos</Button>
          </Link>
          <Link to="/client">
            <Button variant="secondary">Voltar ao início</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const selectedDate = date ? days.find((d) => localDateKey(d) === date) : null;
  const assignedName = slot ? employees.find((e) => e.id === slot.employeeIds[0])?.name : null;

  return (
    <div>
      <Link to="/client" className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft size={16} />
        Estabelecimentos
      </Link>

      <div className="mt-3 mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{est?.name ?? 'Agendar horário'}</h1>
          {est?.description && <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">{est.description}</p>}
          {est?.address && (
            <p className="flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500 mt-1">
              <MapPin size={12} /> {est.address}
            </p>
          )}
        </div>
        <Link to={`/client/book/${estId}/ai`}>
          <Button variant="secondary" className="flex items-center gap-2">
            <Bot size={16} />
            Prefiro agendar com a IA
          </Button>
        </Link>
      </div>

      {loaded && (services.length === 0 || employees.length === 0) ? (
        <EmptyState
          icon={CalendarCheck}
          title="Agendamento indisponível"
          description="Este estabelecimento ainda não cadastrou serviços ou horários de atendimento."
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          <div className="space-y-8">
            <Step n={1} title="Escolha o serviço" done={!!service}>
              <div className="grid gap-3 sm:grid-cols-2">
                {services.map((s) => (
                  <button key={s.id} type="button" onClick={() => pickService(s.id)} className={optionClasses(s.id === serviceId)}>
                    <p className="font-medium text-gray-900 dark:text-slate-100">{s.name}</p>
                    {s.description && <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 line-clamp-2">{s.description}</p>}
                    <p className="mt-2 flex items-center gap-3 text-sm">
                      <span className="font-semibold text-gray-900 dark:text-slate-100">{formatBRL(s.price)}</span>
                      <span className="flex items-center gap-1 text-gray-500 dark:text-slate-400">
                        <Clock size={13} /> {formatDuration(s.durationMinutes)}
                      </span>
                    </p>
                  </button>
                ))}
              </div>
            </Step>

            {service && (
              <Step n={2} title="Escolha o profissional" done={!!employeeId}>
                <div className="grid gap-3 sm:grid-cols-3">
                  {employees.length > 1 && (
                    <button type="button" onClick={() => pickEmployee(ANY)} className={optionClasses(employeeId === ANY)}>
                      <span className="w-9 h-9 rounded-full bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-slate-300 flex items-center justify-center">
                        <Shuffle size={16} />
                      </span>
                      <p className="mt-2 font-medium text-gray-900 dark:text-slate-100">Sem preferência</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">Mais horários disponíveis</p>
                    </button>
                  )}
                  {employees.map((e) => (
                    <button key={e.id} type="button" onClick={() => pickEmployee(e.id)} className={optionClasses(e.id === employeeId)}>
                      <span className="w-9 h-9 rounded-full bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300 text-sm font-semibold flex items-center justify-center">
                        {e.name.charAt(0).toUpperCase()}
                      </span>
                      <p className="mt-2 font-medium text-gray-900 dark:text-slate-100 truncate">{e.name}</p>
                    </button>
                  ))}
                </div>
              </Step>
            )}

            {service && employeeId && (
              <Step n={3} title="Escolha o dia" done={!!date}>
                <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
                  {days.map((d) => {
                    const key = localDateKey(d);
                    const available = worksOn(d);
                    const selected = key === date;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={!available}
                        onClick={() => pickDate(key)}
                        aria-pressed={selected}
                        aria-label={longDateFmt.format(d) + (available ? '' : ' (sem atendimento)')}
                        className={`w-16 shrink-0 rounded-xl border py-2.5 text-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                          selected
                            ? 'border-accent-600 bg-accent-600 text-white dark:border-accent-500 dark:bg-accent-500'
                            : 'border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 enabled:hover:border-accent-300 dark:enabled:hover:border-accent-400/40'
                        }`}
                      >
                        <span className="block text-[11px] uppercase tracking-wide opacity-80">
                          {key === localDateKey() ? 'Hoje' : weekdayFmt.format(d).replace('.', '')}
                        </span>
                        <span className="block text-lg font-semibold leading-tight">{d.getDate()}</span>
                        <span className="block text-[11px] opacity-80">{monthFmt.format(d).replace('.', '')}</span>
                      </button>
                    );
                  })}
                </div>
              </Step>
            )}

            {service && employeeId && date && (
              <Step n={4} title="Escolha o horário" done={!!slot}>
                {loadingSlots ? (
                  <p className="text-sm text-gray-500 dark:text-slate-400">Buscando horários...</p>
                ) : slots.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-slate-400">Nenhum horário livre neste dia. Tente outra data.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {slots.map((s) => (
                      <button
                        key={s.iso}
                        type="button"
                        onClick={() => {
                          setSlot(s);
                          setError('');
                        }}
                        aria-pressed={slot?.iso === s.iso}
                        className={`rounded-lg border py-2 text-sm font-medium tabular-nums transition-colors ${
                          slot?.iso === s.iso
                            ? 'border-accent-600 bg-accent-600 text-white dark:border-accent-500 dark:bg-accent-500'
                            : 'border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300 hover:border-accent-300 dark:hover:border-accent-400/40'
                        }`}
                      >
                        {formatTime(s.iso)}
                      </button>
                    ))}
                  </div>
                )}
              </Step>
            )}
          </div>

          {/* Resumo */}
          <aside className="lg:sticky lg:top-24 self-start">
            <Card>
              <h2 className="font-semibold text-gray-900 dark:text-slate-100">Resumo</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500 dark:text-slate-400">Serviço</dt>
                  <dd className="text-right font-medium text-gray-900 dark:text-slate-100">{service?.name ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500 dark:text-slate-400">Profissional</dt>
                  <dd className="text-right font-medium text-gray-900 dark:text-slate-100">
                    {assignedName ?? (employeeId === ANY ? 'Sem preferência' : employees.find((e) => e.id === employeeId)?.name ?? '—')}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500 dark:text-slate-400">Data</dt>
                  <dd className="text-right font-medium text-gray-900 dark:text-slate-100 capitalize">
                    {selectedDate ? longDateFmt.format(selectedDate) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500 dark:text-slate-400">Horário</dt>
                  <dd className="text-right font-medium tabular-nums text-gray-900 dark:text-slate-100">
                    {slot && service
                      ? `${formatTime(slot.iso)} – ${formatTime(new Date(new Date(slot.iso).getTime() + service.durationMinutes * 60000).toISOString())}`
                      : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-gray-100 dark:border-white/10 pt-3">
                  <dt className="text-gray-500 dark:text-slate-400">Valor</dt>
                  <dd className="text-right font-semibold text-gray-900 dark:text-slate-100">{service ? formatBRL(service.price) : '—'}</dd>
                </div>
              </dl>

              {slot && (
                <div className="mt-4">
                  <label htmlFor="notes" className="text-sm text-gray-600 dark:text-slate-400 block mb-1">
                    Observações (opcional)
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="Algo que o profissional deva saber?"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-white/15 bg-white dark:bg-white/5 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-500 resize-none"
                  />
                </div>
              )}

              {error && <p className="mt-3 text-sm text-red-500 dark:text-red-400">{error}</p>}

              <Button className="mt-4 w-full" disabled={!slot} loading={submitting} loadingText="Agendando..." onClick={confirm}>
                Confirmar agendamento
              </Button>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}

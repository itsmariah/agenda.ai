import { useEffect, useState } from 'react';
import { STATUS_LABELS } from '../ui';
import { formatTime, localDateKey } from '../../lib/format';
import { STATUS_BLOCK_CLASSES, type AdminAppointment } from './types';

const HOUR_PX = 56;
const weekdayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });

interface Props {
  days: Date[];
  appointments: AdminAppointment[];
  startHour: number;
  endHour: number;
  showEmployee: boolean;
  onSelect: (a: AdminAppointment) => void;
}

interface Placed {
  appt: AdminAppointment;
  startMin: number;
  endMin: number;
  lane: number;
  lanes: number;
}

function minutesOfDay(iso: string) {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

/** Distribui agendamentos sobrepostos em faixas lado a lado. */
function layoutDay(appts: AdminAppointment[]): Placed[] {
  const sorted = appts
    .map((appt) => ({ appt, startMin: minutesOfDay(appt.startTime), endMin: minutesOfDay(appt.endTime) || 24 * 60 }))
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  const placed: Placed[] = [];
  let cluster: Placed[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    for (const p of cluster) p.lanes = laneEnds.length;
    placed.push(...cluster);
    cluster = [];
    laneEnds = [];
  };

  for (const item of sorted) {
    if (item.startMin >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= item.startMin);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.endMin);
    } else {
      laneEnds[lane] = item.endMin;
    }
    cluster.push({ ...item, lane, lanes: 1 });
    clusterEnd = Math.max(clusterEnd, item.endMin);
  }
  flush();
  return placed;
}

export default function WeekCalendar({ days, appointments, startHour, endHour, showEmployee, onSelect }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * HOUR_PX;
  const todayKey = localDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowTop = ((nowMin - startHour * 60) / 60) * HOUR_PX;

  const byDay = new Map<string, AdminAppointment[]>();
  for (const a of appointments) {
    const key = localDateKey(new Date(a.startTime));
    byDay.set(key, [...(byDay.get(key) ?? []), a]);
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900">
      <div className="min-w-[760px]">
        {/* Cabeçalho dos dias */}
        <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-gray-200 dark:border-white/10">
          <div />
          {days.map((d) => {
            const key = localDateKey(d);
            const isToday = key === todayKey;
            const count = byDay.get(key)?.filter((a) => a.status !== 'CANCELLED').length ?? 0;
            return (
              <div key={key} className="border-l border-gray-100 dark:border-white/5 px-2 py-2.5 text-center">
                <p className={`text-xs uppercase tracking-wide ${isToday ? 'text-accent-600 dark:text-accent-400 font-semibold' : 'text-gray-500 dark:text-slate-400'}`}>
                  {weekdayFmt.format(d).replace('.', '')}
                </p>
                <p
                  className={`mx-auto mt-0.5 w-8 h-8 flex items-center justify-center rounded-full text-base font-semibold ${
                    isToday ? 'bg-accent-600 dark:bg-accent-500 text-white' : 'text-gray-900 dark:text-slate-100'
                  }`}
                >
                  {d.getDate()}
                </p>
                <p className="text-[11px] text-gray-400 dark:text-slate-500 tabular-nums">
                  {count > 0 ? `${count} agend.` : ' '}
                </p>
              </div>
            );
          })}
        </div>

        {/* Grade de horas */}
        <div className="grid grid-cols-[56px_repeat(7,1fr)]">
          <div className="relative" style={{ height }}>
            {hours.map((h, i) => (
              <span
                key={h}
                className="absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-gray-400 dark:text-slate-500"
                style={{ top: i * HOUR_PX }}
              >
                {i === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
              </span>
            ))}
          </div>

          {days.map((d) => {
            const key = localDateKey(d);
            const isToday = key === todayKey;
            const placed = layoutDay(byDay.get(key) ?? []);
            return (
              <div key={key} className={`relative border-l border-gray-100 dark:border-white/5 ${isToday ? 'bg-accent-50/40 dark:bg-accent-400/[0.03]' : ''}`} style={{ height }}>
                {hours.map((h, i) => (
                  <div key={h} className="absolute inset-x-0 border-t border-gray-100 dark:border-white/5" style={{ top: i * HOUR_PX }} />
                ))}

                {placed.map(({ appt, startMin, endMin, lane, lanes }) => {
                  const top = ((startMin - startHour * 60) / 60) * HOUR_PX;
                  const h = Math.max(((endMin - startMin) / 60) * HOUR_PX, 22);
                  const compact = h < 40;
                  return (
                    <button
                      key={appt.id}
                      type="button"
                      onClick={() => onSelect(appt)}
                      title={`${formatTime(appt.startTime)} ${appt.client.name} · ${appt.service.name} · ${appt.employee.name} (${STATUS_LABELS[appt.status]})`}
                      aria-label={`${formatTime(appt.startTime)}, ${appt.client.name}, ${appt.service.name} com ${appt.employee.name}, ${STATUS_LABELS[appt.status]}`}
                      className={`absolute overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight shadow-sm ring-2 ring-white dark:ring-slate-900 hover:z-10 hover:shadow-md transition-shadow ${STATUS_BLOCK_CLASSES[appt.status] ?? STATUS_BLOCK_CLASSES.NO_SHOW}`}
                      style={{
                        top: top + 1,
                        height: h - 2,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                      }}
                    >
                      <span className="font-semibold tabular-nums">{formatTime(appt.startTime)}</span>{' '}
                      <span className="font-medium">{appt.client.name}</span>
                      {!compact && (
                        <span className="block truncate opacity-80">
                          {appt.service.name}
                          {showEmployee && ` · ${appt.employee.name}`}
                        </span>
                      )}
                    </button>
                  );
                })}

                {isToday && nowTop >= 0 && nowTop <= height && (
                  <div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: nowTop }} aria-hidden>
                    <div className="relative h-0.5 bg-red-500">
                      <span className="absolute -left-1 -top-[3px] w-2 h-2 rounded-full bg-red-500" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

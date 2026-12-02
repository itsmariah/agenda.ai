import { useState } from 'react';

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  total: number;
  cancelled: number;
}

function parseDay(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const longFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
const shortFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });

/** Teto "bonito" do eixo Y: 4, 5, 8, 10, 20... nunca abaixo de 4 para não exagerar valores pequenos. */
function niceMax(value: number) {
  if (value <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (step * pow >= value) return step * pow;
  }
  return 10 * pow;
}

export default function DailyChart({ data }: { data: DailyPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.total)));
  const ticks = [max, max / 2, 0];
  const active = hover !== null ? data[hover] : null;

  return (
    <div>
      <div className="relative h-48 flex">
        {/* Eixo Y */}
        <div className="w-7 shrink-0 flex flex-col justify-between text-[11px] tabular-nums text-gray-400 dark:text-slate-500 -mt-1.5 -mb-1.5">
          {ticks.map((t) => (
            <span key={t}>{Number.isInteger(t) ? t : t.toFixed(1)}</span>
          ))}
        </div>

        <div className="relative flex-1">
          {/* Grade */}
          {ticks.map((t, i) => (
            <div
              key={t}
              className={`absolute inset-x-0 border-t ${i === ticks.length - 1 ? 'border-gray-300 dark:border-white/15' : 'border-dashed border-gray-100 dark:border-white/5'}`}
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}

          {/* Barras: a coluna inteira é a área de hover, maior que a barra */}
          <div className="absolute inset-0 flex items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div
                key={d.date}
                className="relative flex-1 h-full flex items-end cursor-default"
                onMouseEnter={() => setHover(i)}
              >
                {hover === i && <div className="absolute inset-0 rounded bg-gray-100 dark:bg-white/5" />}
                <div
                  className="relative w-full rounded-t bg-accent-600 dark:bg-accent-500 transition-[height]"
                  style={{ height: `${(d.total / max) * 100}%`, minHeight: d.total > 0 ? 2 : 0 }}
                />
              </div>
            ))}
          </div>

          {/* Tooltip */}
          {active && hover !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 shadow-lg text-xs"
              style={{
                left: `${((hover + 0.5) / data.length) * 100}%`,
                transform: `translate(${hover < 4 ? '-10%' : hover > data.length - 5 ? '-90%' : '-50%'}, -100%)`,
              }}
            >
              <p className="font-medium text-gray-900 dark:text-slate-100 capitalize">{longFmt.format(parseDay(active.date))}</p>
              <p className="mt-0.5 text-gray-600 dark:text-slate-300 tabular-nums">
                {active.total} {active.total === 1 ? 'agendamento' : 'agendamentos'}
              </p>
              {active.cancelled > 0 && (
                <p className="text-gray-500 dark:text-slate-400 tabular-nums">
                  {active.cancelled} {active.cancelled === 1 ? 'cancelado' : 'cancelados'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Eixo X: um rótulo a cada 7 dias, ancorado no dia de hoje */}
      <div className="ml-7 mt-2 flex gap-[2px] text-[11px] tabular-nums text-gray-400 dark:text-slate-500">
        {data.map((d, i) => (
          <span key={d.date} className="flex-1 text-center overflow-visible whitespace-nowrap">
            {(data.length - 1 - i) % 7 === 0 ? (i === data.length - 1 ? 'Hoje' : shortFmt.format(parseDay(d.date))) : ''}
          </span>
        ))}
      </div>

      {/* Versão em tabela para leitores de tela */}
      <table className="sr-only">
        <caption>Agendamentos por dia nos últimos {data.length} dias</caption>
        <thead>
          <tr>
            <th>Dia</th>
            <th>Agendamentos</th>
            <th>Cancelados</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{longFmt.format(parseDay(d.date))}</td>
              <td>{d.total}</td>
              <td>{d.cancelled}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { Card } from '../ui';

export interface SetupStep {
  done: boolean;
  title: string;
  description: string;
  to: string;
}

export default function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const doneCount = steps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / steps.length) * 100);

  return (
    <Card className="border-accent-200 dark:border-accent-400/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-slate-100">Configure seu negócio</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
            Complete estes passos para começar a receber agendamentos.
          </p>
        </div>
        <span className="shrink-0 text-sm font-medium tabular-nums text-gray-500 dark:text-slate-400">
          {doneCount} de {steps.length}
        </span>
      </div>

      <div
        className="mt-4 h-1.5 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso da configuração"
      >
        <div className="h-full rounded-full bg-accent-600 dark:bg-accent-500 transition-[width]" style={{ width: `${pct}%` }} />
      </div>

      <ol className="mt-4 space-y-1">
        {steps.map((step, i) => (
          <li key={step.title}>
            <Link
              to={step.to}
              className="flex items-center gap-3 -mx-2 px-2 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group"
            >
              <span
                className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold ${
                  step.done
                    ? 'bg-green-100 dark:bg-green-400/15 text-green-700 dark:text-green-300'
                    : 'border border-gray-300 dark:border-white/15 text-gray-500 dark:text-slate-400'
                }`}
              >
                {step.done ? <Check size={14} strokeWidth={3} aria-label="Concluído" /> : i + 1}
              </span>
              <span className="flex-1 min-w-0">
                <span className={`block text-sm font-medium ${step.done ? 'text-gray-400 dark:text-slate-500 line-through' : 'text-gray-900 dark:text-slate-100'}`}>
                  {step.title}
                </span>
                {!step.done && <span className="block text-xs text-gray-500 dark:text-slate-400">{step.description}</span>}
              </span>
              <ChevronRight size={16} className="shrink-0 text-gray-300 dark:text-slate-600 group-hover:text-gray-500 dark:group-hover:text-slate-400" />
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

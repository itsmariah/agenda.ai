import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Lightbulb, Rocket, Sparkles, type LucideIcon } from 'lucide-react';
import api from '../../lib/api';
import { Button, EmptyState, PageHeader } from '../../components/ui';

interface InsightCard {
  type: 'success' | 'warning' | 'info' | 'opportunity';
  title: string;
  description: string;
  metric: string;
}

const typeStyles: Record<InsightCard['type'], { bg: string; border: string; badge: string; icon: LucideIcon }> = {
  success: { bg: 'bg-green-50 dark:bg-green-400/5', border: 'border-green-200 dark:border-green-400/20', badge: 'bg-green-100 dark:bg-green-400/10 text-green-700 dark:text-green-300', icon: CheckCircle2 },
  warning: { bg: 'bg-amber-50 dark:bg-amber-400/5', border: 'border-amber-200 dark:border-amber-400/20', badge: 'bg-amber-100 dark:bg-amber-400/10 text-amber-700 dark:text-amber-300', icon: AlertTriangle },
  info: { bg: 'bg-accent-50 dark:bg-accent-400/10', border: 'border-accent-200 dark:border-accent-400/20', badge: 'bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300', icon: Info },
  opportunity: { bg: 'bg-accent-50 dark:bg-accent-400/10', border: 'border-accent-200 dark:border-accent-400/20', badge: 'bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300', icon: Rocket },
};

export default function Insights() {
  const [estId, setEstId] = useState<string | null>(null);
  const [insights, setInsights] = useState<InsightCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    api.get('/establishments/my').then(({ data }) => setEstId(data.id));
  }, []);

  async function generate() {
    if (!estId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/ai/insights/${estId}`);
      setInsights(data.insights);
      setGenerated(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8">
      <PageHeader
        align="start"
        title="Insights IA"
        subtitle="Análise inteligente dos dados do seu estabelecimento."
        action={
          <Button
            onClick={generate}
            loading={loading}
            className="flex items-center gap-2"
            loadingText={
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Analisando...
              </>
            }
          >
            <Sparkles size={16} />
            Gerar Insights
          </Button>
        }
      />

      {!generated && !loading && (
        <EmptyState
          icon={Lightbulb}
          title="Nenhum insight gerado ainda"
          description='Clique em "Gerar Insights" para que a IA analise os dados do seu negócio e forneça recomendações acionáveis.'
          className="mt-8"
        />
      )}

      {loading && (
        <div className="mt-16 text-center">
          <div className="inline-block w-8 h-8 border-4 border-accent-600 dark:border-accent-400 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500 dark:text-slate-400 text-sm">
            A IA está analisando seus dados... isso pode levar alguns segundos.
          </p>
        </div>
      )}

      {insights.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {insights.map((insight, i) => {
            const s = typeStyles[insight.type];
            return (
              <div key={i} className={`${s.bg} ${s.border} border rounded-xl p-6`}>
                <div className="flex items-start gap-3">
                  <s.icon size={22} className="shrink-0 mt-0.5 text-gray-700 dark:text-slate-300" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 dark:text-slate-100">{insight.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.badge}`}>
                        {insight.type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-slate-400 mb-3">{insight.description}</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-slate-100">{insight.metric}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

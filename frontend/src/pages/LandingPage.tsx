import { Link, Navigate } from 'react-router-dom';
import {
  Bot,
  Calendar,
  Check,
  Globe,
  Lightbulb,
  Monitor,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import { Badge, Button, ThemeToggle } from '../components/ui';

const PLATFORMS = [
  {
    icon: Globe,
    title: 'Aplicação web',
    description: 'Acesse direto do navegador, em qualquer computador, sem instalar nada.',
    available: true,
  },
  {
    icon: Monitor,
    title: 'Desktop (Windows, macOS, Linux)',
    description: 'Um aplicativo instalável para usar o agenda.ai fora do navegador.',
    available: false,
  },
  {
    icon: Smartphone,
    title: 'Mobile (iOS e Android)',
    description: 'Gerencie seu negócio direto do celular, onde estiver.',
    available: false,
  },
];

const FEATURES = [
  {
    icon: Bot,
    title: 'Agendamento por IA',
    description: 'Seus clientes marcam horário conversando naturalmente com um assistente — sem precisar de app ou formulário.',
  },
  {
    icon: Calendar,
    title: 'Gestão de agendamentos',
    description: 'Veja tudo em um só lugar: horários do dia, status de cada cliente, confirmações e cancelamentos.',
  },
  {
    icon: Lightbulb,
    title: 'Insights automáticos',
    description: 'A IA analisa seus dados e sugere oportunidades, alertas e melhorias para o seu negócio.',
  },
  {
    icon: Users,
    title: 'Equipe organizada',
    description: 'Cadastre profissionais, horários de trabalho e serviços — a disponibilidade é calculada automaticamente.',
  },
];

const STEPS = [
  { title: 'Escolhe o serviço', description: 'O cliente conta o que precisa, direto no chat.' },
  { title: 'Conversa com a IA', description: 'Ela mostra profissionais e horários disponíveis na hora.' },
  { title: 'Confirma o horário', description: 'Agendamento feito — sem ligação, sem ida e volta.' },
];

export default function LandingPage() {
  const { user } = useAuthStore();

  if (user) {
    return <Navigate to={user.role === 'CLIENT' ? '/client' : '/admin'} replace />;
  }

  return (
    <div>
      <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
        {/* Nav */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/70 backdrop-blur-md">
          <div className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
            <span className="text-xl font-bold text-accent-600 dark:text-white">
              agenda<span className="text-slate-900 dark:text-accent-400">.ai</span>
            </span>
            <div className="flex items-center gap-3 sm:gap-5">
              <Link
                to="/login"
                className="hidden sm:inline text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Entrar
              </Link>
              <Link to="/register?as=admin">
                <Button size="sm">Cadastre seu negócio</Button>
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                'radial-gradient(60% 50% at 15% 10%, oklch(66% 0.20 300 / 0.20), transparent 60%), radial-gradient(50% 45% at 90% 20%, oklch(76% 0.15 300 / 0.18), transparent 60%)',
            }}
          />
          <div className="max-w-6xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28 grid gap-14 lg:grid-cols-2 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-accent-50 text-accent-700 dark:bg-white/5 dark:text-accent-300 border border-accent-100 dark:border-white/10">
                <Sparkles size={13} /> Agendamento com IA
              </span>
              <h1 className="text-4xl lg:text-5xl font-bold leading-tight tracking-tight mt-5 text-slate-900 dark:text-white">
                Agendamentos no piloto automático,{' '}
                <span className="bg-gradient-to-r from-accent-600 to-accent-400 dark:from-accent-400 dark:to-accent-300 bg-clip-text text-transparent">
                  com IA cuidando do seu cliente
                </span>
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg mt-6 max-w-lg">
                O agenda.ai deixa seus clientes marcarem horário sozinhos, conversando com um
                assistente inteligente — enquanto você foca no seu negócio e recebe insights
                automáticos sobre o que está funcionando.
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-8">
                <Link to="/register?as=admin">
                  <Button size="md">Começar grátis</Button>
                </Link>
                <Link
                  to="/login"
                  className="text-slate-700 dark:text-slate-200 font-medium hover:text-accent-600 dark:hover:text-accent-400 transition-colors"
                >
                  Já tenho conta →
                </Link>
              </div>
            </div>

            {/* Chat mock */}
            <div className="relative max-w-sm mx-auto w-full">
              <div
                aria-hidden
                className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-accent-500/20 to-accent-600/20 blur-2xl -z-10"
              />
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-white/5 backdrop-blur-xl shadow-xl shadow-slate-900/5 dark:shadow-black/30 p-4">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-white/10 pb-3 mb-3">
                  <span className="w-8 h-8 bg-accent-600 dark:bg-accent-500 rounded-full flex items-center justify-center text-white shrink-0">
                    <Bot size={16} />
                  </span>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Assistente de agendamento
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <div className="bg-accent-600 dark:bg-accent-500 text-white text-sm px-4 py-2 rounded-2xl rounded-br-sm max-w-[80%]">
                      Quero cortar o cabelo amanhã à tarde
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 text-sm px-4 py-2 rounded-2xl rounded-bl-sm max-w-[80%]">
                      Tenho às 14h30 com a Ana ou 16h com o Carlos. Qual prefere?
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-accent-600 dark:bg-accent-500 text-white text-sm px-4 py-2 rounded-2xl rounded-br-sm max-w-[80%]">
                      16h com o Carlos, por favor
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 text-sm px-4 py-2 rounded-2xl rounded-bl-sm max-w-[80%] flex items-center gap-1.5">
                      Prontinho! Agendado para amanhã às 16h
                      <Check size={14} className="text-green-600 dark:text-green-400 shrink-0" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="text-2xl lg:text-3xl font-bold text-center text-slate-900 dark:text-white">
            Tudo que o seu negócio precisa, em um só lugar
          </h2>
          <div className="grid gap-6 mt-12 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] shadow-sm hover:shadow-md dark:hover:bg-white/[0.05] hover:-translate-y-0.5 transition-all p-6"
              >
                <span className="inline-flex w-10 h-10 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-white/5 dark:text-accent-400">
                  <f.icon size={20} />
                </span>
                <h3 className="font-semibold text-slate-900 dark:text-white mt-4">{f.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{f.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Client experience */}
        <section className="bg-accent-50/70 dark:bg-white/[0.02] border-y border-transparent dark:border-white/10">
          <div className="max-w-6xl mx-auto px-6 py-20">
            <h2 className="text-2xl lg:text-3xl font-bold text-center text-slate-900 dark:text-white">
              Seus clientes agendam sozinhos, sem esforço
            </h2>
            <div className="grid gap-8 mt-12 sm:grid-cols-3">
              {STEPS.map((s, i) => (
                <div key={s.title} className="text-center">
                  <div className="w-10 h-10 rounded-full bg-accent-600 dark:bg-accent-500 text-white font-semibold flex items-center justify-center mx-auto">
                    {i + 1}
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mt-4">{s.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{s.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Escolha a plataforma */}
        <section className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="text-2xl lg:text-3xl font-bold text-center text-slate-900 dark:text-white">
            Use do jeito que preferir
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-center mt-2">
            Web hoje, desktop e mobile em breve.
          </p>
          <div className="grid gap-6 mt-12 sm:grid-cols-3">
            {PLATFORMS.map((p) => (
              <div
                key={p.title}
                className={`rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] shadow-sm p-6 text-center ${
                  p.available ? '' : 'opacity-60'
                }`}
              >
                <span className="inline-flex w-10 h-10 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-white/5 dark:text-accent-400 mx-auto">
                  <p.icon size={20} />
                </span>
                <h3 className="font-semibold text-slate-900 dark:text-white mt-4">{p.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{p.description}</p>
                <div className="mt-4">
                  {p.available ? (
                    <Link to="/login">
                      <Button size="sm">Usar agora</Button>
                    </Link>
                  ) : (
                    <Badge tone="gray">Em breve</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-accent-600 to-accent-700 dark:from-slate-900 dark:to-slate-950"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 dark:opacity-100 opacity-0"
            style={{
              background:
                'radial-gradient(50% 60% at 50% 0%, oklch(66% 0.20 300 / 0.15), transparent 70%)',
            }}
          />
          <div className="max-w-6xl mx-auto px-6 py-16 text-center">
            <h2 className="text-2xl lg:text-3xl font-bold text-white">
              Pronto para modernizar sua agenda?
            </h2>
            <p className="text-accent-100 dark:text-slate-400 mt-3">
              Crie sua conta grátis e configure seu negócio em minutos.
            </p>
            <Link to="/register?as=admin">
              <Button size="md" variant="inverse" className="mt-6">
                Cadastre seu negócio
              </Button>
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 dark:border-white/10 px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          agenda.ai © {new Date().getFullYear()} —{' '}
          <Link to="/login" className="hover:text-accent-600 dark:hover:text-accent-400 hover:underline">
            Entrar
          </Link>
        </footer>
      </div>
    </div>
  );
}

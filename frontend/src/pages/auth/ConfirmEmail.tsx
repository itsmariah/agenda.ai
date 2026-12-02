import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import api, { apiErrorMessage } from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { Button, ThemeToggle } from '../../components/ui';

type Result = { ok: true; email: string } | { ok: false; message: string };

// O token só pode ser usado uma vez. Guardar a requisição evita que o efeito
// executado em dobro pelo StrictMode (em desenvolvimento) gaste o token e
// a segunda chamada responda "link inválido".
const requests = new Map<string, Promise<Result>>();

function confirm(token: string): Promise<Result> {
  let req = requests.get(token);
  if (!req) {
    req = api
      .post('/auth/confirm-email', { token })
      .then(({ data }): Result => ({ ok: true, email: data.email }))
      .catch((err): Result => ({ ok: false, message: apiErrorMessage(err, 'Não foi possível confirmar o e-mail.') }));
    requests.set(token, req);
  }
  return req;
}

export default function ConfirmEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { user, token: session, updateUser } = useAuthStore();
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    confirm(token).then((r) => {
      if (!active) return;
      setResult(r);
      // Se a pessoa estiver logada neste navegador, atualiza o e-mail mostrado no app.
      if (r.ok && session) {
        api.get('/users/me').then(({ data }) => updateUser(data)).catch(() => {});
      }
    });
    return () => {
      active = false;
    };
  }, [token, session, updateUser]);

  const profilePath = user?.role === 'CLIENT' ? '/client/profile' : '/admin/profile';
  const state: Result | 'loading' = !token ? { ok: false, message: 'Link de confirmação inválido.' } : (result ?? 'loading');

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-accent-50 dark:from-slate-950 via-white dark:via-slate-950 to-accent-100 dark:to-accent-950 flex items-center justify-center px-4">
      <ThemeToggle className="absolute top-4 right-4" />
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-white/5 p-8 w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-accent-600 dark:text-accent-400">agenda.ai</h1>

        {state === 'loading' ? (
          <div className="mt-8 flex flex-col items-center gap-3 text-gray-500 dark:text-slate-400">
            <Loader2 size={28} className="animate-spin" />
            <p>Confirmando seu novo e-mail...</p>
          </div>
        ) : state.ok ? (
          <div className="mt-8">
            <CheckCircle2 size={40} className="mx-auto text-green-600 dark:text-green-400" />
            <p className="mt-4 font-semibold text-gray-900 dark:text-slate-100">E-mail confirmado!</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              A partir de agora, entre com <span className="font-medium text-gray-700 dark:text-slate-300">{state.email}</span>.
            </p>
            <Link to={session ? profilePath : '/login'} className="mt-6 inline-block">
              <Button>{session ? 'Ir para o perfil' : 'Entrar'}</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-8">
            <XCircle size={40} className="mx-auto text-red-500 dark:text-red-400" />
            <p className="mt-4 font-semibold text-gray-900 dark:text-slate-100">Não foi possível confirmar</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{state.message}</p>
            <Link to={session ? profilePath : '/login'} className="mt-6 inline-block">
              <Button variant="secondary">{session ? 'Voltar ao perfil' : 'Ir para o login'}</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

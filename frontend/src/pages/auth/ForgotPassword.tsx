import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { Button, Field, Input, ThemeToggle } from '../../components/ui';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
    } finally {
      setLoading(false);
      setSent(true);
    }
  }

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-accent-50 dark:from-slate-950 via-white dark:via-slate-950 to-accent-100 dark:to-accent-950 flex items-center justify-center px-4">
      <ThemeToggle className="absolute top-4 right-4" />
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-white/5 p-8 w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-accent-600 dark:text-accent-400">agenda.ai</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Recuperar senha</p>
        </div>

        {sent ? (
          <p className="text-sm text-gray-600 dark:text-slate-400 text-center">
            Se este e-mail estiver cadastrado, enviamos um link para redefinir sua senha. Confira sua caixa de
            entrada.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="E-mail">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="seu@email.com"
              />
            </Field>

            <Button type="submit" loading={loading} loadingText="Enviando..." className="w-full">
              Enviar link de redefinição
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-gray-500 dark:text-slate-400 mt-6">
          <Link to="/login" className="text-accent-600 dark:text-accent-400 hover:underline font-medium">
            Voltar ao login
          </Link>
        </p>
      </div>
    </div>
  );
}

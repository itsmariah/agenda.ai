import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { Button, Field, Input, PasswordInput, ThemeToggle } from '../../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.token, data.user);
      navigate(data.user.role === 'CLIENT' ? '/client' : '/admin');
    } catch {
      setError('E-mail ou senha inválidos.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-accent-50 dark:from-slate-950 via-white dark:via-slate-950 to-accent-100 dark:to-accent-950 flex items-center justify-center px-4">
      <ThemeToggle className="absolute top-4 right-4" />
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-100 dark:border-white/5 p-8 w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-accent-600 dark:text-accent-400">agenda.ai</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Entre na sua conta</p>
        </div>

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
          <Field label="Senha">
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </Field>

          <div className="text-right">
            <Link to="/forgot-password" className="text-sm text-accent-600 dark:text-accent-400 hover:underline">
              Esqueci minha senha
            </Link>
          </div>

          {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

          <Button type="submit" loading={loading} loadingText="Entrando..." className="w-full">
            Entrar
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 dark:text-slate-400 mt-6">
          Não tem conta?{' '}
          <Link to="/register" className="text-accent-600 dark:text-accent-400 hover:underline font-medium">
            Criar conta
          </Link>
        </p>
      </div>
    </div>
  );
}

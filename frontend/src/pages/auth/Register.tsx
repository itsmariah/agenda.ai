import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import { useAuthStore } from '../../store/auth.store';
import { Button, Field, Input, PasswordInput, ThemeToggle } from '../../components/ui';

export default function Register() {
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState<'CLIENT' | 'ADMIN'>(searchParams.get('as') === 'admin' ? 'ADMIN' : 'CLIENT');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (form.password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { ...form, role });
      login(data.token, data.user);
      navigate(role === 'ADMIN' ? '/admin/onboarding' : '/client');
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Erro ao criar conta.');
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
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
            {role === 'ADMIN' ? 'Cadastre seu negócio' : 'Crie sua conta de cliente'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6">
          <Button
            type="button"
            variant={role === 'CLIENT' ? 'primary' : 'secondary'}
            onClick={() => setRole('CLIENT')}
          >
            Sou cliente
          </Button>
          <Button
            type="button"
            variant={role === 'ADMIN' ? 'primary' : 'secondary'}
            onClick={() => setRole('ADMIN')}
          >
            Tenho um negócio
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Nome completo', field: 'name', type: 'text', placeholder: 'Seu nome' },
            { label: 'E-mail', field: 'email', type: 'email', placeholder: 'seu@email.com' },
            { label: 'Telefone', field: 'phone', type: 'tel', placeholder: '(11) 99999-9999' },
          ].map(({ label, field, type, placeholder }) => (
            <Field key={field} label={label}>
              <Input
                type={type}
                value={form[field as keyof typeof form]}
                onChange={(e) => set(field, e.target.value)}
                required={field !== 'phone'}
                placeholder={placeholder}
              />
            </Field>
          ))}

          <Field label="Senha">
            <PasswordInput
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              required
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Field>
          <Field label="Confirmar senha">
            <PasswordInput
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Field>

          {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

          <Button type="submit" loading={loading} loadingText="Criando conta..." className="w-full">
            Criar conta
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 dark:text-slate-400 mt-6">
          Já tem conta?{' '}
          <Link to="/login" className="text-accent-600 dark:text-accent-400 hover:underline font-medium">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}

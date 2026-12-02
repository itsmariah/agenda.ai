import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import api from '../lib/api';
import { Button, ThemeToggle } from './ui';

const links = [
  { to: '/admin', label: '📊 Dashboard', end: true },
  { to: '/admin/assistant', label: '🤖 Assistente IA' },
  { to: '/admin/insights', label: '💡 Insights' },
  { to: '/admin/appointments', label: '📅 Agendamentos' },
  { to: '/admin/services', label: '✂️ Serviços' },
  { to: '/admin/employees', label: '👥 Funcionários' },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(user?.role === 'ADMIN');

  function handleLogout() {
    logout();
    navigate('/login');
  }

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    api.get('/establishments/my').then(({ data }) => {
      if (!data) {
        navigate('/admin/onboarding', { replace: true });
      } else {
        setChecking(false);
      }
    });
  }, [user?.role, navigate]);

  if (checking) return null;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-white/10 shadow-sm flex flex-col">
        <div className="p-6 border-b border-gray-200 dark:border-white/10">
          <Link to="/admin" className="text-xl font-bold text-blue-600 dark:text-blue-400">
            agenda.ai
          </Link>
          <Link
            to="/admin/profile"
            className="flex items-center gap-2 mt-3 pl-1.5 pr-3 py-1.5 rounded-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-white/10 text-xs text-gray-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-400/10 hover:border-blue-200 dark:hover:border-blue-400/30 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-6 h-6 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="w-6 h-6 shrink-0 rounded-full bg-blue-100 dark:bg-blue-400/15 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center justify-center">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            )}
            {user?.name}
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex items-center gap-2 pl-3 pr-3 py-2 border-l-[3px] rounded-r-lg text-sm transition-colors ${
                  isActive
                    ? 'border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-400/10 text-blue-700 dark:text-blue-300 font-medium'
                    : 'border-transparent text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-white/10 flex items-center gap-2">
          <Button
            variant="ghost"
            size="none"
            onClick={handleLogout}
            className="flex-1 text-left py-2 hover:text-red-600 dark:hover:text-red-400"
          >
            Sair
          </Button>
          <ThemeToggle />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

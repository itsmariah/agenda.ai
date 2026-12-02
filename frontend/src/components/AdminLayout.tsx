import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bot,
  CalendarDays,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Scissors,
  Settings,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import api from '../lib/api';
import { ThemeToggle } from './ui';
import { ESTABLISHMENT_UPDATED_EVENT } from '../lib/events';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  adminOnly?: boolean;
}

const sections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Geral',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/appointments', label: 'Agendamentos', icon: CalendarDays },
      { to: '/admin/clients', label: 'Clientes', icon: UserRound, adminOnly: true },
    ],
  },
  {
    title: 'Inteligência',
    items: [
      { to: '/admin/assistant', label: 'Assistente IA', icon: Bot },
      { to: '/admin/insights', label: 'Insights', icon: Lightbulb },
    ],
  },
  {
    title: 'Negócio',
    items: [
      { to: '/admin/services', label: 'Serviços', icon: Scissors },
      { to: '/admin/employees', label: 'Funcionários', icon: Users },
      { to: '/admin/settings', label: 'Configurações', icon: Settings, adminOnly: true },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(user?.role === 'ADMIN');
  const [estName, setEstName] = useState<string | null>(null);
  const isAdmin = user?.role === 'ADMIN';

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
        setEstName(data.name);
        setChecking(false);
      }
    });
  }, [user?.role, navigate]);

  useEffect(() => {
    const onUpdate = (e: Event) => setEstName((e as CustomEvent<{ name: string }>).detail.name);
    window.addEventListener(ESTABLISHMENT_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(ESTABLISHMENT_UPDATED_EVENT, onUpdate);
  }, []);

  if (checking) return null;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-white/10 flex flex-col">
        <div className="px-5 pt-6 pb-5">
          <Link to="/admin" className="text-xl font-bold text-accent-600 dark:text-white">
            agenda<span className="text-slate-900 dark:text-accent-400">.ai</span>
          </Link>
          {estName && (
            <p className="mt-1 text-xs text-gray-500 dark:text-slate-500 truncate" title={estName}>
              {estName}
            </p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-5">
          {sections.map((section) => {
            const items = section.items.filter((i) => !i.adminOnly || isAdmin);
            if (items.length === 0) return null;
            return (
              <div key={section.title}>
                <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                  {section.title}
                </p>
                <div className="space-y-0.5">
                  {items.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                          isActive
                            ? 'bg-accent-50 dark:bg-accent-400/10 text-accent-700 dark:text-accent-300 font-medium'
                            : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-slate-200'
                        }`
                      }
                    >
                      <Icon size={17} strokeWidth={2} />
                      {label}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Link
              to="/admin/profile"
              className="flex-1 min-w-0 flex items-center gap-2.5 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="w-8 h-8 shrink-0 rounded-full bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300 text-sm font-semibold flex items-center justify-center">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="min-w-0">
                <span className="block text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{user?.name}</span>
                <span className="block text-xs text-gray-500 dark:text-slate-500 truncate">{user?.email}</span>
              </span>
            </Link>
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-400/10 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <LogOut size={17} />
            Sair
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

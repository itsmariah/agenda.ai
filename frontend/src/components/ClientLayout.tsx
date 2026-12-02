import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarCheck, CalendarPlus, LogOut, type LucideIcon } from 'lucide-react';
import { useAuthStore } from '../store/auth.store';
import { ThemeToggle } from './ui';

const links: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/client', label: 'Agendar', icon: CalendarPlus, end: true },
  { to: '/client/appointments', label: 'Meus agendamentos', icon: CalendarCheck },
];

export default function ClientLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-200 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/client" className="text-xl font-bold text-accent-600 dark:text-white">
            agenda<span className="text-slate-900 dark:text-accent-400">.ai</span>
          </Link>

          <nav className="flex items-center gap-1">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-50 dark:bg-accent-400/10 text-accent-700 dark:text-accent-300'
                      : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'
                  }`
                }
              >
                <Icon size={16} />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to="/client/profile"
              className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-slate-300 hover:border-accent-300 dark:hover:border-accent-400/40 transition-colors"
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-7 h-7 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="w-7 h-7 shrink-0 rounded-full bg-accent-100 dark:bg-accent-400/15 text-accent-700 dark:text-accent-300 text-xs font-semibold flex items-center justify-center">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden md:inline max-w-[140px] truncate">{user?.name}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair"
              title="Sair"
              className="w-9 h-9 flex items-center justify-center rounded-full text-gray-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-400/10 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

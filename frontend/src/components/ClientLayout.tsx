import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { Button, ThemeToggle } from './ui';

export default function ClientLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
      <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-white/10 shadow-sm px-6 py-4 flex items-center justify-between">
        <span className="text-xl font-bold text-blue-600 dark:text-blue-400">agenda.ai</span>
        <nav className="flex items-center gap-6">
          <NavLink
            to="/client"
            end
            className={({ isActive }) =>
              `text-sm font-medium pb-1 border-b-2 transition-colors ${
                isActive ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400' : 'border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`
            }
          >
            Agendar
          </NavLink>
          <NavLink
            to="/client/appointments"
            className={({ isActive }) =>
              `text-sm font-medium pb-1 border-b-2 transition-colors ${
                isActive ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400' : 'border-transparent text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
              }`
            }
          >
            Meus agendamentos
          </NavLink>
        </nav>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <Link
            to="/client/profile"
            className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-white/10 text-sm text-gray-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-400/10 hover:border-blue-200 dark:hover:border-blue-400/30 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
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
          <Button variant="ghost" size="none" onClick={handleLogout} className="hover:text-red-600 dark:hover:text-red-400">
            Sair
          </Button>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

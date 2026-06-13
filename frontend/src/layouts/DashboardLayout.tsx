import { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { Avatar } from '../components/Avatar';
import {
  FilmIcon,
  HistoryIcon,
  LayoutIcon,
  LogOutIcon,
  ShieldIcon,
  UsersIcon,
} from '../components/icons';
import { UserRole } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <LayoutIcon />, roles: ['agent', 'admin'] },
  { to: '/join', label: 'Join Session', icon: <UsersIcon />, roles: ['customer'] },
  { to: '/history', label: 'Session History', icon: <HistoryIcon />, roles: ['agent', 'customer', 'admin'] },
  { to: '/recordings', label: 'Recordings', icon: <FilmIcon />, roles: ['agent', 'customer', 'admin'] },
  { to: '/admin', label: 'Admin', icon: <ShieldIcon />, roles: ['admin'] },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const visibleItems = navItems.filter((item) => user && item.roles.includes(user.role));

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:flex">
        <div className="px-2 py-3">
          <Logo />
        </div>
        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={logout} className="btn-ghost justify-start">
          <LogOutIcon /> Sign out
        </button>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="md:hidden">
            <Logo compact />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <button
              onClick={() => navigate('/history')}
              className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Avatar name={user?.name ?? '?'} size={34} />
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-semibold leading-tight">{user?.name}</span>
                <span className="block text-xs capitalize text-slate-500">{user?.role}</span>
              </span>
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}

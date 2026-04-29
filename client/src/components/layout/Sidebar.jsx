import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Avatar, PresenceDot } from '../ui/Avatar.jsx';
import { api } from '../../api/client.js';
import clsx from 'clsx';

const NAV = [
  { to: '/',             icon: '🏠', label: 'Home' },
  { to: '/calendar',     icon: '📅', label: 'Calendar' },
  { to: '/tasks',        icon: '✅', label: 'Tasks' },
  { to: '/board',        icon: '📌', label: 'Board' },
  { to: '/family',       icon: '👥', label: 'Family' },
];

export function Sidebar({ onClose }) {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  async function togglePresence() {
    const next = user.presence === 'home' ? 'away' : 'home';
    await api.patch(`/users/${user.id}/presence`, { presence: next });
    await refreshUser();
  }

  function handleLogout() {
    logout();
    navigate('/login');
    onClose?.();
  }

  return (
    <nav className="flex flex-col h-full bg-white border-r border-slate-200 w-64 flex-shrink-0">
      {/* Family name */}
      <div className="px-5 py-5 border-b border-slate-100">
        <span className="text-lg font-bold text-primary-600 tracking-tight">🏡 Family Dashboard</span>
      </div>

      {/* Nav links */}
      <div className="flex-1 py-3 overflow-y-auto">
        {NAV.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-4 py-3 mx-2 rounded-xl text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-500 pl-3'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
              )
            }
          >
            <span className="text-lg w-6 text-center">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-4 py-3 mx-2 rounded-xl text-sm font-medium transition-colors mt-1',
                isActive
                  ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-500 pl-3'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
              )
            }
          >
            <span className="text-lg w-6 text-center">⚙️</span>
            Settings
            <span className="ml-auto text-xs bg-primary-100 text-primary-600 px-1.5 py-0.5 rounded-full">Admin</span>
          </NavLink>
        )}
      </div>

      {/* Current user footer */}
      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar user={user} size="md" />
            <PresenceDot presence={user?.presence} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{user?.name}</p>
            <button onClick={togglePresence} className="text-xs text-slate-500 hover:text-primary-600 transition-colors">
              {user?.presence === 'home' ? '🟢 Home' : '⚫ Away'} — tap to toggle
            </button>
          </div>
          <button onClick={handleLogout} title="Sign out" className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors">
            ↩
          </button>
        </div>
      </div>
    </nav>
  );
}

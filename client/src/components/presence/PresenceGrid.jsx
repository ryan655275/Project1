import useSWR from 'swr';
import { fetcher, api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Avatar, PresenceDot } from '../ui/Avatar.jsx';

export function PresenceGrid() {
  const { data: users, mutate } = useSWR('/users', fetcher);
  const { user: me, refreshUser } = useAuth();

  async function toggle() {
    const next = me.presence === 'home' ? 'away' : 'home';
    await api.patch(`/users/${me.id}/presence`, { presence: next });
    mutate();
    refreshUser();
  }

  if (!users?.length) return null;

  return (
    <div className="px-4 pb-4">
      <div className="flex flex-wrap gap-4">
        {users.map(u => (
          <div
            key={u.id}
            onClick={u.id === me?.id ? toggle : undefined}
            className={`flex flex-col items-center gap-1.5 ${u.id === me?.id ? 'cursor-pointer' : ''}`}
            title={u.id === me?.id ? 'Tap to toggle your status' : undefined}
          >
            <div className="relative">
              <Avatar user={u} size="lg" />
              <PresenceDot presence={u.presence} />
            </div>
            <p className="text-xs font-medium text-slate-700 text-center max-w-[4rem] truncate">{u.name.split(' ')[0]}</p>
            <p className="text-xs text-slate-400">{u.presence === 'home' ? 'Home' : 'Away'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

import useSWR from 'swr';
import { fetcher, api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar, PresenceDot } from '../components/ui/Avatar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';
import { format, isToday, isTomorrow, parseISO } from 'date-fns';

function friendlyDate(iso) {
  const d = parseISO(iso);
  if (isToday(d)) return 'Today';
  if (isTomorrow(d)) return 'Tomorrow';
  return format(d, 'EEE, MMM d');
}

function MemberCard({ member }) {
  const { data: tasks } = useSWR(`/tasks?user_id=${member.id}`, fetcher);
  const { data: events } = useSWR(`/events`, fetcher);
  const { user: me } = useAuth();

  const todayEvents = (events || []).filter(e => {
    if (e.user_id !== member.id) return false;
    const start = parseISO(e.start_time);
    return isToday(start);
  });

  const pendingTasks = (tasks || []).filter(t => !t.completed);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center gap-4 mb-4">
        <div className="relative">
          <Avatar user={member} size="xl" />
          <PresenceDot presence={member.presence} />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-800">{member.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={member.role === 'admin' ? 'admin' : 'default'}>{member.role}</Badge>
            <span className={`text-xs font-medium ${member.presence === 'home' ? 'text-green-600' : 'text-slate-400'}`}>
              {member.presence === 'home' ? '● Home' : '○ Away'}
            </span>
          </div>
        </div>
      </div>

      {todayEvents.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Today</p>
          <ul className="flex flex-col gap-1">
            {todayEvents.map(e => (
              <li key={e.id} className="text-sm text-slate-700 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400 flex-shrink-0" />
                {e.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      {pendingTasks.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Tasks</p>
          <ul className="flex flex-col gap-1">
            {pendingTasks.slice(0, 3).map(t => (
              <li key={t.id} className="text-sm text-slate-700 flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded border border-slate-300 flex-shrink-0" />
                {t.title}
              </li>
            ))}
            {pendingTasks.length > 3 && <li className="text-xs text-slate-400">+{pendingTasks.length - 3} more</li>}
          </ul>
        </div>
      )}

      {!todayEvents.length && !pendingTasks.length && (
        <p className="text-sm text-slate-400">Nothing on the schedule today.</p>
      )}
    </div>
  );
}

export default function FamilyPage() {
  const { data: users, loading } = useSWR('/users', fetcher);
  const { user: me } = useAuth();

  if (loading || !users) return <PageSpinner />;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {me?.role === 'admin' && (
        <div className="mb-4 flex justify-end">
          <a href="/settings" className="text-sm text-primary-600 hover:underline font-medium">⚙ Manage members</a>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map(u => <MemberCard key={u.id} member={u} />)}
      </div>
    </div>
  );
}

import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { fetcher, api } from '../api/client.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { WeatherWidget } from '../components/weather/WeatherWidget.jsx';
import { PresenceGrid } from '../components/presence/PresenceGrid.jsx';
import { format, isToday, isTomorrow, parseISO } from 'date-fns';

function friendlyDate(iso) {
  const d = parseISO(iso);
  if (isToday(d)) return 'Today';
  if (isTomorrow(d)) return 'Tomorrow';
  return format(d, 'EEE, MMM d');
}

function TodayCard() {
  const today = new Date();
  const start = today.toISOString().slice(0, 10) + 'T00:00:00.000Z';
  const end   = today.toISOString().slice(0, 10) + 'T23:59:59.999Z';
  const { data: events } = useSWR(`/events?start=${start}&end=${end}`, fetcher);

  return (
    <Card>
      <CardHeader icon="🗓️" title={format(today, 'EEEE, MMMM d')} action={<Link to="/calendar" className="text-xs text-primary-600 font-medium hover:underline">Add event</Link>} />
      <div className="px-4 pb-4">
        {!events?.length ? (
          <p className="text-sm text-slate-400">Nothing scheduled today — enjoy the free day!</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {events.slice(0, 5).map(ev => (
              <li key={ev.id} className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: ev.user_color || '#6366f1' }} />
                <span className="flex-1 truncate text-slate-700">{ev.title}</span>
                <span className="text-xs text-slate-400 flex-shrink-0">
                  {ev.all_day ? 'All day' : format(parseISO(ev.start_time), 'h:mm a')}
                </span>
              </li>
            ))}
            {events.length > 5 && <li className="text-xs text-slate-400">+{events.length - 5} more</li>}
          </ul>
        )}
      </div>
    </Card>
  );
}

function TasksDueCard() {
  const today = new Date().toISOString().slice(0, 10);
  const { data: tasks, mutate } = useSWR('/tasks', fetcher);
  const due = (tasks || []).filter(t => !t.completed && t.due_date && t.due_date.slice(0, 10) <= today);

  async function toggle(task) {
    await api.patch(`/tasks/${task.id}`, { completed: 1 });
    mutate();
  }

  return (
    <Card>
      <CardHeader icon="✅" title="Tasks Due" action={<Link to="/tasks" className="text-xs text-primary-600 font-medium hover:underline">See all</Link>} />
      <div className="px-4 pb-4">
        {!due.length ? (
          <p className="text-sm text-slate-400">No tasks due today — you're all caught up!</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {due.slice(0, 5).map(t => (
              <li key={t.id} className="flex items-center gap-3">
                <button
                  onClick={() => toggle(t)}
                  className="w-5 h-5 rounded border-2 border-slate-300 flex-shrink-0 hover:border-primary-500 transition-colors flex items-center justify-center"
                  aria-label={`Mark "${t.title}" complete`}
                />
                <span className="flex-1 text-sm text-slate-700 truncate">{t.title}</span>
                {t.user_color && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: t.user_color }} />}
              </li>
            ))}
            {due.length > 5 && <li className="text-xs text-slate-400">+{due.length - 5} more</li>}
          </ul>
        )}
      </div>
    </Card>
  );
}

function BoardCard() {
  const { data: announcements } = useSWR('/announcements', fetcher);
  const pinned = (announcements || []).filter(a => a.pinned).slice(0, 2);
  const recent = (announcements || []).filter(a => !a.pinned).slice(0, 2);
  const shown = [...pinned, ...recent].slice(0, 2);

  const noteColors = { yellow: 'bg-yellow-50 border-yellow-200', blue: 'bg-blue-50 border-blue-200', green: 'bg-green-50 border-green-200', pink: 'bg-pink-50 border-pink-200', purple: 'bg-purple-50 border-purple-200' };

  return (
    <Card>
      <CardHeader icon="📌" title="Board" action={<Link to="/board" className="text-xs text-primary-600 font-medium hover:underline">See board</Link>} />
      <div className="px-4 pb-4 flex flex-col gap-2">
        {!shown.length ? (
          <p className="text-sm text-slate-400">Nothing pinned yet. Head to the Board to add a note.</p>
        ) : shown.map(a => (
          <div key={a.id} className={`rounded-xl border p-3 ${noteColors[a.color] || noteColors.yellow}`}>
            <p className="text-sm font-semibold text-slate-800 flex items-center gap-1">
              {a.pinned && <span>📌</span>} {a.title}
            </p>
            {a.body && <p className="text-xs text-slate-600 mt-1 line-clamp-2">{a.body}</p>}
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <div className="p-4 md:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 max-w-6xl mx-auto">
        <TodayCard />
        <Card><CardHeader icon="🌤️" title="Weather" /><WeatherWidget /></Card>
        <TasksDueCard />
        <Card><CardHeader icon="👥" title="Who's Home" /><PresenceGrid /></Card>
        <BoardCard />
      </div>
    </div>
  );
}

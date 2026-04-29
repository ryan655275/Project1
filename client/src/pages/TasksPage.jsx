import { useState, useRef } from 'react';
import useSWR from 'swr';
import { fetcher, api } from '../api/client.js';

import { useTaskLists, useTasks } from '../hooks/useTasks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button, IconButton } from '../components/ui/Button.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Input, Textarea, Select } from '../components/ui/Input.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { PhotoUpload } from '../components/ui/PhotoUpload.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';
import { format, isToday, isTomorrow, isPast, parseISO } from 'date-fns';

const PRIORITY_COLORS = { low: 'default', normal: 'default', high: 'warning', urgent: 'danger' };

function friendlyDue(iso) {
  if (!iso) return null;
  const d = parseISO(iso);
  if (isToday(d)) return { label: 'Today', cls: 'text-amber-600 bg-amber-50' };
  if (isTomorrow(d)) return { label: 'Tomorrow', cls: 'text-blue-600 bg-blue-50' };
  if (isPast(d)) return { label: format(d, 'MMM d'), cls: 'text-red-600 bg-red-50' };
  return { label: format(d, 'MMM d'), cls: 'text-slate-500 bg-slate-100' };
}

function DueDatePicker({ value, onChange }) {
  const today = new Date();
  const fmt = d => d.toISOString().slice(0, 10);
  const nextDay = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };
  const nextWeekend = () => {
    const d = new Date(today);
    const day = d.getDay();
    d.setDate(d.getDate() + ((6 - day + 7) % 7 || 7));
    return fmt(d);
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-slate-700">Due date</label>
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Today',        val: fmt(today)    },
          { label: 'Tomorrow',     val: nextDay(1)    },
          { label: 'This weekend', val: nextWeekend() },
          { label: 'Next week',    val: nextDay(7)    },
        ].map(opt => (
          <button
            key={opt.label}
            type="button"
            onClick={() => onChange(opt.val)}
            className={`px-3 py-1.5 rounded-xl text-sm border transition-colors ${value === opt.val ? 'bg-primary-500 text-white border-primary-500' : 'bg-white text-slate-600 border-slate-300 hover:border-primary-400'}`}
          >
            {opt.label}
          </button>
        ))}
        {value && <button type="button" onClick={() => onChange('')} className="px-3 py-1.5 rounded-xl text-sm border border-slate-300 text-red-500 hover:bg-red-50">Clear</button>}
      </div>
      <input type="date" value={value || ''} onChange={e => onChange(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-400" />
    </div>
  );
}

function AssigneePicker({ users, value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-slate-700">Who's it for?</label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange('')}
          className={`px-3 py-1.5 rounded-xl text-sm border transition-colors ${!value ? 'bg-primary-500 text-white border-primary-500' : 'bg-white text-slate-600 border-slate-300 hover:border-primary-400'}`}
        >
          Anyone
        </button>
        {(users || []).map(u => (
          <button
            key={u.id}
            type="button"
            onClick={() => onChange(String(u.id))}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm border transition-colors ${String(value) === String(u.id) ? 'border-2' : 'border-slate-300 hover:border-primary-400'}`}
            style={String(value) === String(u.id) ? { borderColor: u.color, backgroundColor: u.color + '20' } : {}}
          >
            <Avatar user={u} size="sm" />
            {u.name.split(' ')[0]}
          </button>
        ))}
      </div>
    </div>
  );
}

function TaskDetailModal({ task, users, open, onClose, onUpdate, onDelete, onUploadPhoto, onRemovePhoto }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useState(() => { if (task) setForm({ title: task.title, description: task.description || '', user_id: String(task.user_id || ''), due_date: task.due_date || '', priority: task.priority || 'normal' }); });

  if (!task || !form) return null;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    try {
      await onUpdate(task.id, { ...form, user_id: form.user_id || null });
      onClose();
    } finally { setSaving(false); }
  }

  async function del() {
    if (!confirm(`Delete "${task.title}"?`)) return;
    await onDelete(task.id);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Task details"
      footer={
        <>
          <Button variant="danger" onClick={del}>Delete</Button>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Title" value={form.title} onChange={e => set('title', e.target.value)} />
        <Textarea label="Description (optional)" value={form.description} onChange={e => set('description', e.target.value)} placeholder="Add more details…" />
        <AssigneePicker users={users} value={form.user_id} onChange={v => set('user_id', v)} />
        <DueDatePicker value={form.due_date} onChange={v => set('due_date', v)} />
        <Select label="Priority" value={form.priority} onChange={e => set('priority', e.target.value)}>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </Select>
        <PhotoUpload
          currentUrl={task.photo_path ? `/uploads/${task.photo_path}` : null}
          onUpload={file => onUploadPhoto(task.id, file)}
          onRemove={() => onRemovePhoto(task.id)}
        />
      </div>
    </Modal>
  );
}

function TaskRow({ task, users, onToggle, onSelect }) {
  const due = friendlyDue(task.due_date);
  const assignee = users?.find(u => u.id === task.user_id);

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors group cursor-pointer ${task.completed ? 'opacity-50' : ''}`}
      onClick={() => onSelect(task)}
    >
      <button
        onClick={e => { e.stopPropagation(); onToggle(task); }}
        className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors min-touch ${task.completed ? 'bg-primary-500 border-primary-500 text-white' : 'border-slate-300 hover:border-primary-500'}`}
        aria-label={`Mark "${task.title}" ${task.completed ? 'incomplete' : 'complete'}`}
      >
        {task.completed && <span className="text-xs">✓</span>}
      </button>
      <span className={`flex-1 text-sm text-slate-800 truncate ${task.completed ? 'line-through' : ''}`}>{task.title}</span>
      {task.photo_path && <span className="text-xs">📷</span>}
      {task.priority !== 'normal' && task.priority !== 'low' && (
        <Badge variant={PRIORITY_COLORS[task.priority]}>{task.priority}</Badge>
      )}
      {due && <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${due.cls}`}>{due.label}</span>}
      {assignee && <Avatar user={assignee} size="sm" />}
    </div>
  );
}

function TaskList({ listId, users, filterUserId }) {
  const { tasks, loading, createTask, updateTask, deleteTask, uploadPhoto, mutate } = useTasks(listId);
  const [newTitle, setNewTitle] = useState('');
  const [selected, setSelected] = useState(null);
  const inputRef = useRef(null);

  const filtered = filterUserId ? tasks.filter(t => String(t.user_id) === filterUserId) : tasks;
  const active = filtered.filter(t => !t.completed);
  const done = filtered.filter(t => t.completed);
  const [showDone, setShowDone] = useState(false);

  async function addTask(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await createTask({ list_id: listId, title: newTitle.trim() });
    setNewTitle('');
    inputRef.current?.focus();
  }

  async function toggle(task) {
    await updateTask(task.id, { completed: task.completed ? 0 : 1 });
  }

  async function removePhoto(id) {
    await api.delete(`/tasks/${id}/photo`);
    mutate();
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="flex flex-col">
      {active.map(t => (
        <TaskRow key={t.id} task={t} users={users} onToggle={toggle} onSelect={setSelected} />
      ))}

      {!active.length && (
        <div className="px-4 py-8 text-center text-slate-400">
          <p className="text-2xl mb-2">🎉</p>
          <p className="text-sm">Nothing to do here! Add a task below.</p>
        </div>
      )}

      {/* Inline add */}
      <form onSubmit={addTask} className="flex items-center gap-2 px-4 py-3 border-t border-slate-100 mt-1">
        <span className="text-slate-300 text-lg">+</span>
        <input
          ref={inputRef}
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="Add a task…"
          className="flex-1 text-sm text-slate-700 placeholder-slate-400 bg-transparent focus:outline-none"
        />
        {newTitle.trim() && (
          <button type="submit" className="text-xs text-primary-600 font-medium hover:underline">Add</button>
        )}
      </form>

      {done.length > 0 && (
        <div className="border-t border-slate-100 mt-1">
          <button
            onClick={() => setShowDone(v => !v)}
            className="flex items-center gap-2 px-4 py-2 text-sm text-slate-500 hover:text-slate-700 w-full"
          >
            <span>{showDone ? '▾' : '▸'}</span>
            {done.length} completed
          </button>
          {showDone && done.map(t => (
            <TaskRow key={t.id} task={t} users={users} onToggle={toggle} onSelect={setSelected} />
          ))}
        </div>
      )}

      {selected && (
        <TaskDetailModal
          open={!!selected}
          task={selected}
          users={users}
          onClose={() => setSelected(null)}
          onUpdate={async (id, body) => { await updateTask(id, body); setSelected(null); }}
          onDelete={async (id) => { await deleteTask(id); setSelected(null); }}
          onUploadPhoto={uploadPhoto}
          onRemovePhoto={removePhoto}
        />
      )}
    </div>
  );
}

export default function TasksPage() {
  const { lists, loading: listsLoading, createList } = useTaskLists();
  const { data: users } = useSWR('/users', fetcher);
  const { user: me } = useAuth();
  const [activeList, setActiveList] = useState(null);
  const [filterUser, setFilterUser] = useState('');
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');

  const currentListId = activeList ?? lists[0]?.id;

  async function handleAddList(e) {
    e.preventDefault();
    if (!newListName.trim()) return;
    await createList(newListName.trim());
    setNewListName('');
    setAddingList(false);
  }

  if (listsLoading) return <PageSpinner />;

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full">
      {/* List tabs */}
      <div className="flex items-center gap-1 px-4 pt-4 pb-0 overflow-x-auto border-b border-slate-200 bg-white">
        {lists.map(l => (
          <button
            key={l.id}
            onClick={() => setActiveList(l.id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${currentListId === l.id ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            {l.name}
          </button>
        ))}
        {me?.role === 'admin' && (
          addingList ? (
            <form onSubmit={handleAddList} className="flex items-center gap-1 ml-1">
              <input autoFocus value={newListName} onChange={e => setNewListName(e.target.value)} placeholder="List name" className="text-sm px-2 py-1 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500 w-28" />
              <button type="submit" className="text-xs text-primary-600 font-medium px-2 py-1">Add</button>
              <button type="button" onClick={() => setAddingList(false)} className="text-xs text-slate-400 px-1">✕</button>
            </form>
          ) : (
            <button onClick={() => setAddingList(true)} className="px-3 py-2.5 text-sm text-slate-400 hover:text-primary-600 whitespace-nowrap border-b-2 border-transparent">+ New list</button>
          )
        )}
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-slate-100 overflow-x-auto">
        <button
          onClick={() => setFilterUser('')}
          className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${!filterUser ? 'bg-primary-500 text-white border-primary-500' : 'border-slate-300 text-slate-600 hover:border-primary-400'}`}
        >
          All
        </button>
        <button
          onClick={() => setFilterUser(String(me?.id))}
          className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${filterUser === String(me?.id) ? 'bg-primary-500 text-white border-primary-500' : 'border-slate-300 text-slate-600 hover:border-primary-400'}`}
        >
          Mine
        </button>
        {(users || []).filter(u => u.id !== me?.id).map(u => (
          <button
            key={u.id}
            onClick={() => setFilterUser(String(u.id))}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${filterUser === String(u.id) ? 'text-white border-transparent' : 'border-slate-300 text-slate-600 hover:border-primary-400'}`}
            style={filterUser === String(u.id) ? { backgroundColor: u.color, borderColor: u.color } : {}}
          >
            {u.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto bg-white">
        {currentListId && (
          <TaskList
            key={currentListId}
            listId={currentListId}
            users={users}
            filterUserId={filterUser}
          />
        )}
      </div>
    </div>
  );
}

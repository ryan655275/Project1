import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { fetcher, api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';

const MEMBER_COLORS = ['#6366f1','#ec4899','#f59e0b','#10b981','#3b82f6','#8b5cf6','#ef4444','#14b8a6'];

function FamilySettings({ settings, onSave }) {
  const [form, setForm] = useState({ family_name: '', accent_color: '#6366f1' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (settings) setForm({ family_name: settings.family_name || '', accent_color: settings.accent_color || '#6366f1' });
  }, [settings]);

  async function save() {
    setSaving(true);
    try { await onSave(form); setMsg('Saved!'); setTimeout(() => setMsg(''), 2000); } finally { setSaving(false); }
  }

  return (
    <section>
      <h2 className="text-base font-semibold text-slate-800 mb-3">Your Family</h2>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-4">
        <Input label="Family name" value={form.family_name} onChange={e => setForm(f => ({ ...f, family_name: e.target.value }))} />
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1">Accent color</label>
          <input type="color" value={form.accent_color} onChange={e => setForm(f => ({ ...f, accent_color: e.target.value }))} className="w-10 h-10 rounded-xl cursor-pointer border border-slate-300" />
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
          {msg && <span className="text-sm text-green-600">{msg}</span>}
        </div>
      </div>
    </section>
  );
}

function WeatherSettings({ settings, onSave }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saved, setSaved] = useState(false);

  async function search() {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`);
      setResults(await res.json());
    } finally { setSearching(false); }
  }

  async function pick(r) {
    await onSave({ weather_lat: r.lat, weather_lon: r.lon, weather_location_name: r.display_name.split(',')[0] });
    setResults([]);
    setQuery('');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <section>
      <h2 className="text-base font-semibold text-slate-800 mb-3">Weather</h2>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
        {settings?.weather_location_name && (
          <p className="text-sm text-slate-600">Current location: <strong>{settings.weather_location_name}</strong></p>
        )}
        <div className="flex gap-2">
          <Input placeholder="Search for a city…" value={query} onChange={e => setQuery(e.target.value)} className="flex-1" />
          <Button onClick={search} disabled={searching}>{searching ? '…' : 'Search'}</Button>
        </div>
        {results.length > 0 && (
          <ul className="rounded-xl border border-slate-200 overflow-hidden">
            {results.map((r, i) => (
              <li key={i}>
                <button onClick={() => pick(r)} className="w-full text-left px-4 py-3 text-sm hover:bg-primary-50 border-b last:border-0 border-slate-100 text-slate-700">
                  {r.display_name}
                </button>
              </li>
            ))}
          </ul>
        )}
        {saved && <p className="text-sm text-green-600">Location saved!</p>}
      </div>
    </section>
  );
}

function MemberModal({ member, onClose, onSave, onDelete, onResetPassword }) {
  const isEdit = !!member?.id;
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member', color: MEMBER_COLORS[0] });
  const [saving, setSaving] = useState(false);
  const [resetPw, setResetPw] = useState('');

  useEffect(() => {
    if (member?.id) setForm({ name: member.name, email: member.email, password: '', role: member.role, color: member.color || MEMBER_COLORS[0] });
    else setForm({ name: '', email: '', password: '', role: 'member', color: MEMBER_COLORS[0] });
  }, [member]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function save() {
    setSaving(true);
    try { await onSave(form); onClose(); } finally { setSaving(false); }
  }

  async function del() {
    if (!confirm(`Remove ${member.name} from the family?`)) return;
    await onDelete(member.id);
    onClose();
  }

  async function resetPassword() {
    if (!resetPw || resetPw.length < 6) return;
    await onResetPassword(member.id, resetPw);
    setResetPw('');
    alert('Password updated!');
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Edit ${member.name}` : 'Add family member'}
      footer={
        <>
          {isEdit && <Button variant="danger" onClick={del}>Remove</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving || !form.name || !form.email || (!isEdit && !form.password)}>
            {saving ? 'Saving…' : isEdit ? 'Save' : 'Add member'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Full name" value={form.name} onChange={e => set('name', e.target.value)} required />
        <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} required />
        {!isEdit && <Input label="Temporary password" type="password" value={form.password} onChange={e => set('password', e.target.value)} required />}
        <Select label="Role" value={form.role} onChange={e => set('role', e.target.value)}>
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </Select>
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-2">Color</label>
          <div className="flex flex-wrap gap-2">
            {MEMBER_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => set('color', c)}
                className={`w-8 h-8 rounded-full border-2 transition-all ${form.color === c ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
                aria-label={c}
              />
            ))}
          </div>
        </div>
        {isEdit && (
          <div className="border-t border-slate-100 pt-4">
            <p className="text-sm font-medium text-slate-700 mb-2">Reset password</p>
            <div className="flex gap-2">
              <Input type="password" placeholder="New password (min 6 chars)" value={resetPw} onChange={e => setResetPw(e.target.value)} className="flex-1" />
              <Button variant="secondary" onClick={resetPassword} disabled={!resetPw || resetPw.length < 6}>Reset</Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function MembersSettings({ users, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [addOpen, setAddOpen] = useState(false);

  async function save(form) {
    if (editing?.id) {
      await api.patch(`/users/${editing.id}`, { name: form.name, email: form.email, role: form.role, color: form.color });
    } else {
      await api.post('/users', form);
    }
    onRefresh();
  }

  async function del(id) {
    await api.delete(`/users/${id}`);
    onRefresh();
  }

  async function resetPw(id, pw) {
    await api.post(`/users/${id}/reset-password`, { new_password: pw });
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-slate-800">Family Members</h2>
        <Button size="sm" onClick={() => { setEditing(null); setAddOpen(true); }}>+ Add member</Button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {(users || []).map((u, i) => (
          <div key={u.id} className={`flex items-center gap-3 px-5 py-3.5 ${i > 0 ? 'border-t border-slate-100' : ''}`}>
            <Avatar user={u} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">{u.name}</p>
              <p className="text-xs text-slate-400 truncate">{u.email}</p>
            </div>
            <Badge variant={u.role === 'admin' ? 'admin' : 'default'}>{u.role}</Badge>
            <button onClick={() => { setEditing(u); setAddOpen(true); }} className="text-sm text-primary-600 hover:underline ml-2">Edit</button>
          </div>
        ))}
      </div>

      {addOpen && (
        <MemberModal
          member={editing}
          onClose={() => { setAddOpen(false); setEditing(null); }}
          onSave={save}
          onDelete={del}
          onResetPassword={resetPw}
        />
      )}
    </section>
  );
}

function CalDAVGuide() {
  return (
    <section>
      <h2 className="text-base font-semibold text-slate-800 mb-3">📱 iPhone Calendar Sync</h2>
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="text-sm text-slate-600 mb-4">Follow these steps on each iPhone to sync the Family Calendar to the native Calendar app (bidirectional).</p>
        <ol className="flex flex-col gap-4">
          {[
            'Open the iPhone <strong>Settings</strong> app.',
            'Scroll down and tap <strong>Calendar</strong>.',
            'Tap <strong>Accounts</strong> → <strong>Add Account</strong> → <strong>Other</strong>.',
            'Tap <strong>Add CalDAV Account</strong>.',
            'Fill in: <br/><strong>Server:</strong> your home PC\'s LAN IP address<br/><strong>Port:</strong> 5232<br/><strong>SSL:</strong> Off<br/><strong>Username / Password:</strong> your Family Dashboard login',
            'Tap <strong>Next</strong> then <strong>Save</strong>.',
            'Open <strong>Calendar</strong> — a new "Family Dashboard" calendar will appear and sync automatically.',
          ].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
              <p className="text-sm text-slate-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: step }} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function AccountSettings() {
  const [form, setForm] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setMsg(''); setErr('');
    if (form.new_password.length < 6) { setErr('New password must be at least 6 characters'); return; }
    setSaving(true);
    try {
      await api.post('/auth/change-password', form);
      setMsg('Password changed!');
      setForm({ current_password: '', new_password: '' });
    } catch (e) { setErr(e.message); }
    finally { setSaving(false); }
  }

  return (
    <section>
      <h2 className="text-base font-semibold text-slate-800 mb-3">Your Account</h2>
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-4">
        <Input label="Current password" type="password" value={form.current_password} onChange={e => setForm(f => ({ ...f, current_password: e.target.value }))} />
        <Input label="New password" type="password" value={form.new_password} onChange={e => setForm(f => ({ ...f, new_password: e.target.value }))} />
        {err && <p className="text-sm text-red-500">{err}</p>}
        {msg && <p className="text-sm text-green-600">{msg}</p>}
        <Button onClick={save} disabled={saving || !form.current_password || !form.new_password}>
          {saving ? 'Changing…' : 'Change password'}
        </Button>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { data: settings, mutate: mutateSets } = useSWR('/settings', fetcher);
  const { data: users, mutate: mutateUsers } = useSWR('/users', fetcher);
  const { user } = useAuth();

  if (!settings || !users) return <PageSpinner />;

  async function saveSettings(patch) {
    await api.patch('/settings', patch);
    mutateSets();
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto flex flex-col gap-6">
      <FamilySettings settings={settings} onSave={saveSettings} />
      <WeatherSettings settings={settings} onSave={saveSettings} />
      <MembersSettings users={users} onRefresh={mutateUsers} />
      <CalDAVGuide />
      <AccountSettings />
    </div>
  );
}

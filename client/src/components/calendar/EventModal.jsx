import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal.jsx';
import { Input, Textarea, Select } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';
import useSWR from 'swr';
import { fetcher } from '../../api/client.js';
import { format } from 'date-fns';

const EMPTY = { title: '', start_time: '', end_time: '', all_day: false, description: '', user_id: '' };

export function EventModal({ open, onClose, event, onCreate, onUpdate, onDelete }) {
  const { data: users } = useSWR('/users', fetcher);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (event?.id) {
      setForm({
        title: event.title || '',
        start_time: event.start_time ? event.start_time.slice(0, 16) : '',
        end_time: event.end_time ? event.end_time.slice(0, 16) : '',
        all_day: !!event.all_day,
        description: event.description || '',
        user_id: event.user_id || '',
      });
    } else if (event?.start) {
      setForm({ ...EMPTY, start_time: format(event.start, "yyyy-MM-dd'T'HH:mm") });
    } else {
      setForm(EMPTY);
    }
  }, [open, event]);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function save() {
    if (!form.title || !form.start_time) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        start_time: new Date(form.start_time).toISOString(),
        end_time: form.end_time ? new Date(form.end_time).toISOString() : null,
        user_id: form.user_id || null,
      };
      if (event?.id) await onUpdate(event.id, body);
      else await onCreate(body);
      onClose();
    } finally { setSaving(false); }
  }

  async function del() {
    if (!confirm('Delete this event?')) return;
    await onDelete(event.id);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={event?.id ? 'Edit Event' : 'New Event'}
      footer={
        <>
          {event?.id && <Button variant="danger" onClick={del}>Delete</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving || !form.title || !form.start_time}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Title" placeholder="Event name" value={form.title} onChange={e => set('title', e.target.value)} required />
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
          <input type="checkbox" checked={form.all_day} onChange={e => set('all_day', e.target.checked)} className="rounded" />
          All day
        </label>
        <Input label="Start" type={form.all_day ? 'date' : 'datetime-local'} value={form.start_time.slice(0, form.all_day ? 10 : 16)} onChange={e => set('start_time', e.target.value)} required />
        {!form.all_day && <Input label="End (optional)" type="datetime-local" value={form.end_time.slice(0, 16)} onChange={e => set('end_time', e.target.value)} />}
        <Select label="Who's it for?" value={form.user_id} onChange={e => set('user_id', e.target.value)}>
          <option value="">Everyone</option>
          {(users || []).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
        <Textarea label="Notes (optional)" placeholder="Any extra details…" value={form.description} onChange={e => set('description', e.target.value)} />
      </div>
    </Modal>
  );
}

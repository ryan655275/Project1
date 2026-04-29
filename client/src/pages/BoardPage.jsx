import { useState } from 'react';
import { useAnnouncements } from '../hooks/useAnnouncements.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Input, Textarea } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { PhotoUpload } from '../components/ui/PhotoUpload.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';
import { api } from '../api/client.js';
import { format, isPast, parseISO } from 'date-fns';

const NOTE_COLORS = [
  { key: 'yellow', bg: 'bg-yellow-100 border-yellow-300', dot: 'bg-yellow-400' },
  { key: 'blue',   bg: 'bg-blue-100   border-blue-300',   dot: 'bg-blue-400'   },
  { key: 'green',  bg: 'bg-green-100  border-green-300',  dot: 'bg-green-400'  },
  { key: 'pink',   bg: 'bg-pink-100   border-pink-300',   dot: 'bg-pink-400'   },
  { key: 'purple', bg: 'bg-purple-100 border-purple-300', dot: 'bg-purple-400' },
];
const colorMap = Object.fromEntries(NOTE_COLORS.map(c => [c.key, c]));

const EMPTY_FORM = { title: '', body: '', color: 'yellow', pinned: false, expires_at: '' };

function NoteModal({ open, onClose, note, onCreate, onUpdate, onDelete, onUploadPhoto, onRemovePhoto }) {
  const [form, setForm] = useState(note || EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useState(() => { setForm(note ? { title: note.title, body: note.body || '', color: note.color, pinned: !!note.pinned, expires_at: note.expires_at || '' } : EMPTY_FORM); });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function save() {
    if (!form.title) return;
    setSaving(true);
    try {
      if (note?.id) await onUpdate(note.id, form);
      else await onCreate(form);
      onClose();
    } finally { setSaving(false); }
  }

  async function del() {
    if (!confirm(`Delete "${note.title}"?`)) return;
    await onDelete(note.id);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={note?.id ? 'Edit note' : 'Add a note'}
      footer={
        <>
          {note?.id && <Button variant="danger" onClick={del}>Delete</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving || !form.title}>{saving ? 'Saving…' : 'Save'}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Title" placeholder="What's the note about?" value={form.title} onChange={e => set('title', e.target.value)} required />
        <Textarea label="Details (optional)" placeholder="More info…" value={form.body} onChange={e => set('body', e.target.value)} />

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Color</label>
          <div className="flex gap-2">
            {NOTE_COLORS.map(c => (
              <button
                key={c.key}
                type="button"
                onClick={() => set('color', c.key)}
                className={`w-8 h-8 rounded-full ${c.dot} border-2 transition-all ${form.color === c.key ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                aria-label={c.key}
              />
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
          <input type="checkbox" checked={form.pinned} onChange={e => set('pinned', e.target.checked)} className="rounded" />
          📌 Pin to top
        </label>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Remind until (optional)</label>
          <input
            type="date"
            value={form.expires_at}
            onChange={e => set('expires_at', e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {note?.id && (
          <PhotoUpload
            currentUrl={note.photo_path ? `/uploads/${note.photo_path}` : null}
            onUpload={file => onUploadPhoto(note.id, file)}
            onRemove={() => onRemovePhoto(note.id)}
          />
        )}
      </div>
    </Modal>
  );
}

function StickyNote({ ann, onEdit }) {
  const color = colorMap[ann.color] || colorMap.yellow;
  const expired = ann.expires_at && isPast(parseISO(ann.expires_at + 'T23:59:59'));

  return (
    <div
      onClick={() => onEdit(ann)}
      className={`rounded-2xl border-2 p-4 cursor-pointer hover:shadow-md transition-shadow ${color.bg} ${expired ? 'opacity-50' : ''}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-slate-800 text-sm leading-snug flex-1">{ann.pinned && '📌 '}{ann.title}</p>
        {expired && <span className="text-xs bg-slate-200 text-slate-500 px-2 py-0.5 rounded-full flex-shrink-0">Expired</span>}
      </div>
      {ann.body && <p className="text-sm text-slate-600 leading-relaxed line-clamp-4">{ann.body}</p>}
      {ann.photo_path && (
        <img src={`/uploads/${ann.photo_path}`} alt="Note attachment" className="mt-3 w-full rounded-xl object-cover max-h-40" />
      )}
      <div className="flex items-center justify-between mt-3">
        <span className="text-xs text-slate-400">{ann.user_name}</span>
        {ann.expires_at && <span className="text-xs text-slate-400">Until {format(parseISO(ann.expires_at), 'MMM d')}</span>}
      </div>
    </div>
  );
}

export default function BoardPage() {
  const { announcements, loading, create, update, remove, uploadPhoto } = useAnnouncements();
  const { user } = useAuth();
  const [modal, setModal] = useState({ open: false, note: null });

  async function removePhoto(id) {
    await api.delete(`/announcements/${id}/photo`);
  }

  if (loading) return <PageSpinner />;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {/* Masonry grid */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
        {/* Add note card — always first */}
        <div
          onClick={() => setModal({ open: true, note: null })}
          className="break-inside-avoid rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center text-slate-400 cursor-pointer hover:border-primary-400 hover:text-primary-500 transition-colors"
        >
          <p className="text-3xl mb-2">+</p>
          <p className="text-sm font-medium">Add a note</p>
        </div>

        {announcements.map(ann => (
          <div key={ann.id} className="break-inside-avoid mb-4">
            <StickyNote ann={ann} onEdit={note => setModal({ open: true, note })} />
          </div>
        ))}

        {!announcements.length && (
          <p className="text-sm text-slate-400 text-center py-8 col-span-full">
            The board is empty — add your first note!
          </p>
        )}
      </div>

      <NoteModal
        open={modal.open}
        note={modal.note}
        onClose={() => setModal({ open: false, note: null })}
        onCreate={create}
        onUpdate={update}
        onDelete={remove}
        onUploadPhoto={uploadPhoto}
        onRemovePhoto={removePhoto}
      />
    </div>
  );
}

import { useRef, useState } from 'react';

export function PhotoUpload({ currentUrl, onUpload, onRemove, label = 'Add photo' }) {
  const inputRef = useRef(null);
  const [previewing, setPreviewing] = useState(null);

  function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewing(URL.createObjectURL(file));
    onUpload(file);
    e.target.value = '';
  }

  const displayUrl = previewing || currentUrl;

  return (
    <div className="flex flex-col gap-2">
      {displayUrl && (
        <div className="relative w-full rounded-xl overflow-hidden bg-slate-100 aspect-video">
          <img src={displayUrl} alt="Attachment" className="w-full h-full object-cover" />
          {onRemove && (
            <button
              type="button"
              onClick={() => { setPreviewing(null); onRemove(); }}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center text-sm hover:bg-black/80"
            >
              ✕
            </button>
          )}
        </div>
      )}
      {!displayUrl && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full border-2 border-dashed border-slate-300 rounded-xl py-6 text-sm text-slate-500 hover:border-primary-400 hover:text-primary-500 transition-colors flex flex-col items-center gap-1"
        >
          <span className="text-2xl">📷</span>
          <span>{label}</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />
    </div>
  );
}

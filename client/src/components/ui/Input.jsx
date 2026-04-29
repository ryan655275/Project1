import clsx from 'clsx';

export function Input({ label, error, className = '', ...props }) {
  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <input
        className={clsx(
          'w-full px-3.5 py-2.5 rounded-xl border text-slate-800 placeholder-slate-400 bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500',
          error ? 'border-red-400' : 'border-slate-300 focus:border-primary-400'
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, className = '', ...props }) {
  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <textarea
        rows={3}
        className={clsx(
          'w-full px-3.5 py-2.5 rounded-xl border text-slate-800 placeholder-slate-400 bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none',
          error ? 'border-red-400' : 'border-slate-300 focus:border-primary-400'
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <select
        className={clsx(
          'w-full px-3.5 py-2.5 rounded-xl border text-slate-800 bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500',
          error ? 'border-red-400' : 'border-slate-300 focus:border-primary-400'
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

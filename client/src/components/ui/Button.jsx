import clsx from 'clsx';

export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-colors min-touch focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700',
    secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300',
    danger:  'bg-red-500 text-white hover:bg-red-600 active:bg-red-700',
    ghost:   'text-slate-600 hover:bg-slate-100 active:bg-slate-200',
  };
  const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2.5 text-sm', lg: 'px-5 py-3 text-base' };

  return (
    <button className={clsx(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}

export function IconButton({ children, label, className = '', ...props }) {
  return (
    <button
      aria-label={label}
      className={`min-touch flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function FAB({ children, onClick, label, className = '' }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`fixed bottom-6 right-6 z-30 w-14 h-14 rounded-full bg-primary-500 text-white shadow-lg hover:bg-primary-600 active:bg-primary-700 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${className}`}
    >
      {children}
    </button>
  );
}

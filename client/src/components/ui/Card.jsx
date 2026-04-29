import clsx from 'clsx';

export function Card({ children, className = '', onClick }) {
  const base = 'bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden';
  if (onClick) {
    return (
      <button onClick={onClick} className={clsx(base, 'w-full text-left cursor-pointer hover:shadow-md transition-shadow', className)}>
        {children}
      </button>
    );
  }
  return <div className={clsx(base, className)}>{children}</div>;
}

export function CardHeader({ title, action, icon }) {
  return (
    <div className="flex items-center justify-between px-4 pt-4 pb-2">
      <div className="flex items-center gap-2 font-semibold text-slate-700">
        {icon && <span className="text-lg">{icon}</span>}
        {title}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

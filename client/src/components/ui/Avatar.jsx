export function Avatar({ user, size = 'md', className = '' }) {
  const sizes = { sm: 'w-7 h-7 text-xs', md: 'w-9 h-9 text-sm', lg: 'w-12 h-12 text-base', xl: 'w-16 h-16 text-xl' };
  const initials = (user?.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  if (user?.avatar) {
    return (
      <img
        src={`/uploads/${user.avatar}`}
        alt={user.name}
        className={`${sizes[size]} rounded-full object-cover flex-shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0 ${className}`}
      style={{ backgroundColor: user?.color || '#6366f1' }}
    >
      {initials}
    </div>
  );
}

export function PresenceDot({ presence }) {
  const colors = { home: 'bg-green-400', away: 'bg-slate-300', unknown: 'bg-slate-300' };
  return (
    <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${colors[presence] || colors.unknown}`} />
  );
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'green',
}) {
  const accentClasses = {
    green: 'bg-green-50 text-brand',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    slate: 'bg-slate-100 text-slate-700',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="card p-5 flex items-start justify-between gap-4 hover:border-slate-300 transition-colors">
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-secondary uppercase tracking-wider truncate">
          {title}
        </p>
        <p className="text-2xl font-bold text-ink mt-2 tracking-tight">{value}</p>
        {subtitle && (
          <p className="text-xs text-ink-secondary mt-1 truncate">{subtitle}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            accentClasses[accent] || accentClasses.green
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}

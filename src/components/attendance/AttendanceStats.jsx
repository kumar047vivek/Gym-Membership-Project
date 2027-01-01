import { Flame, Trophy, CheckCircle2, XCircle, CalendarDays, Percent } from 'lucide-react';

export default function AttendanceStats({ stats = {} }) {
  const {
    totalVisits = 0,
    eligibleDays = 0,
    missedDays = 0,
    currentStreak = 0,
    longestStreak = 0,
    consistencyPercentage = 0,
  } = stats;

  const cards = [
    {
      label: 'Total Visits',
      value: totalVisits,
      icon: CheckCircle2,
      color: 'bg-green-50 text-brand',
    },
    {
      label: 'Eligible Days',
      value: eligibleDays,
      icon: CalendarDays,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Missed Days',
      value: missedDays,
      icon: XCircle,
      color: 'bg-red-50 text-red-600',
    },
    {
      label: 'Current Streak',
      value: `${currentStreak} day${currentStreak === 1 ? '' : 's'}`,
      icon: Flame,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Longest Streak',
      value: `${longestStreak} day${longestStreak === 1 ? '' : 's'}`,
      icon: Trophy,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Consistency',
      value: `${Number(consistencyPercentage || 0).toFixed(0)}%`,
      icon: Percent,
      color: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="card p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                {card.label}
              </span>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.color}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold text-ink mt-2">{card.value}</p>
          </div>
        );
      })}
    </div>
  );
}

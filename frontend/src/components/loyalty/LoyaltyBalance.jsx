import { Award, CalendarCheck, RefreshCw, Share2, SlidersHorizontal } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

export default function LoyaltyBalance({ breakdown = {} }) {
  const {
    currentPoints = 0,
    visitPoints = 0,
    renewalPoints = 0,
    referralPoints = 0,
    adjustmentPoints = 0,
  } = breakdown;

  const items = [
    {
      label: 'Current Balance',
      value: formatNumber(currentPoints),
      icon: Award,
      color: 'bg-green-50 text-brand',
      highlight: true,
    },
    {
      label: 'From Visits',
      value: `+${formatNumber(visitPoints)}`,
      icon: CalendarCheck,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'From Renewals',
      value: `+${formatNumber(renewalPoints)}`,
      icon: RefreshCw,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'From Referrals',
      value: `+${formatNumber(referralPoints)}`,
      icon: Share2,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Manual Adjustments',
      value: `${adjustmentPoints > 0 ? '+' : ''}${formatNumber(adjustmentPoints)}`,
      icon: SlidersHorizontal,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={`card p-4 ${item.highlight ? 'border-brand/40 bg-green-50/30' : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                {item.label}
              </span>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.color}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className={`text-xl font-bold mt-2 ${item.highlight ? 'text-brand' : 'text-ink'}`}>
              {item.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}

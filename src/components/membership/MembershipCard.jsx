import { Calendar, IndianRupee, Users, Edit3, Power } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import Button from '../common/Button';

export default function MembershipCard({ plan, isAdmin = false, onEdit, onToggleStatus }) {
  return (
    <div
      className={`card p-6 flex flex-col h-full transition-colors ${
        plan.isActive ? 'hover:border-brand/50' : 'opacity-75 bg-slate-50/70'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">{plan.name}</h3>
          <span className={plan.isActive ? 'badge badge-active mt-1.5' : 'badge badge-cancelled mt-1.5'}>
            {plan.isActive ? 'Active Plan' : 'Inactive'}
          </span>
        </div>
        <div className="text-right">
          <div className="inline-flex items-baseline gap-0.5 text-2xl font-extrabold text-ink">
            <IndianRupee className="w-5 h-5 text-brand self-center" />
            {Number(plan.price).toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-ink-secondary">{plan.durationDays} days</p>
        </div>
      </div>

      <p className="text-sm text-ink-secondary mt-4 flex-1 leading-relaxed">
        {plan.description || 'Standard gym membership plan.'}
      </p>

      <div className="mt-5 pt-4 border-t border-line flex items-center justify-between text-xs text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />
          {plan.durationDays} day duration
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          {plan.membershipCount || 0} records
        </span>
      </div>

      <div className="mt-3 text-[11px] text-slate-400">
        {formatCurrency(plan.price / Math.max(1, plan.durationDays))} per day
      </div>

      {isAdmin && (
        <div className="mt-4 pt-3 border-t border-line flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={Edit3}
            className="flex-1"
            onClick={() => onEdit?.(plan)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant={plan.isActive ? 'ghost' : 'primary'}
            icon={Power}
            onClick={() => onToggleStatus?.(plan)}
          >
            {plan.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      )}
    </div>
  );
}

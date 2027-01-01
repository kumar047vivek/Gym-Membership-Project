import {
  UserPlus,
  RefreshCw,
  CalendarCheck,
  Award,
  Share2,
  Activity,
} from 'lucide-react';
import { formatDateTime } from '../../utils/dateUtils';
import EmptyState from '../common/EmptyState';

const ACTIVITY_META = {
  registration: { icon: UserPlus, color: 'bg-blue-50 text-blue-600' },
  renewal: { icon: RefreshCw, color: 'bg-indigo-50 text-indigo-600' },
  check_in: { icon: CalendarCheck, color: 'bg-green-50 text-brand' },
  loyalty: { icon: Award, color: 'bg-amber-50 text-amber-600' },
  referral: { icon: Share2, color: 'bg-purple-50 text-purple-600' },
};

export default function RecentActivities({ activities = [] }) {
  return (
    <div className="card overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-line">
        <h3 className="text-base font-semibold text-ink">Recent Activities</h3>
        <p className="text-xs text-ink-secondary mt-0.5">
          Latest gym events across registrations, renewals, check-ins, and rewards
        </p>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity"
          description="Activity will appear here as staff manage members and check-ins."
        />
      ) : (
        <ul className="divide-y divide-line max-h-[420px] overflow-y-auto">
          {activities.map((item) => {
            const meta = ACTIVITY_META[item.type] || {
              icon: Activity,
              color: 'bg-slate-100 text-slate-600',
            };
            const Icon = meta.icon;
            return (
              <li
                key={item.id}
                className="px-5 py-3.5 flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors"
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {formatDateTime(item.timestamp)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

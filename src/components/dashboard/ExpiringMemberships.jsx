import { Link } from 'react-router-dom';
import { Clock, RefreshCw } from 'lucide-react';
import { formatDate } from '../../utils/dateUtils';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';

export default function ExpiringMemberships({ members = [], onRenew }) {
  return (
    <div className="card overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line">
        <div>
          <h3 className="text-base font-semibold text-ink">Expiring Within 7 Days</h3>
          <p className="text-xs text-ink-secondary mt-0.5">
            Renewal reminders for upcoming expirations
          </p>
        </div>
        <Link
          to="/memberships"
          className="text-xs font-medium text-brand hover:text-brand-hover"
        >
          Manage all
        </Link>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No upcoming expirations"
          description="No active memberships are expiring in the next 7 days."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="table-header">Member</th>
                <th className="table-header">Phone</th>
                <th className="table-header">Plan</th>
                <th className="table-header">Expiry Date</th>
                <th className="table-header">Remaining</th>
                <th className="table-header text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="table-cell">
                    <Link
                      to={`/members/${member._id}`}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {member.name}
                    </Link>
                    <p className="text-xs text-ink-secondary">{member.memberCode}</p>
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {member.phone}
                  </td>
                  <td className="table-cell text-ink-secondary">
                    {member.membershipPlanId?.name || '—'}
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {formatDate(member.membershipExpiryDate)}
                  </td>
                  <td className="table-cell whitespace-nowrap">
                    <span className="badge badge-expiring">
                      {member.remainingDays === 0
                        ? 'Today'
                        : `${member.remainingDays} day${member.remainingDays === 1 ? '' : 's'}`}
                    </span>
                  </td>
                  <td className="table-cell text-right">
                    <Button
                      size="sm"
                      variant="primary"
                      icon={RefreshCw}
                      onClick={() => onRenew?.(member)}
                    >
                      Renew
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

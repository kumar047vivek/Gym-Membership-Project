import { Link } from 'react-router-dom';
import { ArrowRight, UserPlus } from 'lucide-react';
import { formatDate } from '../../utils/dateUtils';
import { getStatusBadge } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';

export default function RecentMembers({ members = [] }) {
  return (
    <div className="card overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-line">
        <div>
          <h3 className="text-base font-semibold text-ink">Recent Registrations</h3>
          <p className="text-xs text-ink-secondary mt-0.5">5 most recently registered members</p>
        </div>
        <Link
          to="/members"
          className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
        >
          View all <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No members yet"
          description="Register your first member to see recent signups here."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="table-header">Member</th>
                <th className="table-header">Plan</th>
                <th className="table-header">Status</th>
                <th className="table-header">Joined</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const badge = getStatusBadge(member.membershipStatus);
                return (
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
                    <td className="table-cell text-ink-secondary">
                      {member.membershipPlanId?.name || '—'}
                    </td>
                    <td className="table-cell">
                      <span className={badge.className}>{badge.label}</span>
                    </td>
                    <td className="table-cell text-ink-secondary whitespace-nowrap">
                      {formatDate(member.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

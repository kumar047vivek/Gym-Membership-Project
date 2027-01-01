import { Link } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { formatDate } from '../../utils/dateUtils';
import { formatCurrency, getStatusBadge } from '../../utils/formatters';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import Loader from '../common/Loader';

export default function MembershipTable({
  memberships = [],
  pagination,
  loading,
  onPageChange,
}) {
  if (loading) {
    return (
      <div className="card">
        <Loader label="Loading membership history..." />
      </div>
    );
  }

  if (memberships.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={CreditCard}
          title="No membership records"
          description="No membership assignments or renewals match your filters."
        />
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="table-header">Member</th>
              <th className="table-header">Plan (Snapshot)</th>
              <th className="table-header">Type</th>
              <th className="table-header">Price</th>
              <th className="table-header">Start Date</th>
              <th className="table-header">Expiry Date</th>
              <th className="table-header">Status</th>
              <th className="table-header">Recorded By</th>
            </tr>
          </thead>
          <tbody>
            {memberships.map((item) => {
              const member = item.memberId;
              const badge = getStatusBadge(item.derivedStatus || item.status);
              return (
                <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="table-cell">
                    {member ? (
                      <>
                        <Link
                          to={`/members/${member._id}`}
                          className="font-medium text-ink hover:text-brand"
                        >
                          {member.name}
                        </Link>
                        <p className="text-xs text-ink-secondary">{member.memberCode}</p>
                      </>
                    ) : (
                      <span className="text-ink-secondary">Removed Member</span>
                    )}
                  </td>
                  <td className="table-cell font-medium text-ink">
                    {item.planNameSnapshot}
                    <p className="text-xs font-normal text-ink-secondary">
                      {item.durationDaysSnapshot} days
                    </p>
                  </td>
                  <td className="table-cell">
                    <span
                      className={
                        item.transactionType === 'renewal' ? 'badge badge-info' : 'badge badge-neutral'
                      }
                    >
                      {item.transactionType === 'renewal' ? 'Renewal' : 'Initial'}
                    </span>
                  </td>
                  <td className="table-cell font-medium text-ink whitespace-nowrap">
                    {formatCurrency(item.price)}
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {formatDate(item.startDate)}
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {formatDate(item.expiryDate)}
                  </td>
                  <td className="table-cell">
                    <span className={badge.className}>{badge.label}</span>
                  </td>
                  <td className="table-cell text-ink-secondary">
                    {item.createdBy?.name || 'System'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pagination && (
        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}

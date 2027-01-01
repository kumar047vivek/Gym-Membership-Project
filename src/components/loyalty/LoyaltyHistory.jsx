import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import { formatDateTime } from '../../utils/dateUtils';
import { getLoyaltyTypeLabel } from '../../utils/formatters';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import Loader from '../common/Loader';

export default function LoyaltyHistory({
  transactions = [],
  pagination,
  loading,
  showMemberColumn = true,
  onPageChange,
}) {
  if (loading) {
    return (
      <div className="card">
        <Loader label="Loading loyalty transactions..." />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Award}
          title="No loyalty transactions yet"
          description="Points earned from visits, renewals, referrals, and manual adjustments will appear here."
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
              {showMemberColumn && <th className="table-header">Member</th>}
              <th className="table-header">Type</th>
              <th className="table-header">Points</th>
              <th className="table-header">Description</th>
              <th className="table-header">Recorded By</th>
              <th className="table-header">Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => {
              const typeBadge = getLoyaltyTypeLabel(tx.type);
              const isPositive = tx.points > 0;
              return (
                <tr key={tx._id} className="hover:bg-slate-50/70 transition-colors">
                  {showMemberColumn && (
                    <td className="table-cell">
                      {tx.memberId ? (
                        <>
                          <Link
                            to={`/members/${tx.memberId._id}`}
                            className="font-medium text-ink hover:text-brand"
                          >
                            {tx.memberId.name}
                          </Link>
                          <p className="text-xs text-ink-secondary">{tx.memberId.memberCode}</p>
                        </>
                      ) : (
                        <span className="text-ink-secondary">Removed Member</span>
                      )}
                    </td>
                  )}
                  <td className="table-cell">
                    <span className={typeBadge.className}>{typeBadge.label}</span>
                  </td>
                  <td className="table-cell whitespace-nowrap">
                    <span
                      className={`font-bold ${
                        isPositive ? 'text-green-700' : 'text-red-600'
                      }`}
                    >
                      {isPositive ? `+${tx.points}` : tx.points} pts
                    </span>
                  </td>
                  <td className="table-cell text-ink-secondary max-w-md">{tx.description}</td>
                  <td className="table-cell text-ink-secondary">
                    {tx.createdBy?.name || 'System'}
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap text-xs">
                    {formatDateTime(tx.createdAt)}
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

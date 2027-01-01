import { Link } from 'react-router-dom';
import { Share2, Eye } from 'lucide-react';
import { formatDate } from '../../utils/dateUtils';
import { getStatusBadge } from '../../utils/formatters';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import Loader from '../common/Loader';

export default function ReferralTable({
  referrals = [],
  pagination,
  loading,
  onPageChange,
  onViewDetails,
}) {
  if (loading) {
    return (
      <div className="card">
        <Loader label="Loading referrals..." />
      </div>
    );
  }

  if (referrals.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Share2}
          title="No referrals found"
          description="Referral relationships created during registration or manually will appear here."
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
              <th className="table-header">Referrer (Existing)</th>
              <th className="table-header">Referred Member (New)</th>
              <th className="table-header">Reward Points</th>
              <th className="table-header">Status</th>
              <th className="table-header">Date</th>
              <th className="table-header text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((ref) => {
              const badge = getStatusBadge(ref.status);
              return (
                <tr key={ref._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="table-cell">
                    {ref.referrerId ? (
                      <>
                        <Link
                          to={`/members/${ref.referrerId._id}`}
                          className="font-medium text-ink hover:text-brand"
                        >
                          {ref.referrerId.name}
                        </Link>
                        <p className="text-xs text-ink-secondary">{ref.referrerId.memberCode}</p>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="table-cell">
                    {ref.referredMemberId ? (
                      <>
                        <Link
                          to={`/members/${ref.referredMemberId._id}`}
                          className="font-medium text-ink hover:text-brand"
                        >
                          {ref.referredMemberId.name}
                        </Link>
                        <p className="text-xs text-ink-secondary">
                          {ref.referredMemberId.memberCode}
                        </p>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="table-cell font-semibold text-ink">
                    +{ref.rewardPoints} pts
                  </td>
                  <td className="table-cell">
                    <span className={badge.className}>{badge.label}</span>
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {formatDate(ref.rewardedAt || ref.createdAt)}
                  </td>
                  <td className="table-cell text-right">
                    <button
                      type="button"
                      onClick={() => onViewDetails?.(ref)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-secondary hover:bg-slate-100 hover:text-brand"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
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

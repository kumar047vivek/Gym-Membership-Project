import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2, Users } from 'lucide-react';
import { formatDate } from '../../utils/dateUtils';
import { formatNumber, getStatusBadge } from '../../utils/formatters';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import Loader from '../common/Loader';

export default function MemberTable({
  members = [],
  pagination,
  loading,
  isAdmin,
  onPageChange,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="card">
        <Loader label="Loading members..." />
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Users}
          title="No members found"
          description="Try adjusting your search or filter criteria, or register a new member."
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
              <th className="table-header">Member ID</th>
              <th className="table-header">Member Name</th>
              <th className="table-header">Phone</th>
              <th className="table-header">Membership Plan</th>
              <th className="table-header">Status</th>
              <th className="table-header">Expiry Date</th>
              <th className="table-header">Loyalty Points</th>
              <th className="table-header text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const badge = getStatusBadge(member.membershipStatus);
              return (
                <tr key={member._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="table-cell font-mono text-xs font-semibold text-ink-secondary whitespace-nowrap">
                    {member.memberCode}
                  </td>
                  <td className="table-cell">
                    <Link
                      to={`/members/${member._id}`}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {member.name}
                    </Link>
                    {member.email && (
                      <p className="text-xs text-ink-secondary">{member.email}</p>
                    )}
                  </td>
                  <td className="table-cell whitespace-nowrap text-ink-secondary">
                    {member.phone}
                  </td>
                  <td className="table-cell whitespace-nowrap">
                    {member.membershipPlanId?.name || '—'}
                  </td>
                  <td className="table-cell">
                    <span className={badge.className}>{badge.label}</span>
                  </td>
                  <td className="table-cell whitespace-nowrap text-ink-secondary">
                    {formatDate(member.membershipExpiryDate)}
                  </td>
                  <td className="table-cell whitespace-nowrap font-semibold text-ink">
                    {formatNumber(member.loyaltyPoints)} pts
                  </td>
                  <td className="table-cell text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/members/${member._id}`}
                        className="p-1.5 rounded-lg text-ink-secondary hover:bg-slate-100 hover:text-brand transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/members/${member._id}/edit`}
                        className="p-1.5 rounded-lg text-ink-secondary hover:bg-slate-100 hover:text-blue-600 transition-colors"
                        title="Edit member"
                      >
                        <Pencil className="w-4 h-4" />
                      </Link>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDelete?.(member)}
                          className="p-1.5 rounded-lg text-ink-secondary hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Delete member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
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

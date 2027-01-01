import { Link } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { formatDate, formatTime } from '../../utils/dateUtils';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import Loader from '../common/Loader';

export default function AttendanceTable({
  records = [],
  pagination,
  loading,
  onPageChange,
  emptyMessage = 'No attendance records found for the selected filter.',
}) {
  if (loading) {
    return (
      <div className="card">
        <Loader label="Loading attendance records..." />
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={CalendarCheck}
          title="No attendance records"
          description={emptyMessage}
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
              <th className="table-header">Phone</th>
              <th className="table-header">Plan</th>
              <th className="table-header">Date</th>
              <th className="table-header">Check-In Time</th>
              <th className="table-header">Recorded By</th>
              <th className="table-header text-right">Calendar</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec) => {
              const member = rec.memberId;
              return (
                <tr key={rec._id} className="hover:bg-slate-50/70 transition-colors">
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
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {member?.phone || '—'}
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {member?.membershipPlanId?.name || '—'}
                  </td>
                  <td className="table-cell text-ink-secondary whitespace-nowrap">
                    {formatDate(rec.checkInDate)}
                  </td>
                  <td className="table-cell font-medium text-ink whitespace-nowrap">
                    {formatTime(rec.checkInTime)}
                  </td>
                  <td className="table-cell text-ink-secondary">
                    {rec.checkedInBy?.name || '—'}
                  </td>
                  <td className="table-cell text-right whitespace-nowrap">
                    {member && (
                      <Link
                        to={`/members/${member._id}?tab=attendance`}
                        className="text-xs font-medium text-brand hover:underline"
                      >
                        View Calendar
                      </Link>
                    )}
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

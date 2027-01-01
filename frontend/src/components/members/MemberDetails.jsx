import { Link } from 'react-router-dom';
import { Award, Calendar, Mail, MapPin, Phone, Shield, UserCheck } from 'lucide-react';
import { formatDate } from '../../utils/dateUtils';
import { formatCurrency, formatNumber, formatSchedule, getStatusBadge } from '../../utils/formatters';

export default function MemberDetails({ member, membershipHistory = [] }) {
  if (!member) return null;

  const badge = getStatusBadge(member.membershipStatus);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Personal Info */}
        <div className="card p-5 lg:col-span-2 space-y-4">
          <h3 className="text-base font-semibold text-ink">Personal Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <InfoItem icon={Phone} label="Phone" value={member.phone} />
            <InfoItem icon={Mail} label="Email" value={member.email || 'Not provided'} />
            <InfoItem
              icon={Calendar}
              label="Date of Birth"
              value={member.dateOfBirth ? formatDate(member.dateOfBirth) : 'Not provided'}
            />
            <InfoItem
              icon={UserCheck}
              label="Gender"
              value={
                member.gender
                  ? member.gender.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                  : 'Not provided'
              }
            />
            <InfoItem
              icon={Shield}
              label="Emergency Contact"
              value={member.emergencyContact || 'Not provided'}
            />
            <InfoItem
              icon={Calendar}
              label="Registration Date"
              value={formatDate(member.createdAt)}
            />
            <div className="sm:col-span-2">
              <InfoItem icon={MapPin} label="Address" value={member.address || 'Not provided'} />
            </div>
          </div>
        </div>

        {/* Membership & Loyalty Snapshot */}
        <div className="card p-5 space-y-4">
          <h3 className="text-base font-semibold text-ink">Membership Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Status</span>
              <span className={badge.className}>{badge.label}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Current Plan</span>
              <span className="font-medium text-ink">{member.membershipPlanId?.name || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Start Date</span>
              <span className="font-medium text-ink">{formatDate(member.membershipStartDate)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Expiry Date</span>
              <span className="font-medium text-ink">{formatDate(member.membershipExpiryDate)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Remaining</span>
              <span className="font-medium text-ink">
                {member.remainingDays < 0
                  ? `Expired ${Math.abs(member.remainingDays)}d ago`
                  : `${member.remainingDays} days`}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Schedule</span>
              <span className="font-medium text-ink">{formatSchedule(member.attendanceSchedule)}</span>
            </div>
            <div className="pt-3 border-t border-line flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <Award className="w-4 h-4 text-brand" />
                Loyalty Points
              </span>
              <span className="text-lg font-bold text-brand">
                {formatNumber(member.loyaltyPoints)} pts
              </span>
            </div>
            {member.referredBy && (
              <div className="pt-3 border-t border-line flex items-center justify-between">
                <span className="text-ink-secondary">Referred By</span>
                <Link
                  to={`/members/${member.referredBy._id}`}
                  className="font-medium text-brand hover:underline"
                >
                  {member.referredBy.name}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Membership History */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h3 className="text-base font-semibold text-ink">Membership History</h3>
          <p className="text-xs text-ink-secondary mt-0.5">
            Historical plan snapshots are preserved when plan prices or durations change
          </p>
        </div>
        {membershipHistory.length === 0 ? (
          <p className="p-6 text-sm text-ink-secondary text-center">No membership history yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="table-header">Plan</th>
                  <th className="table-header">Type</th>
                  <th className="table-header">Duration</th>
                  <th className="table-header">Price</th>
                  <th className="table-header">Start Date</th>
                  <th className="table-header">Expiry Date</th>
                  <th className="table-header">Recorded By</th>
                </tr>
              </thead>
              <tbody>
                {membershipHistory.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="table-cell font-medium text-ink">{item.planNameSnapshot}</td>
                    <td className="table-cell">
                      <span
                        className={
                          item.transactionType === 'renewal' ? 'badge badge-info' : 'badge badge-neutral'
                        }
                      >
                        {item.transactionType === 'renewal' ? 'Renewal' : 'Initial'}
                      </span>
                    </td>
                    <td className="table-cell text-ink-secondary">{item.durationDaysSnapshot} days</td>
                    <td className="table-cell font-medium text-ink">{formatCurrency(item.price)}</td>
                    <td className="table-cell text-ink-secondary whitespace-nowrap">
                      {formatDate(item.startDate)}
                    </td>
                    <td className="table-cell text-ink-secondary whitespace-nowrap">
                      {formatDate(item.expiryDate)}
                    </td>
                    <td className="table-cell text-ink-secondary">
                      {item.createdBy?.name || 'System'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-ink-secondary">{label}</p>
        <p className="font-medium text-ink break-words">{value}</p>
      </div>
    </div>
  );
}

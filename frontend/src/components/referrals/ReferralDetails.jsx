import { Link } from 'react-router-dom';
import { Award, Calendar, ArrowRight } from 'lucide-react';
import Modal from '../common/Modal';
import { formatDateTime } from '../../utils/dateUtils';
import { getStatusBadge } from '../../utils/formatters';

export default function ReferralDetails({ isOpen, onClose, referral }) {
  if (!referral) return null;

  const badge = getStatusBadge(referral.status);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Referral Relationship Details"
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-line">
          <div className="min-w-0">
            <p className="text-[11px] uppercase font-semibold text-ink-secondary">Referrer</p>
            {referral.referrerId ? (
              <Link
                to={`/members/${referral.referrerId._id}`}
                onClick={onClose}
                className="text-sm font-semibold text-ink hover:text-brand truncate block"
              >
                {referral.referrerId.name}
              </Link>
            ) : (
              <p className="text-sm font-semibold">—</p>
            )}
            <p className="text-xs text-ink-secondary">{referral.referrerId?.memberCode}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-brand shrink-0" />
          <div className="min-w-0 text-right">
            <p className="text-[11px] uppercase font-semibold text-ink-secondary">New Member</p>
            {referral.referredMemberId ? (
              <Link
                to={`/members/${referral.referredMemberId._id}`}
                onClick={onClose}
                className="text-sm font-semibold text-ink hover:text-brand truncate block"
              >
                {referral.referredMemberId.name}
              </Link>
            ) : (
              <p className="text-sm font-semibold">—</p>
            )}
            <p className="text-xs text-ink-secondary">{referral.referredMemberId?.memberCode}</p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-ink-secondary">Status</span>
            <span className={badge.className}>{badge.label}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <Award className="w-4 h-4 text-brand" /> Reward Points
            </span>
            <span className="font-bold text-brand">+{referral.rewardPoints} pts</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <Calendar className="w-4 h-4 text-slate-400" /> Recorded On
            </span>
            <span className="text-ink text-xs">{formatDateTime(referral.createdAt)}</span>
          </div>
          {referral.rewardedAt && (
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <Calendar className="w-4 h-4 text-green-600" /> Rewarded On
              </span>
              <span className="text-ink text-xs">{formatDateTime(referral.rewardedAt)}</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

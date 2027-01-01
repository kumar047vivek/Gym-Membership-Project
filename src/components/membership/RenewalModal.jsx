import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import { membershipService } from '../../services/membershipService';
import { formatDate, getTodayInputDate } from '../../utils/dateUtils';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';

export default function RenewalModal({
  isOpen,
  onClose,
  member,
  plans = [],
  onRenewed,
}) {
  const [planId, setPlanId] = useState('');
  const [renewalDate, setRenewalDate] = useState(getTodayInputDate());
  const [submitting, setSubmitting] = useState(false);

  const activePlans = plans.filter((p) => p.isActive !== false);
  const isCurrentlyExpired =
    member?.membershipStatus === 'expired' || (member?.remainingDays ?? 0) < 0;

  useEffect(() => {
    if (isOpen && member) {
      const currentPlanId = member.membershipPlanId?._id || member.membershipPlanId || '';
      const validPlan = activePlans.find((p) => p._id === currentPlanId);
      setPlanId(validPlan ? validPlan._id : activePlans[0]?._id || '');
      setRenewalDate(getTodayInputDate());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, member]);

  if (!member) return null;

  const selectedPlan = activePlans.find((p) => p._id === planId);

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!planId) {
      toast.error('Please select a renewal plan');
      return;
    }

    setSubmitting(true);
    try {
      const res = await membershipService.renew(member._id, {
        planId,
        renewalDate: isCurrentlyExpired ? renewalDate : undefined,
      });
      toast.success(res.message || 'Membership renewed successfully');
      onRenewed?.(res.data);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to renew membership'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Renew Membership"
      subtitle={`Member: ${member.name} (${member.memberCode})`}
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="p-3.5 rounded-lg bg-slate-50 border border-line text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-ink-secondary">Current Plan</span>
            <span className="font-medium text-ink">
              {member.membershipPlanId?.name || '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-secondary">Current Expiry</span>
            <span className="font-medium text-ink">
              {formatDate(member.membershipExpiryDate)}
            </span>
          </div>
          <p className="pt-2 text-ink-secondary border-t border-line mt-2">
            {isCurrentlyExpired
              ? 'Because the membership has expired, the new period will start from the selected renewal date.'
              : 'Because the membership is still active, the renewal period will automatically begin the day after the current expiry date.'}
          </p>
        </div>

        <div>
          <label htmlFor="renewalPlan" className="block text-sm font-medium text-ink mb-1.5">
            Renewal Plan <span className="text-red-500">*</span>
          </label>
          <select
            id="renewalPlan"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            required
            className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          >
            <option value="">Select a plan</option>
            {activePlans.map((plan) => (
              <option key={plan._id} value={plan._id}>
                {plan.name} — {plan.durationDays} days ({formatCurrency(plan.price)})
              </option>
            ))}
          </select>
        </div>

        {isCurrentlyExpired && (
          <Input
            label="Renewal Start Date"
            type="date"
            required
            value={renewalDate}
            onChange={(e) => setRenewalDate(e.target.value)}
          />
        )}

        {selectedPlan && (
          <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-xs text-green-900 flex items-center justify-between">
            <span>
              <strong>{selectedPlan.name}</strong> ({selectedPlan.durationDays} days)
            </span>
            <span className="font-bold text-sm">{formatCurrency(selectedPlan.price)}</span>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-line">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" icon={RefreshCw} loading={submitting}>
            Confirm Renewal
          </Button>
        </div>
      </form>
    </Modal>
  );
}

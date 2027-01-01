import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { loyaltyService } from '../../services/loyaltyService';
import { getErrorMessage } from '../../utils/formatters';
import Input from '../common/Input';
import Button from '../common/Button';
import Loader from '../common/Loader';

export default function LoyaltySettings({ isAdmin = false, onUpdated }) {
  const [form, setForm] = useState({
    visitPoints: 10,
    renewalPoints: 50,
    referralPoints: 100,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const settings = await loyaltyService.getSettings();
        if (active && settings) {
          setForm({
            visitPoints: settings.visitPoints,
            renewalPoints: settings.renewalPoints,
            referralPoints: settings.referralPoints,
          });
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load loyalty settings'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await loyaltyService.updateSettings({
        visitPoints: parseInt(form.visitPoints, 10),
        renewalPoints: parseInt(form.renewalPoints, 10),
        referralPoints: parseInt(form.referralPoints, 10),
      });
      setForm({
        visitPoints: updated.visitPoints,
        renewalPoints: updated.renewalPoints,
        referralPoints: updated.referralPoints,
      });
      toast.success('Loyalty point rules updated');
      onUpdated?.(updated);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update loyalty settings'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader label="Loading loyalty configuration..." />;

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-5">
      <div>
        <h3 className="text-base font-semibold text-ink">Loyalty Points Rules</h3>
        <p className="text-xs text-ink-secondary mt-0.5">
          {isAdmin
            ? 'Configure how many loyalty points members earn for each gym activity.'
            : 'Current loyalty reward rules configured by the administrator (read-only).'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Input
          label="Daily Gym Visit Points"
          type="number"
          min="0"
          step="1"
          disabled={!isAdmin}
          value={form.visitPoints}
          onChange={(e) => setForm((p) => ({ ...p, visitPoints: e.target.value }))}
          helperText="Awarded once per calendar day on check-in"
        />
        <Input
          label="Membership Renewal Points"
          type="number"
          min="0"
          step="1"
          disabled={!isAdmin}
          value={form.renewalPoints}
          onChange={(e) => setForm((p) => ({ ...p, renewalPoints: e.target.value }))}
          helperText="Awarded on each successful renewal"
        />
        <Input
          label="Successful Referral Points"
          type="number"
          min="0"
          step="1"
          disabled={!isAdmin}
          value={form.referralPoints}
          onChange={(e) => setForm((p) => ({ ...p, referralPoints: e.target.value }))}
          helperText="Awarded once when referred member activates a paid plan"
        />
      </div>

      {isAdmin && (
        <div className="flex justify-end pt-3 border-t border-line">
          <Button type="submit" icon={Save} loading={saving}>
            Save Loyalty Rules
          </Button>
        </div>
      )}
    </form>
  );
}

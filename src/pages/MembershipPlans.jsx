import { useCallback, useEffect, useState } from 'react';
import { Plus, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import { membershipService } from '../services/membershipService';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/formatters';
import MembershipCard from '../components/membership/MembershipCard';
import MembershipForm from '../components/membership/MembershipForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import Loader from '../components/common/Loader';

export default function MembershipPlans() {
  const { isAdmin } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const list = await membershipService.listPlans();
      setPlans(list || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load membership plans'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingPlan) {
        await membershipService.updatePlan(editingPlan._id, payload);
        toast.success('Membership plan updated');
      } else {
        await membershipService.createPlan(payload);
        toast.success('Membership plan created');
      }
      setFormOpen(false);
      setEditingPlan(null);
      await loadPlans();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save plan'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      await membershipService.togglePlanStatus(toggleTarget._id, !toggleTarget.isActive);
      toast.success(
        `Plan "${toggleTarget.name}" ${!toggleTarget.isActive ? 'activated' : 'deactivated'}`
      );
      setToggleTarget(null);
      await loadPlans();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update plan status'));
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Membership Plans</h2>
          <p className="text-sm text-ink-secondary">
            {isAdmin
              ? 'Create, edit pricing and durations, or deactivate plans without breaking history'
              : 'Available gym membership plans (view only)'}
          </p>
        </div>
        {isAdmin && (
          <Button
            icon={Plus}
            onClick={() => {
              setEditingPlan(null);
              setFormOpen(true);
            }}
          >
            New Plan
          </Button>
        )}
      </div>

      {loading ? (
        <Loader label="Loading plans..." />
      ) : plans.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ClipboardList}
            title="No membership plans yet"
            description="Create your first membership plan (e.g., Basic, Premium, Annual) to start registering members."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <MembershipCard
              key={plan._id}
              plan={plan}
              isAdmin={isAdmin}
              onEdit={(p) => {
                setEditingPlan(p);
                setFormOpen(true);
              }}
              onToggleStatus={(p) => setToggleTarget(p)}
            />
          ))}
        </div>
      )}

      <MembershipForm
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingPlan(null);
        }}
        plan={editingPlan}
        onSubmit={handleSave}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleStatus}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
        title={toggleTarget?.isActive ? 'Deactivate Plan' : 'Activate Plan'}
        message={
          toggleTarget?.isActive
            ? `Deactivate "${toggleTarget.name}"? Existing members keep their history, but staff will not be able to assign this plan to new registrations or renewals.`
            : `Activate "${toggleTarget?.name}" so staff can assign it again?`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        loading={toggling}
      />
    </div>
  );
}

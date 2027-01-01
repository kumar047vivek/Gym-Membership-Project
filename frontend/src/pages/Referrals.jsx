import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Share2, Award, Clock, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { referralService } from '../services/referralService';
import { memberService } from '../services/memberService';
import { useDebounce } from '../hooks/useDebounce';
import { formatNumber, getErrorMessage } from '../utils/formatters';
import StatCard from '../components/dashboard/StatCard';
import ReferralTable from '../components/referrals/ReferralTable';
import ReferralDetails from '../components/referrals/ReferralDetails';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';

export default function Referrals() {
  const [referrals, setReferrals] = useState([]);
  const [summary, setSummary] = useState({ total: 0, rewarded: 0, pending: 0, totalPointsAwarded: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedReferral, setSelectedReferral] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ referrerId: '', referredMemberId: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadReferrals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await referralService.list({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        page,
        limit: 20,
      });
      setReferrals(data.referrals || []);
      setSummary(data.summary || { total: 0, rewarded: 0, pending: 0, totalPointsAwarded: 0 });
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load referrals'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    loadReferrals();
  }, [loadReferrals]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const data = await memberService.list({ limit: 100 });
      setMembers(data.members || []);
      setForm({ referrerId: '', referredMemberId: '' });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load members'));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.referrerId || !form.referredMemberId) {
      toast.error('Select both referrer and referred member');
      return;
    }
    if (form.referrerId === form.referredMemberId) {
      toast.error('A member cannot refer themselves');
      return;
    }

    setSubmitting(true);
    try {
      const res = await referralService.create(form);
      toast.success(res.message || 'Referral recorded');
      setCreateOpen(false);
      await loadReferrals();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to record referral'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Referral Management</h2>
          <p className="text-sm text-ink-secondary">
            Track member-to-member referrals and prevent duplicate rewards
          </p>
        </div>
        <Button icon={Plus} onClick={openCreateModal}>
          Record Referral
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Referrals"
          value={formatNumber(summary.total)}
          icon={Share2}
          accent="slate"
        />
        <StatCard
          title="Rewarded"
          value={formatNumber(summary.rewarded)}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Pending"
          value={formatNumber(summary.pending)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Bonus Points Awarded"
          value={formatNumber(summary.totalPointsAwarded)}
          icon={Award}
          accent="purple"
        />
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search referrer or referred member..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          >
            <option value="">All Statuses</option>
            <option value="rewarded">Rewarded</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <ReferralTable
        referrals={referrals}
        pagination={pagination}
        loading={loading}
        onPageChange={setPage}
        onViewDetails={(ref) => setSelectedReferral(ref)}
      />

      <ReferralDetails
        isOpen={Boolean(selectedReferral)}
        onClose={() => setSelectedReferral(null)}
        referral={selectedReferral}
      />

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Record Referral"
        subtitle="Link an existing member as referrer for a newly joined member."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="referrerId" className="block text-sm font-medium text-ink mb-1.5">
              Referrer (Existing Member) <span className="text-red-500">*</span>
            </label>
            <select
              id="referrerId"
              required
              value={form.referrerId}
              onChange={(e) => setForm((p) => ({ ...p, referrerId: e.target.value }))}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            >
              <option value="">Select referrer</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.memberCode} · {m.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="referredMemberId" className="block text-sm font-medium text-ink mb-1.5">
              Referred Member (New Member) <span className="text-red-500">*</span>
            </label>
            <select
              id="referredMemberId"
              required
              value={form.referredMemberId}
              onChange={(e) => setForm((p) => ({ ...p, referredMemberId: e.target.value }))}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            >
              <option value="">Select referred member</option>
              {members
                .filter((m) => m._id !== form.referrerId)
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.memberCode} · {m.phone})
                  </option>
                ))}
            </select>
          </div>
          <p className="text-xs text-ink-secondary">
            If the referred member already has an active paid membership, the referrer receives
            bonus points immediately. Each referred member can only be rewarded once.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save Referral
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

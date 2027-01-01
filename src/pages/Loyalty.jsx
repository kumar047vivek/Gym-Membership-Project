import { useCallback, useEffect, useState } from 'react';
import { Search, SlidersHorizontal, History, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import { loyaltyService } from '../services/loyaltyService';
import { memberService } from '../services/memberService';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { getErrorMessage } from '../utils/formatters';
import LoyaltyHistory from '../components/loyalty/LoyaltyHistory';
import LoyaltySettings from '../components/loyalty/LoyaltySettings';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Input from '../components/common/Input';

export default function Loyalty() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState('transactions');

  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);

  // Manual adjust modal (admin only)
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [adjustForm, setAdjustForm] = useState({ memberId: '', points: '', description: '' });
  const [adjusting, setAdjusting] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loyaltyService.listTransactions({
        search: debouncedSearch || undefined,
        type: typeFilter || undefined,
        page,
        limit: 20,
      });
      setTransactions(data.transactions || []);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load loyalty transactions'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter, page]);

  useEffect(() => {
    if (tab === 'transactions') loadTransactions();
  }, [tab, loadTransactions]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, typeFilter]);

  const openAdjustModal = async () => {
    setAdjustOpen(true);
    try {
      const data = await memberService.list({ limit: 100 });
      setMembers(data.members || []);
      setAdjustForm({
        memberId: data.members?.[0]?._id || '',
        points: '',
        description: '',
      });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load members'));
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    const numeric = parseInt(adjustForm.points, 10);
    if (!Number.isInteger(numeric) || numeric === 0) {
      toast.error('Enter a non-zero integer value');
      return;
    }

    setAdjusting(true);
    try {
      const res = await loyaltyService.adjustPoints({
        memberId: adjustForm.memberId,
        points: numeric,
        description: adjustForm.description.trim(),
      });
      toast.success(res.message || 'Points adjusted');
      setAdjustOpen(false);
      await loadTransactions();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to adjust loyalty points'));
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Loyalty Points</h2>
          <p className="text-sm text-ink-secondary">
            Audit transaction history and configure reward point rules
          </p>
        </div>
        {isAdmin && (
          <Button icon={SlidersHorizontal} onClick={openAdjustModal}>
            Adjust Member Points
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('transactions')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'transactions'
              ? 'bg-brand text-white shadow-sm'
              : 'bg-white border border-line text-ink-secondary hover:text-ink'
          }`}
        >
          <History className="w-4 h-4" />
          Transaction History
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'settings'
              ? 'bg-brand text-white shadow-sm'
              : 'bg-white border border-line text-ink-secondary hover:text-ink'
          }`}
        >
          <Settings className="w-4 h-4" />
          Point Rules
        </button>
      </div>

      {tab === 'transactions' ? (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search member name, phone, ID, or description..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              >
                <option value="">All Activity Types</option>
                <option value="visit">Visits</option>
                <option value="renewal">Renewals</option>
                <option value="referral">Referrals</option>
                <option value="adjustment">Manual Adjustments</option>
              </select>
            </div>
          </div>

          <LoyaltyHistory
            transactions={transactions}
            pagination={pagination}
            loading={loading}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <LoyaltySettings isAdmin={isAdmin} />
      )}

      {/* Manual Adjust Modal */}
      <Modal
        isOpen={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Manual Loyalty Points Adjustment"
        subtitle="Every adjustment creates an immutable loyalty transaction record."
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label htmlFor="adjustMember" className="block text-sm font-medium text-ink mb-1.5">
              Member <span className="text-red-500">*</span>
            </label>
            <select
              id="adjustMember"
              required
              value={adjustForm.memberId}
              onChange={(e) => setAdjustForm((p) => ({ ...p, memberId: e.target.value }))}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            >
              <option value="">Select member</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.memberCode}) — {m.loyaltyPoints} pts
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Points (positive to add, negative to deduct)"
            type="number"
            required
            placeholder="e.g., 25 or -10"
            value={adjustForm.points}
            onChange={(e) => setAdjustForm((p) => ({ ...p, points: e.target.value }))}
          />
          <div>
            <label htmlFor="loyaltyDesc" className="block text-sm font-medium text-ink mb-1.5">
              Reason / Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="loyaltyDesc"
              rows={2}
              required
              placeholder="Explain why points are being adjusted..."
              value={adjustForm.description}
              onChange={(e) => setAdjustForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button variant="secondary" onClick={() => setAdjustOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={adjusting}>
              Save Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

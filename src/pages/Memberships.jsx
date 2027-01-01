import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, AlertTriangle, History, RefreshCw, Search, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { membershipService } from '../services/membershipService';
import { memberService } from '../services/memberService';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate, getTodayInputDate } from '../utils/dateUtils';
import { formatCurrency, getErrorMessage } from '../utils/formatters';
import MembershipTable from '../components/membership/MembershipTable';
import RenewalModal from '../components/membership/RenewalModal';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import EmptyState from '../components/common/EmptyState';
import Loader from '../components/common/Loader';

export default function Memberships() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState('expiring');
  const [plans, setPlans] = useState([]);

  // Expiring soon
  const [expiringMembers, setExpiringMembers] = useState([]);
  const [expiringLoading, setExpiringLoading] = useState(true);

  // Expired
  const [expiredMembers, setExpiredMembers] = useState([]);
  const [expiredPagination, setExpiredPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [expiredSearch, setExpiredSearch] = useState(searchParams.get('search') || '');
  const debouncedExpiredSearch = useDebounce(expiredSearch, 350);
  const [expiredPage, setExpiredPage] = useState(1);
  const [expiredLoading, setExpiredLoading] = useState(false);

  // Full history
  const [historyList, setHistoryList] = useState([]);
  const [historyPagination, setHistoryPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [historySearch, setHistorySearch] = useState('');
  const debouncedHistorySearch = useDebounce(historySearch, 350);
  const [historyType, setHistoryType] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Modals
  const [renewMember, setRenewMember] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [allMembers, setAllMembers] = useState([]);
  const [assignForm, setAssignForm] = useState({
    memberId: '',
    planId: '',
    startDate: getTodayInputDate(),
  });
  const [assigning, setAssigning] = useState(false);

  const loadPlans = useCallback(async () => {
    try {
      const list = await membershipService.listPlans();
      setPlans(list || []);
    } catch {
      // silent
    }
  }, []);

  const loadExpiring = useCallback(async () => {
    setExpiringLoading(true);
    try {
      const list = await membershipService.getExpiring({ days: 7, limit: 100 });
      setExpiringMembers(list || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load expiring memberships'));
    } finally {
      setExpiringLoading(false);
    }
  }, []);

  const loadExpired = useCallback(async () => {
    setExpiredLoading(true);
    try {
      const data = await membershipService.getExpired({
        search: debouncedExpiredSearch || undefined,
        page: expiredPage,
        limit: 15,
      });
      setExpiredMembers(data.members || []);
      setExpiredPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load expired memberships'));
    } finally {
      setExpiredLoading(false);
    }
  }, [debouncedExpiredSearch, expiredPage]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await membershipService.listMemberships({
        search: debouncedHistorySearch || undefined,
        transactionType: historyType || undefined,
        page: historyPage,
        limit: 15,
      });
      setHistoryList(data.memberships || []);
      setHistoryPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load membership history'));
    } finally {
      setHistoryLoading(false);
    }
  }, [debouncedHistorySearch, historyType, historyPage]);

  useEffect(() => {
    loadPlans();
    loadExpiring();
    if (searchParams.get('search')) {
      setTab('expired');
    }
  }, [loadPlans, loadExpiring, searchParams]);

  useEffect(() => {
    if (tab === 'expired') loadExpired();
    if (tab === 'history') loadHistory();
  }, [tab, loadExpired, loadHistory]);

  const openAssignModal = async () => {
    setAssignOpen(true);
    try {
      const data = await memberService.list({ limit: 100 });
      setAllMembers(data.members || []);
      const firstActivePlan = plans.find((p) => p.isActive);
      setAssignForm({
        memberId: data.members?.[0]?._id || '',
        planId: firstActivePlan?._id || '',
        startDate: getTodayInputDate(),
      });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load members'));
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setAssigning(true);
    try {
      const res = await membershipService.assign(assignForm);
      toast.success(res.message || 'Membership assigned');
      setAssignOpen(false);
      await Promise.all([loadExpiring(), tab === 'expired' ? loadExpired() : Promise.resolve(), tab === 'history' ? loadHistory() : Promise.resolve()]);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to assign membership'));
    } finally {
      setAssigning(false);
    }
  };

  const handleRenewed = () => {
    loadExpiring();
    if (tab === 'expired') loadExpired();
    if (tab === 'history') loadHistory();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Memberships & Renewals</h2>
          <p className="text-sm text-ink-secondary">
            Track expiring plans, renew subscriptions, and browse membership history
          </p>
        </div>
        <Button icon={Plus} onClick={openAssignModal}>
          Assign Membership
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('expiring')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'expiring'
              ? 'bg-brand text-white shadow-sm'
              : 'bg-white border border-line text-ink-secondary hover:text-ink'
          }`}
        >
          <Clock className="w-4 h-4" />
          Expiring Soon ({expiringMembers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('expired')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'expired'
              ? 'bg-brand text-white shadow-sm'
              : 'bg-white border border-line text-ink-secondary hover:text-ink'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Expired Memberships
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'history'
              ? 'bg-brand text-white shadow-sm'
              : 'bg-white border border-line text-ink-secondary hover:text-ink'
          }`}
        >
          <History className="w-4 h-4" />
          All History
        </button>
      </div>

      {/* Tab 1: Expiring */}
      {tab === 'expiring' && (
        <div className="card overflow-hidden">
          {expiringLoading ? (
            <Loader label="Loading expiring memberships..." />
          ) : expiringMembers.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No memberships expiring soon"
              description="No active memberships expire within the next 7 days."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="table-header">Member</th>
                    <th className="table-header">Phone</th>
                    <th className="table-header">Plan</th>
                    <th className="table-header">Expiry Date</th>
                    <th className="table-header">Remaining</th>
                    <th className="table-header text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {expiringMembers.map((member) => (
                    <tr key={member._id} className="hover:bg-slate-50/70">
                      <td className="table-cell">
                        <Link
                          to={`/members/${member._id}`}
                          className="font-medium text-ink hover:text-brand"
                        >
                          {member.name}
                        </Link>
                        <p className="text-xs text-ink-secondary">{member.memberCode}</p>
                      </td>
                      <td className="table-cell text-ink-secondary whitespace-nowrap">
                        {member.phone}
                      </td>
                      <td className="table-cell text-ink-secondary">
                        {member.membershipPlanId?.name || '—'}
                      </td>
                      <td className="table-cell text-ink-secondary whitespace-nowrap">
                        {formatDate(member.membershipExpiryDate)}
                      </td>
                      <td className="table-cell whitespace-nowrap">
                        <span className="badge badge-expiring">
                          {member.remainingDays === 0
                            ? 'Today'
                            : `${member.remainingDays} day${member.remainingDays === 1 ? '' : 's'}`}
                        </span>
                      </td>
                      <td className="table-cell text-right">
                        <Button size="sm" icon={RefreshCw} onClick={() => setRenewMember(member)}>
                          Renew
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Expired */}
      {tab === 'expired' && (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={expiredSearch}
                onChange={(e) => {
                  setExpiredSearch(e.target.value);
                  setExpiredPage(1);
                }}
                placeholder="Search expired members..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
          </div>

          <div className="card overflow-hidden">
            {expiredLoading ? (
              <Loader label="Loading expired memberships..." />
            ) : expiredMembers.length === 0 ? (
              <EmptyState
                icon={AlertTriangle}
                title="No expired memberships"
                description="All members currently have active memberships or none match your search."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="table-header">Member</th>
                      <th className="table-header">Phone</th>
                      <th className="table-header">Last Plan</th>
                      <th className="table-header">Expired On</th>
                      <th className="table-header">Overdue</th>
                      <th className="table-header text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expiredMembers.map((member) => (
                      <tr key={member._id} className="hover:bg-slate-50/70">
                        <td className="table-cell">
                          <Link
                            to={`/members/${member._id}`}
                            className="font-medium text-ink hover:text-brand"
                          >
                            {member.name}
                          </Link>
                          <p className="text-xs text-ink-secondary">{member.memberCode}</p>
                        </td>
                        <td className="table-cell text-ink-secondary whitespace-nowrap">
                          {member.phone}
                        </td>
                        <td className="table-cell text-ink-secondary">
                          {member.membershipPlanId?.name || '—'}
                        </td>
                        <td className="table-cell text-ink-secondary whitespace-nowrap">
                          {formatDate(member.membershipExpiryDate)}
                        </td>
                        <td className="table-cell whitespace-nowrap">
                          <span className="badge badge-expired">
                            {Math.abs(member.remainingDays)} day{Math.abs(member.remainingDays) === 1 ? '' : 's'} ago
                          </span>
                        </td>
                        <td className="table-cell text-right">
                          <Button size="sm" icon={RefreshCw} onClick={() => setRenewMember(member)}>
                            Renew
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {expiredPagination.pages > 1 && (
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={expiredPage <= 1}
                onClick={() => setExpiredPage((p) => p - 1)}
              >
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={expiredPage >= expiredPagination.pages}
                onClick={() => setExpiredPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: History */}
      {tab === 'history' && (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    setHistoryPage(1);
                  }}
                  placeholder="Search member name, phone, or ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <select
                value={historyType}
                onChange={(e) => {
                  setHistoryType(e.target.value);
                  setHistoryPage(1);
                }}
                className="px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              >
                <option value="">All Transactions</option>
                <option value="initial">Initial Assignments</option>
                <option value="renewal">Renewals</option>
              </select>
            </div>
          </div>

          <MembershipTable
            memberships={historyList}
            pagination={historyPagination}
            loading={historyLoading}
            onPageChange={setHistoryPage}
          />
        </div>
      )}

      {/* Renewal Modal */}
      <RenewalModal
        isOpen={Boolean(renewMember)}
        onClose={() => setRenewMember(null)}
        member={renewMember}
        plans={plans}
        onRenewed={handleRenewed}
      />

      {/* Assign Membership Modal */}
      <Modal
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Membership Plan"
        subtitle="Assign a new membership period to an existing member."
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label htmlFor="assignMember" className="block text-sm font-medium text-ink mb-1.5">
              Member <span className="text-red-500">*</span>
            </label>
            <select
              id="assignMember"
              required
              value={assignForm.memberId}
              onChange={(e) => setAssignForm((p) => ({ ...p, memberId: e.target.value }))}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            >
              <option value="">Select member</option>
              {allMembers.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.memberCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="assignPlan" className="block text-sm font-medium text-ink mb-1.5">
              Membership Plan <span className="text-red-500">*</span>
            </label>
            <select
              id="assignPlan"
              required
              value={assignForm.planId}
              onChange={(e) => setAssignForm((p) => ({ ...p, planId: e.target.value }))}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            >
              <option value="">Select plan</option>
              {plans
                .filter((p) => p.isActive)
                .map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.name} — {plan.durationDays} days ({formatCurrency(plan.price)})
                  </option>
                ))}
            </select>
          </div>
          <Input
            label="Start Date"
            type="date"
            required
            value={assignForm.startDate}
            onChange={(e) => setAssignForm((p) => ({ ...p, startDate: e.target.value }))}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button variant="secondary" onClick={() => setAssignOpen(false)} disabled={assigning}>
              Cancel
            </Button>
            <Button type="submit" loading={assigning}>
              Assign Plan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

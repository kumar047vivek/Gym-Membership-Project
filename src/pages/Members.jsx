import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../services/memberService';
import { membershipService } from '../services/membershipService';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { getErrorMessage } from '../utils/formatters';
import MemberFilters from '../components/members/MemberFilters';
import MemberTable from '../components/members/MemberTable';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Button from '../components/common/Button';

export default function Members() {
  const { isAdmin } = useAuth();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [status, setStatus] = useState('');
  const [planId, setPlanId] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    membershipService
      .listPlans()
      .then((list) => setPlans(list))
      .catch(() => {});
  }, []);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await memberService.list({
        search: debouncedSearch || undefined,
        status: status || undefined,
        planId: planId || undefined,
        sort,
        page,
        limit: 10,
      });
      setMembers(data.members || []);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load members'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, planId, sort, page]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, planId, sort]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await memberService.remove(deleteTarget._id);
      toast.success(`${deleteTarget.name} has been deleted`);
      setDeleteTarget(null);
      await fetchMembers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete member'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Member Directory</h2>
          <p className="text-sm text-ink-secondary">
            Search, filter, register, and manage gym members
          </p>
        </div>
        <Link to="/members/new">
          <Button icon={Plus}>Add Member</Button>
        </Link>
      </div>

      <MemberFilters
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
        planId={planId}
        onPlanChange={setPlanId}
        sort={sort}
        onSortChange={setSort}
        plans={plans}
      />

      <MemberTable
        members={members}
        pagination={pagination}
        loading={loading}
        isAdmin={isAdmin}
        onPageChange={setPage}
        onDelete={setDeleteTarget}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Member"
        message={`Are you sure you want to permanently delete ${deleteTarget?.name} (${deleteTarget?.memberCode})? Their membership history, attendance records, loyalty transactions, and referral links will also be removed.`}
        confirmLabel="Delete Member"
        loading={deleting}
      />
    </div>
  );
}

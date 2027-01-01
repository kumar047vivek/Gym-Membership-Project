import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Award,
  Share2,
  CalendarDays,
  User,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../services/memberService';
import { membershipService } from '../services/membershipService';
import { attendanceService } from '../services/attendanceService';
import { loyaltyService } from '../services/loyaltyService';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/dateUtils';
import { getErrorMessage, getStatusBadge } from '../utils/formatters';
import MemberDetails from '../components/members/MemberDetails';
import AttendanceCalendar from '../components/attendance/AttendanceCalendar';
import LoyaltyBalance from '../components/loyalty/LoyaltyBalance';
import LoyaltyHistory from '../components/loyalty/LoyaltyHistory';
import RenewalModal from '../components/membership/RenewalModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Loader from '../components/common/Loader';

const TABS = [
  { key: 'overview', label: 'Overview', icon: User },
  { key: 'attendance', label: 'Attendance', icon: CalendarDays },
  { key: 'loyalty', label: 'Loyalty', icon: Award },
  { key: 'referrals', label: 'Referrals', icon: Share2 },
];

export default function MemberProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.key === initialTab) ? initialTab : 'overview'
  );

  const [member, setMember] = useState(null);
  const [membershipHistory, setMembershipHistory] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab data
  const [loyaltyData, setLoyaltyData] = useState({ transactions: [], breakdown: null, pagination: null });
  const [loyaltyPage, setLoyaltyPage] = useState(1);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);

  const [referralData, setReferralData] = useState(null);
  const [referralLoading, setReferralLoading] = useState(false);

  // Modals
  const [renewOpen, setRenewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  // Admin loyalty adjustment modal
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustPoints, setAdjustPoints] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const loadMember = useCallback(async () => {
    setLoading(true);
    try {
      const [detail, planList] = await Promise.all([
        memberService.getById(id),
        membershipService.listPlans(),
      ]);
      setMember(detail.member);
      setMembershipHistory(detail.membershipHistory || []);
      setPlans(planList || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load member profile'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadLoyalty = useCallback(async () => {
    setLoyaltyLoading(true);
    try {
      const data = await memberService.getLoyalty(id, { page: loyaltyPage, limit: 15 });
      setLoyaltyData(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load loyalty history'));
    } finally {
      setLoyaltyLoading(false);
    }
  }, [id, loyaltyPage]);

  const loadReferrals = useCallback(async () => {
    setReferralLoading(true);
    try {
      const data = await memberService.getReferrals(id);
      setReferralData(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load referral information'));
    } finally {
      setReferralLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMember();
  }, [loadMember]);

  useEffect(() => {
    if (activeTab === 'loyalty') loadLoyalty();
    if (activeTab === 'referrals') loadReferrals();
  }, [activeTab, loadLoyalty, loadReferrals]);

  const handleTabChange = (key) => {
    setActiveTab(key);
    setSearchParams({ tab: key }, { replace: true });
  };

  const handleQuickCheckIn = async () => {
    setCheckingIn(true);
    try {
      const res = await attendanceService.checkIn(id);
      toast.success(res.message || 'Check-in recorded');
      await loadMember();
      if (activeTab === 'loyalty') await loadLoyalty();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Check-in failed'));
    } finally {
      setCheckingIn(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await memberService.remove(id);
      toast.success('Member deleted successfully');
      navigate('/members', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete member'));
    } finally {
      setDeleting(false);
    }
  };

  const handleAdjustLoyalty = async (e) => {
    e.preventDefault();
    const numeric = parseInt(adjustPoints, 10);
    if (!Number.isInteger(numeric) || numeric === 0) {
      toast.error('Enter a non-zero integer value (positive or negative)');
      return;
    }
    if (!adjustReason.trim()) {
      toast.error('Please provide a reason for this adjustment');
      return;
    }

    setAdjusting(true);
    try {
      const res = await loyaltyService.adjustPoints({
        memberId: id,
        points: numeric,
        description: adjustReason.trim(),
      });
      toast.success(res.message || 'Points adjusted');
      setAdjustOpen(false);
      setAdjustPoints('');
      setAdjustReason('');
      await Promise.all([loadMember(), loadLoyalty()]);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Adjustment failed'));
    } finally {
      setAdjusting(false);
    }
  };

  if (loading) return <Loader label="Loading member profile..." />;

  if (!member) {
    return (
      <div className="card p-10 text-center space-y-2">
        <p className="text-base font-semibold text-ink">Member not found</p>
        <Link to="/members" className="text-sm font-medium text-brand hover:underline">
          Back to Member Directory
        </Link>
      </div>
    );
  }

  const statusBadge = getStatusBadge(member.membershipStatus);

  return (
    <div className="space-y-5">
      {/* Profile Header */}
      <div className="card p-5">
        <Link
          to="/members"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Members
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl font-bold text-ink">{member.name}</h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-ink-secondary">
                {member.memberCode}
              </span>
              <span className={statusBadge.className}>{statusBadge.label}</span>
            </div>
            <p className="text-sm text-ink-secondary">
              {member.phone} · {member.membershipPlanId?.name || 'Plan'} · Expires{' '}
              {formatDate(member.membershipExpiryDate)}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon={CheckCircle2}
              loading={checkingIn}
              onClick={handleQuickCheckIn}
            >
              Check In
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={RefreshCw}
              onClick={() => setRenewOpen(true)}
            >
              Renew Membership
            </Button>
            <Link to={`/members/${id}/edit`}>
              <Button variant="secondary" size="sm" icon={Pencil}>
                Edit
              </Button>
            </Link>
            {isAdmin && (
              <Button
                variant="danger"
                size="sm"
                icon={Trash2}
                onClick={() => setDeleteOpen(true)}
              >
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 border-t border-line mt-5 pt-3 overflow-x-auto">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === key
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-ink-secondary hover:bg-slate-100 hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <MemberDetails member={member} membershipHistory={membershipHistory} />
      )}

      {/* Tab 2: Attendance Calendar */}
      {activeTab === 'attendance' && (
        <AttendanceCalendar memberId={id} isAdmin={isAdmin} />
      )}

      {/* Tab 3: Loyalty */}
      {activeTab === 'loyalty' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-base font-semibold text-ink">Loyalty Points Breakdown</h3>
              <p className="text-xs text-ink-secondary">
                Complete audit history of all points earned and adjusted
              </p>
            </div>
            {isAdmin && (
              <Button
                size="sm"
                variant="secondary"
                icon={SlidersHorizontal}
                onClick={() => setAdjustOpen(true)}
              >
                Adjust Points
              </Button>
            )}
          </div>

          <LoyaltyBalance breakdown={loyaltyData.breakdown || { currentPoints: member.loyaltyPoints }} />

          <LoyaltyHistory
            transactions={loyaltyData.transactions || []}
            pagination={loyaltyData.pagination}
            loading={loyaltyLoading}
            showMemberColumn={false}
            onPageChange={setLoyaltyPage}
          />
        </div>
      )}

      {/* Tab 4: Referrals */}
      {activeTab === 'referrals' && (
        <div className="space-y-5">
          {referralLoading ? (
            <Loader label="Loading referral details..." />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card p-5 space-y-3">
                  <h3 className="text-base font-semibold text-ink">Referred By</h3>
                  {referralData?.referredBy ? (
                    <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 border border-line">
                      <div>
                        <Link
                          to={`/members/${referralData.referredBy.referrerId?._id}`}
                          className="font-semibold text-ink hover:text-brand"
                        >
                          {referralData.referredBy.referrerId?.name}
                        </Link>
                        <p className="text-xs text-ink-secondary">
                          {referralData.referredBy.referrerId?.memberCode} ·{' '}
                          {referralData.referredBy.referrerId?.phone}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={getStatusBadge(referralData.referredBy.status).className}>
                          {getStatusBadge(referralData.referredBy.status).label}
                        </span>
                        <p className="text-xs text-ink-secondary mt-1">
                          +{referralData.referredBy.rewardPoints} pts
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-ink-secondary">
                      This member was not referred by an existing member.
                    </p>
                  )}
                </div>

                <div className="card p-5 space-y-3">
                  <h3 className="text-base font-semibold text-ink">Referral Summary</h3>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-lg bg-slate-50 border border-line">
                      <p className="text-xl font-bold text-ink">
                        {referralData?.stats?.totalReferred || 0}
                      </p>
                      <p className="text-[11px] text-ink-secondary">Referred</p>
                    </div>
                    <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                      <p className="text-xl font-bold text-brand">
                        {referralData?.stats?.rewardedCount || 0}
                      </p>
                      <p className="text-[11px] text-green-800">Rewarded</p>
                    </div>
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                      <p className="text-xl font-bold text-amber-700">
                        +{referralData?.stats?.totalRewardPoints || 0}
                      </p>
                      <p className="text-[11px] text-amber-800">Pts Earned</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="px-5 py-4 border-b border-line">
                  <h3 className="text-base font-semibold text-ink">Members Referred by {member.name}</h3>
                </div>
                {!referralData?.referralsMade?.length ? (
                  <p className="p-6 text-sm text-ink-secondary text-center">
                    This member has not referred anyone yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr>
                          <th className="table-header">Referred Member</th>
                          <th className="table-header">Phone</th>
                          <th className="table-header">Status</th>
                          <th className="table-header">Reward</th>
                          <th className="table-header">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {referralData.referralsMade.map((ref) => {
                          const badge = getStatusBadge(ref.status);
                          return (
                            <tr key={ref._id} className="hover:bg-slate-50/70">
                              <td className="table-cell">
                                <Link
                                  to={`/members/${ref.referredMemberId?._id}`}
                                  className="font-medium text-ink hover:text-brand"
                                >
                                  {ref.referredMemberId?.name}
                                </Link>
                                <p className="text-xs text-ink-secondary">
                                  {ref.referredMemberId?.memberCode}
                                </p>
                              </td>
                              <td className="table-cell text-ink-secondary">
                                {ref.referredMemberId?.phone}
                              </td>
                              <td className="table-cell">
                                <span className={badge.className}>{badge.label}</span>
                              </td>
                              <td className="table-cell font-semibold text-ink">
                                +{ref.rewardPoints} pts
                              </td>
                              <td className="table-cell text-ink-secondary whitespace-nowrap">
                                {formatDate(ref.rewardedAt || ref.createdAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Renewal Modal */}
      <RenewalModal
        isOpen={renewOpen}
        onClose={() => setRenewOpen(false)}
        member={member}
        plans={plans}
        onRenewed={() => {
          loadMember();
          if (activeTab === 'loyalty') loadLoyalty();
        }}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Member"
        message={`Are you sure you want to permanently delete ${member.name}? All related records will be removed.`}
        confirmLabel="Delete"
        loading={deleting}
      />

      {/* Admin Adjust Loyalty Modal */}
      <Modal
        isOpen={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Manual Loyalty Points Adjustment"
        subtitle={`Current balance: ${member.loyaltyPoints} pts`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjustLoyalty} className="space-y-4">
          <Input
            label="Points Adjustment"
            type="number"
            required
            placeholder="e.g., 50 or -20"
            value={adjustPoints}
            onChange={(e) => setAdjustPoints(e.target.value)}
            helperText="Use a positive number to add points or a negative number to deduct."
          />
          <div>
            <label htmlFor="adjustReason" className="block text-sm font-medium text-ink mb-1.5">
              Reason / Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="adjustReason"
              rows={2}
              required
              placeholder="e.g., Monthly fitness challenge reward"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-line">
            <Button variant="secondary" onClick={() => setAdjustOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={adjusting}>
              Apply Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

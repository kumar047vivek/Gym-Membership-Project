import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  CalendarCheck,
  Award,
  Plus,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { dashboardService } from '../services/dashboardService';
import { membershipService } from '../services/membershipService';
import { formatNumber, getErrorMessage } from '../utils/formatters';
import StatCard from '../components/dashboard/StatCard';
import MembershipChart from '../components/dashboard/MembershipChart';
import AttendanceChart from '../components/dashboard/AttendanceChart';
import RecentMembers from '../components/dashboard/RecentMembers';
import ExpiringMemberships from '../components/dashboard/ExpiringMemberships';
import RecentActivities from '../components/dashboard/RecentActivities';
import RenewalModal from '../components/membership/RenewalModal';
import Button from '../components/common/Button';
import Loader from '../components/common/Loader';

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [attendanceChart, setAttendanceChart] = useState([]);
  const [recentMembers, setRecentMembers] = useState([]);
  const [expiringMembers, setExpiringMembers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [renewMember, setRenewMember] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, att, rec, exp, act, planList] = await Promise.all([
        dashboardService.getOverview(),
        dashboardService.getAttendance(),
        dashboardService.getRecentMembers(),
        dashboardService.getExpiringMemberships(),
        dashboardService.getRecentActivities(),
        membershipService.listPlans(),
      ]);
      setOverview(ov);
      setAttendanceChart(att);
      setRecentMembers(rec);
      setExpiringMembers(exp);
      setActivities(act);
      setPlans(planList);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load dashboard data');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <Loader label="Loading dashboard statistics..." />;
  }

  if (error) {
    return (
      <div className="card p-8 text-center space-y-3">
        <p className="text-sm font-medium text-red-600">{error}</p>
        <Button variant="secondary" icon={RefreshCw} onClick={loadDashboard}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Gym Overview</h2>
          <p className="text-sm text-ink-secondary">
            Real-time membership, attendance, renewal, and loyalty statistics
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button variant="secondary" icon={RefreshCw} onClick={loadDashboard}>
            Refresh
          </Button>
          <Link to="/attendance">
            <Button variant="secondary" icon={CalendarCheck}>
              Check In
            </Button>
          </Link>
          <Link to="/members/new">
            <Button icon={Plus}>Add Member</Button>
          </Link>
        </div>
      </div>

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Members"
          value={formatNumber(overview?.totalMembers)}
          icon={Users}
          accent="slate"
        />
        <StatCard
          title="Active Members"
          value={formatNumber(overview?.activeMembers)}
          subtitle="Includes expiring soon"
          icon={UserCheck}
          accent="green"
        />
        <StatCard
          title="Expired Plans"
          value={formatNumber(overview?.expiredMembers)}
          icon={UserX}
          accent="red"
        />
        <StatCard
          title="Expiring (7 Days)"
          value={formatNumber(overview?.expiringSoonMembers)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Today's Check-Ins"
          value={formatNumber(overview?.todayCheckIns)}
          icon={CalendarCheck}
          accent="blue"
        />
        <StatCard
          title="Points Issued"
          value={formatNumber(overview?.totalLoyaltyPointsIssued)}
          subtitle="All-time awarded"
          icon={Award}
          accent="purple"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MembershipChart data={overview?.membershipOverview || []} />
        <AttendanceChart data={attendanceChart} />
      </div>

      {/* Expiring memberships reminder section */}
      <ExpiringMemberships
        members={expiringMembers}
        onRenew={(member) => setRenewMember(member)}
      />

      {/* Recent registrations & recent activities */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <RecentMembers members={recentMembers} />
        <RecentActivities activities={activities} />
      </div>

      {/* Renewal Modal */}
      <RenewalModal
        isOpen={Boolean(renewMember)}
        onClose={() => setRenewMember(null)}
        member={renewMember}
        plans={plans}
        onRenewed={loadDashboard}
      />
    </div>
  );
}

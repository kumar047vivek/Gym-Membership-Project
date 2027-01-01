import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../services/memberService';
import { membershipService } from '../services/membershipService';
import { getErrorMessage } from '../utils/formatters';
import MemberForm from '../components/members/MemberForm';
import Loader from '../components/common/Loader';

export default function AddMember() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [planList, memberData] = await Promise.all([
          membershipService.listPlans({ activeOnly: true }),
          memberService.list({ limit: 100 }),
        ]);
        if (active) {
          setPlans(planList || []);
          setMembers(memberData.members || []);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load form options'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    try {
      const result = await memberService.create(payload);
      toast.success(
        `Registered ${result.member.name} (${result.member.memberCode})${
          result.referral?.status === 'rewarded' ? ' — Referral bonus awarded!' : ''
        }`
      );
      navigate(`/members/${result.member._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to register member'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loader label="Loading registration form..." />;
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <Link
          to="/members"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Members
        </Link>
        <h2 className="text-xl font-bold text-ink">Register New Member</h2>
        <p className="text-sm text-ink-secondary">
          Create a member profile, assign a membership plan, configure attendance schedule, and link referrals.
        </p>
      </div>

      {plans.length === 0 ? (
        <div className="card p-8 text-center space-y-2">
          <p className="font-semibold text-ink">No active membership plans available</p>
          <p className="text-sm text-ink-secondary">
            An administrator must create or activate at least one membership plan before registering members.
          </p>
        </div>
      ) : (
        <MemberForm
          mode="create"
          plans={plans}
          potentialReferrers={members}
          onSubmit={handleCreate}
          onCancel={() => navigate('/members')}
          submitting={submitting}
        />
      )}
    </div>
  );
}

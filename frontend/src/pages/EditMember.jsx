import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../services/memberService';
import { getErrorMessage } from '../utils/formatters';
import MemberForm from '../components/members/MemberForm';
import Loader from '../components/common/Loader';

export default function EditMember() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await memberService.getById(id);
        if (active) setMember(data.member);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load member details'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    try {
      await memberService.update(id, payload);
      toast.success('Member profile updated');
      navigate(`/members/${id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update member'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader label="Loading member details..." />;

  if (!member) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink-secondary">Member not found.</p>
        <Link to="/members" className="text-sm font-medium text-brand hover:underline mt-2 inline-block">
          Return to Members
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <Link
          to={`/members/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Profile
        </Link>
        <h2 className="text-xl font-bold text-ink">
          Edit Member — {member.name}
        </h2>
        <p className="text-sm text-ink-secondary">Member ID: {member.memberCode}</p>
      </div>

      <MemberForm
        mode="edit"
        defaultValues={member}
        onSubmit={handleUpdate}
        onCancel={() => navigate(`/members/${id}`)}
        submitting={submitting}
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle2, AlertTriangle, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../../services/memberService';
import { attendanceService } from '../../services/attendanceService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../utils/dateUtils';
import { getErrorMessage, getStatusBadge } from '../../utils/formatters';
import Button from '../common/Button';

export default function CheckInForm({ onCheckedIn }) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    let active = true;
    const search = async () => {
      setSearching(true);
      try {
        const data = await memberService.list({ search: trimmed, limit: 8 });
        if (active) setResults(data.members || []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    };
    search();

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const handleCheckIn = async () => {
    if (!selectedMember) return;
    setCheckingIn(true);
    try {
      const res = await attendanceService.checkIn(selectedMember._id);
      toast.success(res.message || 'Check-in recorded!');
      setSelectedMember((prev) =>
        prev ? { ...prev, loyaltyPoints: res.data?.loyaltyPoints ?? prev.loyaltyPoints } : null
      );
      onCheckedIn?.();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Check-in failed'));
    } finally {
      setCheckingIn(false);
    }
  };

  const isExpiredOrCancelled =
    selectedMember &&
    (selectedMember.membershipStatus === 'expired' ||
      selectedMember.membershipStatus === 'cancelled');

  return (
    <div className="card p-5 space-y-4">
      <div>
        <h3 className="text-base font-semibold text-ink">Quick Member Check-In</h3>
        <p className="text-xs text-ink-secondary mt-0.5">
          Search by member name, phone number, or ID to record today’s attendance
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value.trim()) setSelectedMember(null);
          }}
          placeholder="Type member name, phone number, or FT-ID..."
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
        />

        {query.trim() && results.length > 0 && !selectedMember && (
          <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-line rounded-lg shadow-lg max-h-64 overflow-y-auto divide-y divide-line">
            {results.map((m) => {
              const badge = getStatusBadge(m.membershipStatus);
              return (
                <li key={m._id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMember(m);
                      setQuery(`${m.name} (${m.phone})`);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {m.name}{' '}
                        <span className="text-xs text-ink-secondary font-mono">
                          {m.memberCode}
                        </span>
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {m.phone} · {m.membershipPlanId?.name || 'Plan'}
                      </p>
                    </div>
                    <span className={badge.className}>{badge.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {searching && (
          <p className="text-xs text-ink-secondary mt-1.5">Searching members...</p>
        )}

        {!searching && debouncedQuery.trim() && results.length === 0 && !selectedMember && (
          <p className="text-xs text-ink-secondary mt-1.5">
            No members found matching &ldquo;{debouncedQuery}&rdquo;.
          </p>
        )}
      </div>

      {selectedMember && (
        <div className="rounded-xl border border-line bg-slate-50/70 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-base font-semibold text-ink">{selectedMember.name}</h4>
                <span className="text-xs font-mono text-ink-secondary">
                  {selectedMember.memberCode}
                </span>
                <span className={getStatusBadge(selectedMember.membershipStatus).className}>
                  {getStatusBadge(selectedMember.membershipStatus).label}
                </span>
              </div>
              <p className="text-xs text-ink-secondary mt-1">
                {selectedMember.phone} · {selectedMember.membershipPlanId?.name || 'Plan'} ·
                Expires {formatDate(selectedMember.membershipExpiryDate)} ·{' '}
                <span className="font-semibold text-ink">{selectedMember.loyaltyPoints} pts</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/members/${selectedMember._id}?tab=attendance`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-white text-xs font-medium text-ink hover:bg-slate-50"
              >
                <Calendar className="w-3.5 h-3.5" />
                Calendar
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedMember(null);
                  setQuery('');
                }}
              >
                Clear
              </Button>
            </div>
          </div>

          {isExpiredOrCancelled ? (
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
              <div className="flex-1">
                <p className="font-semibold">Membership Expired</p>
                <p className="text-xs mt-0.5">
                  This member cannot check in because their membership is {selectedMember.membershipStatus}.
                  Please renew the membership first.
                </p>
              </div>
              <Link
                to={`/memberships?search=${encodeURIComponent(selectedMember.phone)}`}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 whitespace-nowrap"
              >
                Renew Now
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-end">
              <Button
                icon={CheckCircle2}
                loading={checkingIn}
                onClick={handleCheckIn}
              >
                Check In Now
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

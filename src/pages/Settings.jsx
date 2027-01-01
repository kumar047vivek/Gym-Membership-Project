import { ShieldCheck, Globe } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import LoyaltySettings from '../components/loyalty/LoyaltySettings';

export default function Settings() {
  const { user, isAdmin } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-ink">Settings</h2>
        <p className="text-sm text-ink-secondary">
          Account overview, system defaults, and loyalty configuration
        </p>
      </div>

      {/* Account info */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-brand" />
          <h3 className="text-base font-semibold text-ink">Your Account</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-ink-secondary">Name</p>
            <p className="font-medium text-ink mt-0.5">{user?.name}</p>
          </div>
          <div>
            <p className="text-xs text-ink-secondary">Email</p>
            <p className="font-medium text-ink mt-0.5">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs text-ink-secondary">Role</p>
            <span
              className={
                user?.role === 'admin'
                  ? 'badge bg-purple-100 text-purple-800 mt-1'
                  : 'badge badge-info mt-1'
              }
            >
              {user?.role}
            </span>
          </div>
        </div>
      </div>

      {/* Loyalty Rules */}
      <LoyaltySettings isAdmin={isAdmin} />

      {/* Operational Info */}
      <div className="card p-6 space-y-2">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-brand" />
          <h3 className="text-base font-semibold text-ink">Gym Calendar Configuration</h3>
        </div>
        <p className="text-sm text-ink-secondary">
          Daily attendance cutoffs, expiry calculations, and renewal reminders use the backend&apos;s
          configured <code className="px-1.5 py-0.5 rounded bg-slate-100 text-xs">GYM_TIMEZONE</code>{' '}
          environment variable (default: <strong>Asia/Kolkata</strong>).
        </p>
      </div>
    </div>
  );
}

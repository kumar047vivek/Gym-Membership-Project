import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  CalendarCheck,
  Award,
  Share2,
  ClipboardList,
  ShieldCheck,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export default function Sidebar({ isOpen, onClose }) {
  const { isAdmin } = useAuth();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/members', label: 'Members', icon: Users },
    { to: '/memberships', label: 'Memberships', icon: CreditCard },
    { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/loyalty', label: 'Loyalty', icon: Award },
    { to: '/referrals', label: 'Referrals', icon: Share2 },
    { to: '/plans', label: 'Membership Plans', icon: ClipboardList },
    ...(isAdmin
      ? [{ to: '/staff', label: 'Staff Management', icon: ShieldCheck }]
      : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-slate-300 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800">
          <NavLink to="/" className="flex items-center gap-2.5" onClick={onClose}>
            <img src="/logo.svg" alt="FitTrack" className="h-9 w-auto" />
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800">
          <div className="rounded-lg bg-slate-800/70 px-3 py-2.5 text-xs text-slate-400">
            <p className="font-semibold text-slate-200">FitTrack Admin</p>
            <p className="mt-0.5">Gym Membership & Loyalty</p>
          </div>
        </div>
      </aside>
    </>
  );
}

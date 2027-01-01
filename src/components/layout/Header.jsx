import { Menu, LogOut, UserCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/formatters';

export default function Header({ onMenuClick, pageTitle = 'Dashboard' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="p-2 rounded-lg text-ink-secondary hover:bg-slate-100 hover:text-ink lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-ink truncate">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2.5 pr-3 border-r border-line">
          <div className="w-8 h-8 rounded-full bg-brand-light text-brand-hover font-semibold text-xs flex items-center justify-center">
            {user?.name ? getInitials(user.name) : <UserCircle className="w-5 h-5" />}
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-sm font-medium text-ink">{user?.name}</p>
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-secondary">
              {user?.role}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-ink-secondary hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Log out"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

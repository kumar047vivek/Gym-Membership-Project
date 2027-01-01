import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const ROUTE_TITLES = [
  { path: '/', title: 'Dashboard', exact: true },
  { path: '/members/new', title: 'Add New Member', exact: true },
  { path: '/members', title: 'Members' },
  { path: '/memberships', title: 'Memberships & Renewals' },
  { path: '/attendance', title: 'Attendance Check-In' },
  { path: '/loyalty', title: 'Loyalty Points' },
  { path: '/referrals', title: 'Referrals' },
  { path: '/plans', title: 'Membership Plans' },
  { path: '/staff', title: 'Staff Management' },
  { path: '/settings', title: 'Settings' },
];

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  const matched = ROUTE_TITLES.find((r) =>
    r.exact ? pathname === r.path : pathname.startsWith(r.path)
  );
  const pageTitle = matched?.title || 'FitTrack';

  return (
    <div className="min-h-screen bg-canvas flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Header
          pageTitle={pageTitle}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

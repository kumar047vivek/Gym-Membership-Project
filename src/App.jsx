import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import MainLayout from './components/layout/MainLayout';
import Loader from './components/common/Loader';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Members = lazy(() => import('./pages/Members'));
const AddMember = lazy(() => import('./pages/AddMember'));
const EditMember = lazy(() => import('./pages/EditMember'));
const MemberProfile = lazy(() => import('./pages/MemberProfile'));
const Attendance = lazy(() => import('./pages/Attendance'));
const Memberships = lazy(() => import('./pages/Memberships'));
const MembershipPlans = lazy(() => import('./pages/MembershipPlans'));
const Loyalty = lazy(() => import('./pages/Loyalty'));
const Referrals = lazy(() => import('./pages/Referrals'));
const StaffManagement = lazy(() => import('./pages/StaffManagement'));
const Settings = lazy(() => import('./pages/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '0.75rem',
              background: '#111827',
              color: '#F8FAFC',
              fontSize: '0.875rem',
            },
            success: {
              iconTheme: { primary: '#16A34A', secondary: '#FFFFFF' },
            },
            error: {
              iconTheme: { primary: '#DC2626', secondary: '#FFFFFF' },
            },
          }}
        />
        <Suspense fallback={<Loader fullScreen label="Loading FitTrack..." />}>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/members" element={<Members />} />
              <Route path="/members/new" element={<AddMember />} />
              <Route path="/members/:id" element={<MemberProfile />} />
              <Route path="/members/:id/edit" element={<EditMember />} />
              <Route path="/memberships" element={<Memberships />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/loyalty" element={<Loyalty />} />
              <Route path="/referrals" element={<Referrals />} />
              <Route path="/plans" element={<MembershipPlans />} />
              <Route path="/settings" element={<Settings />} />
              <Route
                path="/staff"
                element={
                  <ProtectedRoute requireAdmin>
                    <StaffManagement />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

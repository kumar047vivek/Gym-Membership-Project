import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/formatters';
import Button from '../components/common/Button';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    const dest = location.state?.from?.pathname || '/';
    return <Navigate to={dest} replace />;
  }

  const onSubmit = async (values) => {
    setApiError('');
    setSubmitting(true);
    try {
      const user = await login({
        email: values.email.trim(),
        password: values.password,
      });
      toast.success(`Welcome back, ${user.name}!`);
      const dest = location.state?.from?.pathname || '/';
      navigate(dest, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password');
      setApiError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-sidebar text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10">
          <img src="/logo.svg" alt="FitTrack" className="h-10 w-auto" />
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Manage members, attendance, and loyalty in one place.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            FitTrack gives gym owners and authorized staff a centralized workspace for
            membership renewals, interactive attendance calendars, streaks, referrals, and
            real-time insights.
          </p>
          <ul className="space-y-3 pt-2">
            {[
              'Date-accurate membership expiry & renewal reminders',
              'Interactive attendance calendars with streak tracking',
              'Idempotent loyalty points & referral rewards',
              'Role-based access control for owners and staff',
            ].map((text) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          FitTrack · Authorized Staff Portal
        </p>
      </div>

      {/* Right login form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <div className="inline-flex items-center px-4 py-2 rounded-xl bg-sidebar">
              <img src="/logo.svg" alt="FitTrack" className="h-8 w-auto" />
            </div>
          </div>

          <div className="card p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-ink">Staff Sign In</h2>
              <p className="text-sm text-ink-secondary mt-1">
                Enter your authorized gym credentials to access FitTrack.
              </p>
            </div>

            {apiError && (
              <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {apiError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-ink mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@yourgym.com"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-lg border bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand ${
                      errors.email ? 'border-red-400' : 'border-line'
                    }`}
                    {...register('email', {
                      required: 'Email address is required',
                      pattern: {
                        value: /^\S+@\S+\.\S+$/,
                        message: 'Enter a valid email address',
                      },
                    })}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-ink mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-lg border bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand ${
                      errors.password ? 'border-red-400' : 'border-line'
                    }`}
                    {...register('password', {
                      required: 'Password is required',
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full mt-2"
                loading={submitting}
              >
                Sign In to Dashboard
              </Button>
            </form>

            <p className="text-center text-xs text-ink-secondary mt-6">
              Access is restricted to gym administrators and authorized staff. Contact your
              administrator if you need an account.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

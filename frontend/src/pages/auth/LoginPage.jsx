import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/reportApi';
import { useAuth } from '../../hooks/useAuth';

function getLandingPath(roleName) {
  if (roleName === 'CUSTOMER') return '/customer';
  return '/staff';
}

export default function LoginPage() {
  const { isAuthenticated, user, login, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const from = location.state?.from;
  const safeFrom = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAuthenticated && user?.role?.name) {
    const dest = user.role.name === 'CUSTOMER' && safeFrom ? safeFrom : getLandingPath(user.role.name);
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await authApi.login({ email: email.trim(), password });
      const { token, user: loggedInUser } = res.data?.data || {};
      if (!token || !loggedInUser) {
        throw new Error('Unexpected login response from server.');
      }

      login(token, loggedInUser);
      const dest =
        loggedInUser.role?.name === 'CUSTOMER' && safeFrom
          ? safeFrom
          : getLandingPath(loggedInUser.role?.name);
      navigate(dest, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <img
            src="/assets/logo.png"
            alt="Ruwanara Royal Majestry logo"
            className="mx-auto h-16 w-16 rounded-full object-cover shadow-md ring-2 ring-[#C5A46D]/60"
          />
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Sign In</h1>
          <p className="mt-1 text-sm text-stone-500">
            Ruwanara Royal Majestry — Customer, Staff &amp; Admin Portal
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-stone-700">
              Email Address
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-medium text-stone-700">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-medium text-royal-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-10 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-500">
          New guest?{' '}
          <Link to="/register" className="font-medium text-royal-700 hover:underline">
            Create a customer account
          </Link>
        </p>
      </div>
    </div>
  );
}

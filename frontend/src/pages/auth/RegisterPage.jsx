import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Phone } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/reportApi';
import { useAuth } from '../../hooks/useAuth';

export default function RegisterPage() {
  const { isAuthenticated, user, login, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    country: 'Sri Lanka',
    address: '',
    passportOrNic: '',
    password: '',
    confirmPassword: '',
    marketingOptIn: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAuthenticated && user?.role?.name) {
    return <Navigate to={user.role.name === 'CUSTOMER' ? '/customer' : '/staff'} replace />;
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        country: form.country.trim() || undefined,
        address: form.address.trim() || undefined,
        passportOrNic: form.passportOrNic.trim() || undefined,
        password: form.password,
        marketingOptIn: form.marketingOptIn,
      });

      const { token, user: createdUser } = res.data?.data || {};
      if (!token || !createdUser) {
        throw new Error('Unexpected registration response from server.');
      }

      login(token, createdUser);
      navigate('/customer', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Unable to register. Please verify your details.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-xl items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <img
            src="/assets/logo.png"
            alt="Ruwanara Royal Majestry logo"
            className="mx-auto h-16 w-16 rounded-full object-cover shadow-md ring-2 ring-[#C5A46D]/60"
          />
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Create Customer Account</h1>
          <p className="mt-1 text-sm text-stone-500">
            Register to book rooms, reserve wedding &amp; conference halls, and track requests.
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-firstName" className="block text-xs font-medium text-stone-700">
                First Name *
              </label>
              <input
                id="reg-firstName"
                type="text"
                required
                value={form.firstName}
                onChange={(e) => updateField('firstName', e.target.value)}
                placeholder="Kasundi"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-lastName" className="block text-xs font-medium text-stone-700">
                Last Name *
              </label>
              <input
                id="reg-lastName"
                type="text"
                required
                value={form.lastName}
                onChange={(e) => updateField('lastName', e.target.value)}
                placeholder="Samarajeewa"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-stone-700">
                Email Address *
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="guest@example.com"
                  className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-stone-700">
                Phone Number *
              </label>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-country" className="block text-xs font-medium text-stone-700">
                Country
              </label>
              <input
                id="reg-country"
                type="text"
                value={form.country}
                onChange={(e) => updateField('country', e.target.value)}
                placeholder="Sri Lanka"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-nic" className="block text-xs font-medium text-stone-700">
                NIC / Passport Number
              </label>
              <input
                id="reg-nic"
                type="text"
                value={form.passportOrNic}
                onChange={(e) => updateField('passportOrNic', e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-address" className="block text-xs font-medium text-stone-700">
              Address
            </label>
            <input
              id="reg-address"
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Street, City (optional)"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-stone-700">
                Password *
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="Min 8 chars, letter & number"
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

            <div>
              <label htmlFor="reg-confirmPassword" className="block text-xs font-medium text-stone-700">
                Confirm Password *
              </label>
              <input
                id="reg-confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                placeholder="Re-enter password"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={form.marketingOptIn}
              onChange={(e) => updateField('marketingOptIn', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-stone-300 text-royal-700 focus:ring-royal-700"
            />
            <span>
              Send me seasonal offers, wedding &amp; dining promotions, and exclusive hotel discounts via email.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800 disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-royal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

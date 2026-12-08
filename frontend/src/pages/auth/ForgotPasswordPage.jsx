import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Mail } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/reportApi';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmittedMessage('');
    setSubmitting(true);

    try {
      const res = await authApi.forgotPassword({ email: email.trim() });
      setSubmittedMessage(
        res.data?.message ||
          'If an account exists with this email, password reset instructions have been sent.'
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to process password reset request.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-royal-50 text-royal-700">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Forgot Password</h1>
          <p className="mt-1 text-sm text-stone-500">
            Enter your account email and we will send you a password reset link.
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {submittedMessage && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <p>{submittedMessage}</p>
            <p className="mt-2 text-xs text-emerald-700">
              Already have a reset token?{' '}
              <Link to="/reset-password" className="font-semibold underline">
                Reset password here
              </Link>
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-stone-700">
              Email Address
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-royal-700 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-royal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-royal-800 disabled:opacity-60"
          >
            {submitting ? 'Sending link...' : 'Send Reset Instructions'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-medium text-royal-700 hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Lock, Save, UserCheck } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { customerApi } from '../../api/customerApi';
import { extractApiError } from '../../api/reportApi';
import { useAuth } from '../../hooks/useAuth';

export default function CustomerProfilePage() {
  const { setUser } = useAuth();

  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    country: '',
    address: '',
    passportOrNic: '',
    marketingOptIn: false,
    email: '',
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await customerApi.getProfile();
        const c = res.data?.data?.customer;
        if (active && c) {
          setProfile({
            firstName: c.firstName || '',
            lastName: c.lastName || '',
            phone: c.phone || '',
            country: c.country || '',
            address: c.address || '',
            passportOrNic: c.passportOrNic || '',
            marketingOptIn: Boolean(c.marketingOptIn),
            email: c.user?.email || '',
          });
        }
      } catch (err) {
        if (active) setProfileError(extractApiError(err, 'Failed to load profile.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    setProfileError('');

    try {
      const res = await customerApi.updateProfile({
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        phone: profile.phone.trim(),
        country: profile.country.trim() || null,
        address: profile.address.trim() || null,
        passportOrNic: profile.passportOrNic.trim() || null,
        marketingOptIn: profile.marketingOptIn,
      });

      const updated = res.data?.data?.customer;
      if (updated) {
        setUser((prev) =>
          prev
            ? {
                ...prev,
                customer: {
                  ...prev.customer,
                  id: updated.id,
                  firstName: updated.firstName,
                  lastName: updated.lastName,
                },
              }
            : prev
        );
      }
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileError(extractApiError(err, 'Unable to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwdMsg('');
    setPwdError('');

    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }

    setSavingPwd(true);
    try {
      const res = await authApi.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdMsg(res.data?.message || 'Password updated successfully.');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwdError(extractApiError(err, 'Unable to change password.'));
    } finally {
      setSavingPwd(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-stone-600">Loading profile...</p>;
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-200 pb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
          <UserCheck className="h-6 w-6 text-royal-700" />
          My Profile &amp; Preferences
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Keep your contact details and promotional email preferences up to date.
        </p>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="space-y-4">
        {profileMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {profileMsg}
          </div>
        )}
        {profileError && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {profileError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-700">First Name *</label>
            <input
              type="text"
              required
              value={profile.firstName}
              onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Last Name *</label>
            <input
              type="text"
              required
              value={profile.lastName}
              onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-700">Account Email</label>
            <input
              type="email"
              disabled
              value={profile.email}
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-sm text-stone-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Phone Number *</label>
            <input
              type="tel"
              required
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-700">Country</label>
            <input
              type="text"
              value={profile.country}
              onChange={(e) => setProfile((p) => ({ ...p, country: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Passport / NIC</label>
            <input
              type="text"
              value={profile.passportOrNic}
              onChange={(e) => setProfile((p) => ({ ...p, passportOrNic: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700">Address</label>
          <input
            type="text"
            value={profile.address}
            onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-lg border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={profile.marketingOptIn}
            onChange={(e) => setProfile((p) => ({ ...p, marketingOptIn: e.target.checked }))}
            className="mt-0.5 h-4 w-4 rounded border-stone-300 text-royal-700 focus:ring-royal-700"
          />
          <span>
            Receive promotional offers, seasonal packages, and hotel news via email.
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Change Password Section */}
      <div className="border-t border-stone-200 pt-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900">
          <Lock className="h-5 w-5 text-royal-700" />
          Change Password
        </h2>
        <form onSubmit={handleChangePassword} className="mt-4 max-w-md space-y-3">
          {pwdMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              {pwdMsg}
            </div>
          )}
          {pwdError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {pwdError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700">Current Password</label>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Min 8 chars, letter & number"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-60"
          >
            {savingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

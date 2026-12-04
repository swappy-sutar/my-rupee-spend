import {
  CalendarHeart,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Lock,
  LogOut,
  Settings,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { useAuthStore } from '../store/useAuthStore';
import { zodResolver } from '../utils/zodResolver';
import { changePasswordSchema, updateProfileSchema } from '../validation/authSchemas';

export function ProfilePage() {
  const { user, updateProfile, changePassword, logoutUser, logoutAllUsers } = useAuthStore();

  const [profileFeedback, setProfileFeedback] = useState(null);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const profileForm = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user?.name || '',
      timezone: user?.timezone || 'Asia/Kolkata',
    },
  });

  const passwordForm = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    setProfileFeedback(null);
    try {
      await updateProfile(values);
      setProfileFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileFeedback({ type: 'error', text: err?.message || 'Failed to update profile.' });
    }
  };

  const onChangePassword = async (values) => {
    setPasswordFeedback(null);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      setPasswordFeedback({
        type: 'success',
        text: 'Password updated. All other sessions were signed out.',
      });
    } catch (err) {
      setPasswordFeedback({ type: 'error', text: err?.message || 'Failed to change password.' });
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await logoutAllUsers();
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      <Link
        to="/intimacy"
        className="sw-card flex items-center justify-between gap-3 p-4 transition hover:border-sw-primary/40"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sw-accentSubtle text-sw-primary">
            <Lock className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-sw-text">Intimacy Tracker</p>
            <p className="text-xs text-sw-muted">Private personal journal &amp; consent settings</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-sw-muted" />
      </Link>

      <Link
        to="/menstrual-tracker"
        className="sw-card flex items-center justify-between gap-3 p-4 transition hover:border-sw-primary/40"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/10 text-pink-500">
            <CalendarHeart className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-sw-text">Menstrual Cycle Tracker</p>
            <p className="text-xs text-sw-muted">Private cycle logs, symptoms &amp; insights</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-sw-muted" />
      </Link>

      <Link
        to="/settings"
        className="sw-card flex items-center justify-between gap-3 p-4 transition hover:border-sw-primary/40 lg:hidden"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sw-brandSoft text-sw-primary">
            <Settings className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-sw-text">Settings</p>
            <p className="text-xs text-sw-muted">Theme, App Lock, Fingerprint &amp; privacy</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-sw-muted" />
      </Link>

      <section className="sw-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sw-brandSoft text-sw-primary">
            <User className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-sw-text">Profile Settings</h2>
            <p className="text-xs text-sw-muted">
              {user?.email} &bull; Currency: {user?.defaultCurrency}
            </p>
          </div>
        </div>

        {profileFeedback && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
              profileFeedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
            }`}
          >
            {profileFeedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{profileFeedback.text}</span>
          </div>
        )}

        <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-sw-text">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                className="sw-input"
                {...profileForm.register('name')}
              />
              {profileForm.formState.errors.name && (
                <p className="mt-1 text-xs text-rose-500">
                  {profileForm.formState.errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-timezone"
                className="mb-1.5 block text-sm font-medium text-sw-text"
              >
                Timezone
              </label>
              <Controller
                control={profileForm.control}
                name="timezone"
                render={({ field }) => (
                  <Select
                    id="profile-timezone"
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                      { value: 'UTC', label: 'UTC' },
                      { value: 'Asia/Dubai', label: 'Asia/Dubai' },
                      { value: 'Asia/Singapore', label: 'Asia/Singapore' },
                    ]}
                  />
                )}
              />
              {profileForm.formState.errors.timezone && (
                <p className="mt-1 text-xs text-rose-500">
                  {profileForm.formState.errors.timezone.message}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
            Save changes
          </Button>
        </form>
      </section>

      <section className="sw-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sw-brandSoft text-sw-primary">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-sw-text">Change Password</h2>
            <p className="text-xs text-sw-muted">
              Updating your password revokes refresh tokens on all other devices
            </p>
          </div>
        </div>

        {passwordFeedback && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
              passwordFeedback.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
            }`}
          >
            {passwordFeedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{passwordFeedback.text}</span>
          </div>
        )}

        <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="currentPassword"
              className="mb-1.5 block text-sm font-medium text-sw-text"
            >
              Current password
            </label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              className="sw-input"
              {...passwordForm.register('currentPassword')}
            />
            {passwordForm.formState.errors.currentPassword && (
              <p className="mt-1 text-xs text-rose-500">
                {passwordForm.formState.errors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="newPassword" className="mb-1.5 block text-sm font-medium text-sw-text">
                New password
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                className="sw-input"
                {...passwordForm.register('newPassword')}
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1 text-xs text-rose-500">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmNewPassword"
                className="mb-1.5 block text-sm font-medium text-sw-text"
              >
                Confirm new password
              </label>
              <input
                id="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                className="sw-input"
                {...passwordForm.register('confirmNewPassword')}
              />
              {passwordForm.formState.errors.confirmNewPassword && (
                <p className="mt-1 text-xs text-rose-500">
                  {passwordForm.formState.errors.confirmNewPassword.message}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" isLoading={passwordForm.formState.isSubmitting}>
            Update password
          </Button>
        </form>
      </section>

      <section className="sw-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sw-brandSoft text-sw-primary">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-sw-text">Session Controls</h2>
            <p className="text-xs text-sw-muted">Manage active login sessions</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={logoutUser}>
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </Button>
          <Button variant="danger" isLoading={isLoggingOutAll} onClick={handleLogoutAll}>
            Sign out all devices
          </Button>
        </div>
      </section>
    </div>
  );
}

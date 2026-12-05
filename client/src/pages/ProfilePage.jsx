import {
  CalendarHeart,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Lock,
  LogOut,
  Settings,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { BottomSheet } from '../components/ui/BottomSheet';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { useAuthStore } from '../store/useAuthStore';
import { zodResolver } from '../utils/zodResolver';
import { changePasswordSchema, updateProfileSchema } from '../validation/authSchemas';

export function ProfilePage() {
  const { user, updateProfile, changePassword, logoutUser, logoutAllUsers } = useAuthStore();

  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const profileForm = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user?.name || '',
      gender: user?.gender || 'female',
      timezone: user?.timezone || 'Asia/Kolkata',
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name || '',
        gender: user.gender || 'female',
        timezone: user.timezone || 'Asia/Kolkata',
      });
    }
  }, [user, profileForm]);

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
    <div className="mx-auto max-w-2xl space-y-3 pb-20 sm:pb-6">
      <div className="space-y-3">
        {/* Top User Profile Card */}
        <div className="sw-card relative overflow-hidden p-3.5 sm:p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-30 blur-2xl"
            style={{
              background: 'radial-gradient(circle, #8B5CF6 0%, #EC4899 65%, transparent 80%)',
            }}
          />
          <div className="relative flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 text-lg font-bold text-white shadow-lg shadow-purple-600/25 ring-2 ring-purple-400/30">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-bold tracking-tight text-sw-text">
                  {user?.name || 'User'}
                </h1>
                <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Verified
                </span>
              </div>
              <p className="truncate text-xs text-sw-muted">{user?.email}</p>
              <p className="mt-0.5 text-[11px] font-medium text-sw-muted/90">
                {user?.defaultCurrency || 'INR'} &bull; {user?.timezone || 'Asia/Kolkata'}
              </p>
            </div>
          </div>
        </div>

        {/* Grouped Account & Modules Menu */}
        <div className="sw-card divide-y divide-sw-border overflow-hidden">
          <button
            type="button"
            onClick={() => setIsProfileSettingsOpen(true)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-sw-accentSubtle/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                <User className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-sw-text">Profile Settings</p>
                <p className="text-[11px] text-sw-muted">Update name, timezone, password &amp; sessions</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-sw-muted" />
          </button>

          <Link
            to="/intimacy"
            className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sw-accentSubtle/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-400">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-sw-text">Our Little Secrets</p>
                <p className="text-[11px] text-sw-muted">Private personal journal &amp; consent settings</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-sw-muted" />
          </Link>

          <Link
            to="/menstrual-tracker"
            className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sw-accentSubtle/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
                <CalendarHeart className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-sw-text">
                  {user?.gender === 'male' ? "Partner's Cycle" : 'Menstrual Cycle Tracker'}
                </p>
                <p className="text-[11px] text-sw-muted">
                  {user?.gender === 'male'
                    ? "View partner's cycle & predictions (read-only)"
                    : 'Private cycle logs, symptoms & insights'}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-sw-muted" />
          </Link>

          <Link
            to="/personal-habits"
            className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sw-accentSubtle/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-sw-text">Personal Habits</p>
                <p className="text-[11px] text-sw-muted">Solo wellness logs, stats &amp; partner sharing</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-sw-muted" />
          </Link>

          <Link
            to="/settings"
            className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sw-accentSubtle/50 lg:hidden"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                <Settings className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-sw-text">Settings</p>
                <p className="text-[11px] text-sw-muted">Theme, App Lock, Fingerprint &amp; privacy</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-sw-muted" />
          </Link>
        </div>

        {/* Quick Sign Out */}
        <button
          type="button"
          onClick={logoutUser}
          className="sw-card flex w-full items-center justify-center gap-2 border-rose-500/20 py-3 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>

      {/* App Version & Footer Info (fixed bottom center on mobile) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-10 flex flex-col items-center gap-1 text-center lg:static lg:pt-4">
        <BrandLogo size="sm" subtitle="Personal & Couple Finance" />
        <p className="text-[11px] text-sw-muted">
          App Version 1.0.0 &bull; Encrypted Private Vault
        </p>
      </div>

      <BottomSheet
        isOpen={isProfileSettingsOpen}
        title="Profile Settings"
        subtitle={`${user?.email || ''} • Currency: ${user?.defaultCurrency || 'INR'}`}
        onClose={() => setIsProfileSettingsOpen(false)}
        maxWidth="sm:max-w-xl"
      >
        <div className="space-y-6">
          <section className="space-y-4">
            {profileFeedback && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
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
                  <label className="mb-1.5 block text-sm font-medium text-sw-text">Gender</label>
                  <Controller
                    control={profileForm.control}
                    name="gender"
                    render={({ field }) => (
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: 'female', label: 'Female' },
                          { value: 'male', label: 'Male' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => field.onChange(opt.value)}
                            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                              field.value === opt.value
                                ? 'border-sw-primary bg-sw-primary/15 text-sw-primary'
                                : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  />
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

          <section className="space-y-4 border-t border-sw-border pt-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sw-brandSoft text-sw-primary">
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-sw-text">Change Password</h3>
                <p className="text-[11px] text-sw-muted">
                  Updating your password revokes refresh tokens on all other devices
                </p>
              </div>
            </div>

            {passwordFeedback && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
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

          <section className="space-y-3 border-t border-sw-border pt-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sw-brandSoft text-sw-primary">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-sw-text">Session Controls</h3>
                <p className="text-[11px] text-sw-muted">Manage active login sessions</p>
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
      </BottomSheet>
    </div>
  );
}

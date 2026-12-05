import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { PublicFooter, PublicNavbar } from '../components/layout/PublicChrome';
import { AuthBackground } from '../components/ui/AuthBackground';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Select } from '../components/ui/Select';
import { useAuthStore } from '../store/useAuthStore';
import { zodResolver } from '../utils/zodResolver';
import { registerSchema } from '../validation/authSchemas';

export function RegisterPage() {
  const navigate = useNavigate();
  const registerUser = useAuthStore((state) => state.registerUser);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      gender: 'female',
      timezone: 'Asia/Kolkata',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        gender: values.gender,
        timezone: values.timezone,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Unable to create account. Please try again.');
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-sw-bg text-sw-text">
      <AuthBackground />
      <PublicNavbar />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <div
          className="sw-card animate-auth-panel relative w-full max-w-md overflow-hidden p-6 shadow-[0_24px_80px_-16px_rgba(109,40,217,0.32)] backdrop-blur-xl sm:p-8"
          style={{ backgroundColor: 'rgb(var(--sw-surface-rgb) / 0.84)' }}
        >
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent" />
        <div className="mb-6 space-y-2">
          <BrandLogo size="lg" subtitle="INR • Asia/Kolkata defaults enabled" />
          <h1 className="pt-1 text-lg font-semibold text-sw-text">Create your account</h1>
        </div>

        {serverError && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-sw-muted">
              Full name
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              className="sw-input w-full px-3.5 py-2.5 text-sm"
              {...register('name')}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-sw-muted">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="aarav@example.com"
              className="sw-input w-full px-3.5 py-2.5 text-sm"
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-sw-muted">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min 8 chars, upper, lower & number"
                className="sw-input w-full px-3.5 py-2.5 pr-10 text-sm"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-sw-muted hover:text-sw-text"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-xs font-medium text-sw-muted"
            >
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter password"
              className="sw-input w-full px-3.5 py-2.5 text-sm"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-500">{errors.confirmPassword.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-sw-muted">Gender</label>
            <Controller
              control={control}
              name="gender"
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { value: 'female', label: 'Female' },
                    { value: 'male', label: 'Male' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => field.onChange(opt.value)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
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
            {errors.gender && (
              <p className="mt-1 text-xs text-rose-500">{errors.gender.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="timezone" className="mb-1.5 block text-xs font-medium text-sw-muted">
              Default timezone
            </label>
            <Controller
              control={control}
              name="timezone"
              render={({ field }) => (
                <Select
                  id="timezone"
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
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="sw-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-sw-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-sw-primary hover:underline">
            Sign in
          </Link>
        </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PublicFooter, PublicNavbar } from '../components/layout/PublicChrome';
import { AuthBackground } from '../components/ui/AuthBackground';
import { BrandLogo } from '../components/ui/BrandLogo';
import { useAuthStore } from '../store/useAuthStore';
import { zodResolver } from '../utils/zodResolver';
import { loginSchema } from '../validation/authSchemas';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginUser = useAuthStore((state) => state.loginUser);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectTo = location.state?.from?.pathname || '/';

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await loginUser(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Unable to sign in. Please try again.');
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
          <BrandLogo size="lg" subtitle="Manage your rupees, trips, and shared budgets" />
          <h1 className="pt-1 text-lg font-semibold text-sw-text">Sign in to your account</h1>
        </div>

        {serverError && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
                autoComplete="current-password"
                placeholder="Enter your password"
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

          <button
            type="submit"
            disabled={isSubmitting}
            className="sw-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-sw-muted">
          New to my₹spend?{' '}
          <Link to="/register" className="font-semibold text-sw-primary hover:underline">
            Create an account
          </Link>
        </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

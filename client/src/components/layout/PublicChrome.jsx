import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';

const NAV_LINKS = [
  { label: 'Features', href: '/#features' },
  { label: 'Shared Trips', href: '/#shared-trips' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'FAQ', href: '/#faq' },
];

export function PublicNavbar() {
  return (
    <header
      className="sticky top-0 z-30 border-b border-sw-border/70 backdrop-blur-xl"
      style={{ backgroundColor: 'rgb(var(--sw-bg-rgb) / 0.85)' }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-4 sm:py-3.5 md:px-8">
        <Link to="/" className="min-w-0 shrink-0">
          <div className="sm:hidden">
            <BrandLogo size="md" showSubtitle={false} />
          </div>
          <div className="hidden sm:block">
            <BrandLogo size="md" subtitle="Personal & Couple Finance" />
          </div>
        </Link>

        <nav aria-label="Public navigation" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-sm font-semibold text-sw-muted transition-colors hover:text-sw-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          <Link
            to="/login"
            className="sw-btn-secondary hidden items-center justify-center rounded-full px-4 py-2 text-sm font-semibold sm:inline-flex"
          >
            Sign in
          </Link>

          <Link
            to="/register"
            className="sw-btn-primary inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold shadow-lg shadow-violet-600/25 sm:px-5 sm:text-sm"
          >
            <span className="sm:hidden">Get Started</span>
            <span className="hidden sm:inline">Get Started Free</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer
      className="relative z-10 border-t border-sw-border/70 py-7 backdrop-blur-md md:py-6"
      style={{ backgroundColor: 'rgb(var(--sw-bg-rgb) / 0.8)' }}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 text-center md:flex-row md:justify-between md:px-8 md:text-left">
        <Link to="/" className="shrink-0">
          <BrandLogo size="sm" />
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-sw-muted">
          <Link to="/login" className="py-1 transition-colors hover:text-sw-primary">
            Sign in
          </Link>
          <Link to="/register" className="py-1 transition-colors hover:text-sw-primary">
            Create account
          </Link>
          <a href="/#features" className="py-1 transition-colors hover:text-sw-primary">
            Features
          </a>
        </div>

        <span className="w-full border-t border-sw-border/50 pt-4 text-xs text-sw-muted md:w-auto md:border-t-0 md:pt-0">
          © 2026 my₹spend • INR &amp; IST
        </span>
      </div>
    </footer>
  );
}

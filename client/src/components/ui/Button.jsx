import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'sw-btn-primary',
  secondary: 'sw-btn-secondary',
  ghost: 'rounded-xl text-sw-muted hover:bg-sw-accentSubtle hover:text-sw-text transition',
  danger: 'rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition active:scale-[0.98]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

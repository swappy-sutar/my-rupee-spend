import appLogo from '../../assets/Glossy Purple Rupee Finance Logo-1.png';

export function BrandLogo({
  size = 'md',
  subtitle = 'Your Money. Your Journey.',
  showSubtitle = true,
  showText = true,
}) {
  const iconSize = size === 'lg' ? 'h-12 w-12 rounded-2xl p-1' : 'h-10 w-10 rounded-xl p-1';
  const titleSize = size === 'lg' ? 'text-xl' : 'text-[17px]';

  return (
    <div className="flex items-center gap-3">
      <div
        className={`relative flex shrink-0 items-center justify-center bg-gradient-to-br from-purple-500/15 via-violet-500/10 to-fuchsia-500/15 ring-1 ring-purple-500/25 shadow-md shadow-purple-600/15 ${iconSize}`}
      >
        <img
          src={appLogo}
          alt="my₹spend logo"
          className="h-full w-full rounded-lg object-contain drop-shadow-sm"
        />
      </div>

      {showText && (
        <div className="min-w-0">
          <div className={`flex items-baseline leading-none tracking-tight ${titleSize}`}>
            <span className="font-bold text-sw-text">my</span>
            <span className="bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 bg-clip-text px-[1px] font-extrabold text-transparent">
              ₹
            </span>
            <span className="font-semibold text-sw-text">spend</span>
          </div>
          {showSubtitle && subtitle && (
            <p className="mt-1 truncate text-[11px] font-medium tracking-wide text-sw-muted">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

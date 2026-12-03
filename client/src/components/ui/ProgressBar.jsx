export function ProgressBar({ percent = 0, color = null, heightClass = 'h-2' }) {
  const safePercent = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div className={`w-full overflow-hidden rounded-full bg-sw-accentSubtle ${heightClass}`}>
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{
          width: `${safePercent}%`,
          background: color || 'linear-gradient(90deg, #6D28D9 0%, #9333EA 100%)',
        }}
      />
    </div>
  );
}

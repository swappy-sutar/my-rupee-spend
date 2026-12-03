import { CategoryIcon } from '../../utils/categoryIcons';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function CategoryCard({ category, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="sw-card sw-card-hover w-full p-3.5 text-left"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: category.color || '#6D28D9' }}
          >
            <CategoryIcon name={category.icon} className="h-4 w-4" />
          </span>
          <span className="truncate text-xs font-semibold text-sw-text">{category.name}</span>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs font-bold text-sw-text">
            {formatPaiseToINR(category.totalAmountPaise || 0)}
          </p>
          <p className="text-[10px] text-sw-muted">{category.percentage ?? 0}%</p>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-sw-accentSubtle">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(100, category.percentage || 0)}%`,
            backgroundColor: category.color || '#7C3AED',
          }}
        />
      </div>
    </button>
  );
}

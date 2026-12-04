import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { PRODUCT_OPTIONS } from '../../constants/intimacyConstants';

export function ProductSelector({
  productsUsed = [],
  customProducts = [],
  onChangeProducts,
  onChangeCustomProducts,
}) {
  const [customInput, setCustomInput] = useState('');

  const toggleProduct = (val) => {
    if (productsUsed.includes(val)) {
      onChangeProducts(productsUsed.filter((p) => p !== val));
    } else {
      onChangeProducts([...productsUsed, val]);
    }
  };

  const addCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (!customProducts.includes(trimmed) && customProducts.length < 10) {
      onChangeCustomProducts([...customProducts, trimmed]);
    }
    setCustomInput('');
  };

  const removeCustom = (item) => {
    onChangeCustomProducts(customProducts.filter((p) => p !== item));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRODUCT_OPTIONS.map((opt) => {
          const active = productsUsed.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleProduct(opt.value)}
              style={
                active
                  ? {
                      background:
                        'linear-gradient(135deg, rgba(219,39,119,0.22), rgba(147,51,234,0.22))',
                      borderColor: 'var(--rm-pink)',
                      color: 'var(--rm-text)',
                    }
                  : { borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }
              }
              className="rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:opacity-90"
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Add custom product (optional)"
          maxLength={60}
          className="sw-input flex-1 py-2 text-xs"
        />
        <button
          type="button"
          onClick={addCustom}
          className="sw-btn-secondary inline-flex shrink-0 items-center gap-1 px-3 py-2 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>

      {customProducts.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {customProducts.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full border border-sw-primary/30 bg-sw-accentSubtle px-2.5 py-0.5 text-xs font-medium text-sw-primary"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => removeCustom(item)}
                aria-label={`Remove ${item}`}
                className="rounded-full p-0.5 hover:bg-sw-primary/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

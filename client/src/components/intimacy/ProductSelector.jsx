import { ChevronDown, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { PRODUCT_GROUPS } from '../../constants/intimacyConstants';

export function ProductSelector({
  productsUsed = [],
  customProducts = [],
  onChangeProducts,
  onChangeCustomProducts,
}) {
  const [customInput, setCustomInput] = useState('');
  const [expandedGroups, setExpandedGroups] = useState(() => {
    const initial = new Set();
    for (const g of PRODUCT_GROUPS) {
      if ((g.items || []).some((o) => productsUsed.includes(o.value))) {
        initial.add(g.group);
      }
    }
    if (initial.size === 0 && PRODUCT_GROUPS.length > 0) {
      initial.add(PRODUCT_GROUPS[0].group);
    }
    return initial;
  });

  const toggleGroup = (groupName) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  };

  const toggleProduct = (productValue) => {
    if (!onChangeProducts) return;
    if (productsUsed.includes(productValue)) {
      onChangeProducts(productsUsed.filter((v) => v !== productValue));
    } else {
      onChangeProducts([...productsUsed, productValue]);
    }
  };

  const addCustom = () => {
    const cleaned = customInput.trim();
    if (!cleaned || !onChangeCustomProducts) return;
    if (!customProducts.some((v) => v.toLowerCase() === cleaned.toLowerCase())) {
      onChangeCustomProducts([...customProducts, cleaned]);
    }
    setCustomInput('');
  };

  const removeCustom = (item) => {
    if (!onChangeCustomProducts) return;
    onChangeCustomProducts(customProducts.filter((v) => v !== item));
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-2">
        {PRODUCT_GROUPS.map((group) => {
          const items = group.items || [];
          const isOpen = expandedGroups.has(group.group);
          const selectedInGroup = items.filter((o) => productsUsed.includes(o.value)).length;

          return (
            <div
              key={group.group}
              className="overflow-hidden rounded-xl border transition-colors"
              style={{
                borderColor:
                  selectedInGroup > 0 ? 'rgba(244, 114, 182, 0.45)' : 'var(--rm-border)',
                background: 'var(--rm-surface)',
              }}
            >
              <button
                type="button"
                onClick={() => toggleGroup(group.group)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-semibold tracking-wide"
                    style={{ color: 'var(--rm-text)' }}
                  >
                    {group.group}
                  </span>
                  {selectedInGroup > 0 && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        background: 'rgba(244, 114, 182, 0.2)',
                        color: 'var(--rm-pink)',
                      }}
                    >
                      {selectedInGroup} selected
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  style={{ color: 'var(--rm-muted)' }}
                />
              </button>

              {isOpen && (
                <div
                  className="flex flex-wrap gap-1.5 border-t px-3 py-2.5"
                  style={{ borderColor: 'var(--rm-border)' }}
                >
                  {items.map((opt) => {
                    const active = productsUsed.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleProduct(opt.value)}
                        className="rounded-full border px-2.5 py-1 text-xs font-medium transition-all"
                        style={{
                          borderColor: active
                            ? 'rgba(244, 114, 182, 0.7)'
                            : 'var(--rm-border)',
                          background: active
                            ? 'linear-gradient(135deg, rgba(244, 114, 182, 0.22), rgba(112, 29, 67, 0.4))'
                            : 'transparent',
                          color: active ? 'var(--rm-pink)' : 'var(--rm-text)',
                          boxShadow: active ? '0 0 10px rgba(244, 114, 182, 0.18)' : 'none',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {customProducts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {customProducts.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium"
              style={{
                borderColor: 'rgba(196, 181, 253, 0.5)',
                background: 'rgba(196, 181, 253, 0.14)',
                color: 'var(--rm-lavender)',
              }}
            >
              {item}
              <button
                type="button"
                onClick={() => removeCustom(item)}
                aria-label={`Remove ${item}`}
                className="rounded-full p-0.5 transition hover:bg-white/10"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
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
          className="sw-input min-w-0 flex-1 py-2 text-sm"
        />
        <button
          type="button"
          onClick={addCustom}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition"
          style={{
            borderColor: 'var(--rm-border)',
            background: 'var(--rm-surface)',
            color: 'var(--rm-text)',
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}

import { Banknote, CreditCard, Landmark, MoreHorizontal, Smartphone, Wallet } from 'lucide-react';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';

const METHOD_ICONS = {
  upi: Smartphone,
  cash: Banknote,
  debit_card: CreditCard,
  credit_card: Wallet,
  bank_transfer: Landmark,
  other: MoreHorizontal,
};

export function PaymentMethodSelector({ value, onChange, error }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-sw-muted">Payment method</label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PAYMENT_METHODS.map((method) => {
          const Icon = METHOD_ICONS[method.value] || MoreHorizontal;
          const isSelected = value === method.value;

          return (
            <button
              key={method.value}
              type="button"
              onClick={() => onChange(method.value)}
              style={
                isSelected
                  ? { backgroundColor: 'var(--primary)', borderColor: 'var(--primary)', color: '#ffffff' }
                  : { backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-primary)' }
              }
              className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition active:scale-95 ${
                isSelected
                  ? 'border-sw-primary bg-sw-primary text-white shadow-sm'
                  : 'border-sw-border bg-sw-surface text-sw-text hover:bg-sw-accentSubtle/50'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{method.label}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

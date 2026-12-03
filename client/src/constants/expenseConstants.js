export const PAYMENT_METHODS = Object.freeze([
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'other', label: 'Other' },
]);

export const PAYMENT_METHOD_LABELS = Object.freeze(
  Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label]))
);

export const EXPENSE_SORT_OPTIONS = Object.freeze([
  { value: 'expenseDate:desc', label: 'Date: Newest first' },
  { value: 'expenseDate:asc', label: 'Date: Oldest first' },
  { value: 'amountPaise:desc', label: 'Amount: High to Low' },
  { value: 'amountPaise:asc', label: 'Amount: Low to High' },
]);

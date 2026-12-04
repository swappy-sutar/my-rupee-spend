export const PARTNER_TRANSFER_TYPES = [
  { value: 'LOAN', label: 'Loan (Repayable)' },
  { value: 'GIFT', label: 'Gift (No Repayment)' },
  { value: 'SUPPORT', label: 'Support (Optional Return)' },
  { value: 'ADVANCE', label: 'Advance (For Expenses)' },
  { value: 'SAVING', label: 'Saving (Shared Savings)' },
  { value: 'SPLIT', label: 'Split (Shared Expense)' },
  { value: 'HOUSEHOLD', label: 'Household (Home & Bills)' },
  { value: 'TRIP', label: 'Trip (Travel & Dates)' },
  { value: 'INVESTMENT', label: 'Investment (SIP / Gold / FD)' },
  { value: 'EMERGENCY', label: 'Emergency (Rainy Day Fund)' },
  { value: 'GOAL', label: 'Goal (Home / Car / Wedding)' },
  { value: 'ALLOWANCE', label: 'Allowance (Personal Spend)' },
  { value: 'MEDICAL', label: 'Medical (Health & Care)' },
  { value: 'CELEBRATION', label: 'Celebration (Anniversary / Birthday)' },
  { value: 'OTHER', label: 'Other (General Transfer)' },
];

export const NON_REPAYABLE_TRANSFER_TYPES = new Set([
  'GIFT',
  'SAVING',
  'HOUSEHOLD',
  'TRIP',
  'INVESTMENT',
  'EMERGENCY',
  'GOAL',
  'ALLOWANCE',
  'MEDICAL',
  'CELEBRATION',
  'OTHER',
]);

export function isNonRepayableTransferType(transferType) {
  return NON_REPAYABLE_TRANSFER_TYPES.has(transferType);
}

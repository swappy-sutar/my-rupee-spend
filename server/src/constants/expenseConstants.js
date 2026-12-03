export const PAYMENT_METHODS = Object.freeze([
  'cash',
  'upi',
  'debit_card',
  'credit_card',
  'bank_transfer',
  'other',
]);

export const EXPENSE_SORT_FIELDS = Object.freeze({
  expenseDate: 'expenseDate',
  amountPaise: 'amountPaise',
  createdAt: 'createdAt',
});

export const CATEGORY_ICONS = Object.freeze([
  'utensils',
  'fuel',
  'plane',
  'shopping-bag',
  'shopping-cart',
  'receipt',
  'home',
  'heart-pulse',
  'film',
  'graduation-cap',
  'sparkles',
  'wrench',
  'tag',
  'briefcase',
  'laptop',
  'building-2',
  'trending-up',
  'indian-rupee',
  'coffee',
  'car',
  'bus',
  'gift',
  'gamepad-2',
  'dumbbell',
  'smartphone',
]);

export const DEFAULT_EXPENSE_CATEGORIES = Object.freeze([
  { name: 'Food & Dining', slug: 'food-dining', type: 'expense', icon: 'utensils', color: '#F97316' },
  { name: 'Petrol & Fuel', slug: 'petrol-fuel', type: 'expense', icon: 'fuel', color: '#EA580C' },
  { name: 'Travel', slug: 'travel', type: 'expense', icon: 'plane', color: '#8B5CF6' },
  { name: 'Shopping', slug: 'shopping', type: 'expense', icon: 'shopping-bag', color: '#EC4899' },
  { name: 'Groceries', slug: 'groceries', type: 'expense', icon: 'shopping-cart', color: '#22C55E' },
  { name: 'Bills & Utilities', slug: 'bills-utilities', type: 'expense', icon: 'receipt', color: '#EAB308' },
  { name: 'Rent', slug: 'rent', type: 'expense', icon: 'home', color: '#6366F1' },
  { name: 'Medical', slug: 'medical', type: 'expense', icon: 'heart-pulse', color: '#EF4444' },
  { name: 'Entertainment', slug: 'entertainment', type: 'expense', icon: 'film', color: '#14B8A6' },
  { name: 'Education', slug: 'education', type: 'expense', icon: 'graduation-cap', color: '#0EA5E9' },
  { name: 'Personal Care', slug: 'personal-care', type: 'expense', icon: 'sparkles', color: '#D946EF' },
  { name: 'Vehicle Maintenance', slug: 'vehicle-maintenance', type: 'expense', icon: 'wrench', color: '#3B82F6' },
  { name: 'Other', slug: 'other', type: 'expense', icon: 'tag', color: '#64748B' },
]);

export const DEFAULT_INCOME_CATEGORIES = Object.freeze([
  { name: 'Salary', slug: 'salary', type: 'income', icon: 'briefcase', color: '#10B981' },
  { name: 'Freelancing', slug: 'freelancing', type: 'income', icon: 'laptop', color: '#06B6D4' },
  { name: 'Business', slug: 'business', type: 'income', icon: 'building-2', color: '#3B82F6' },
  { name: 'Investment Income', slug: 'investment-income', type: 'income', icon: 'trending-up', color: '#8B5CF6' },
  { name: 'Other Income', slug: 'other-income', type: 'income', icon: 'indian-rupee', color: '#14B8A6' },
]);

export const ALL_DEFAULT_CATEGORIES = Object.freeze([
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DEFAULT_INCOME_CATEGORIES,
]);

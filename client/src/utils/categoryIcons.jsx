import {
  Briefcase,
  Building2,
  Bus,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  IndianRupee,
  Laptop,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  TrendingUp,
  Utensils,
  Wrench,
} from 'lucide-react';

export const CATEGORY_ICON_MAP = Object.freeze({
  utensils: { label: 'Food', Icon: Utensils },
  fuel: { label: 'Fuel', Icon: Fuel },
  plane: { label: 'Travel', Icon: Plane },
  'shopping-bag': { label: 'Shopping', Icon: ShoppingBag },
  'shopping-cart': { label: 'Groceries', Icon: ShoppingCart },
  receipt: { label: 'Bills', Icon: Receipt },
  home: { label: 'Rent / Home', Icon: Home },
  'heart-pulse': { label: 'Medical', Icon: HeartPulse },
  film: { label: 'Entertainment', Icon: Film },
  'graduation-cap': { label: 'Education', Icon: GraduationCap },
  sparkles: { label: 'Personal Care', Icon: Sparkles },
  wrench: { label: 'Maintenance', Icon: Wrench },
  tag: { label: 'Tag / Other', Icon: Tag },
  briefcase: { label: 'Salary', Icon: Briefcase },
  laptop: { label: 'Freelance', Icon: Laptop },
  'building-2': { label: 'Business', Icon: Building2 },
  'trending-up': { label: 'Investments', Icon: TrendingUp },
  'indian-rupee': { label: 'Rupee', Icon: IndianRupee },
  coffee: { label: 'Coffee', Icon: Coffee },
  car: { label: 'Car', Icon: Car },
  bus: { label: 'Transit', Icon: Bus },
  gift: { label: 'Gift', Icon: Gift },
  'gamepad-2': { label: 'Gaming', Icon: Gamepad2 },
  dumbbell: { label: 'Fitness', Icon: Dumbbell },
  smartphone: { label: 'Mobile', Icon: Smartphone },
});

export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICON_MAP);

export const CATEGORY_COLOR_SWATCHES = Object.freeze([
  '#F97316',
  '#EF4444',
  '#EC4899',
  '#8B5CF6',
  '#6366F1',
  '#3B82F6',
  '#0EA5E9',
  '#14B8A6',
  '#22C55E',
  '#10B981',
  '#EAB308',
  '#64748B',
]);

export function CategoryIcon({ name, className = 'h-4 w-4', style }) {
  const entry = CATEGORY_ICON_MAP[name] || CATEGORY_ICON_MAP.tag;
  const Icon = entry.Icon;
  return <Icon className={className} style={style} />;
}

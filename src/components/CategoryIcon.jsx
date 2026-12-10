import {
  Briefcase, CircleEllipsis, Car, Coffee, Gamepad2, Gift, GraduationCap, HeartPulse, Home,
  PlusCircle, Plane, Receipt, ShoppingBag, Tag, TrendingUp, Utensils, Wallet,
} from 'lucide-react'

export const CATEGORY_ICONS = {
  home: Home, utensils: Utensils, car: Car, 'heart-pulse': HeartPulse, 'graduation-cap': GraduationCap,
  'gamepad-2': Gamepad2, receipt: Receipt, 'shopping-bag': ShoppingBag, 'circle-ellipsis': CircleEllipsis,
  wallet: Wallet, briefcase: Briefcase, 'trending-up': TrendingUp, 'plus-circle': PlusCircle,
  plane: Plane, gift: Gift, coffee: Coffee, tag: Tag,
}

export default function CategoryIcon({ name, color, className = 'h-4 w-4' }) {
  const Icon = CATEGORY_ICONS[name] ?? Tag
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: `${color || '#64748b'}22`, color: color || '#64748b' }}>
      <Icon className={className} aria-hidden />
    </span>
  )
}

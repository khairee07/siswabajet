import React from 'react';
import {
  BookOpen,
  Bus,
  Coffee,
  Ellipsis,
  FileText,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Home,
  ShoppingBag,
  Smartphone,
  Tag,
  Utensils,
  Wifi,
  Zap,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS = [
  'utensils',
  'bus',
  'home',
  'zap',
  'book-open',
  'file-text',
  'wifi',
  'gamepad-2',
  'heart-pulse',
  'coffee',
  'shopping-bag',
  'smartphone',
  'graduation-cap',
  'tag',
  'ellipsis',
] as const;

interface CategoryIconProps {
  icon: string;
  size?: number;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  icon,
  size = 18,
  className = '',
}) => {
  switch (icon) {
    case 'utensils':
    case 'restaurant':
      return <Utensils size={size} className={className} />;
    case 'bus':
    case 'directions_bus':
      return <Bus size={size} className={className} />;
    case 'home':
      return <Home size={size} className={className} />;
    case 'zap':
    case 'bolt':
      return <Zap size={size} className={className} />;
    case 'book-open':
      return <BookOpen size={size} className={className} />;
    case 'file-text':
      return <FileText size={size} className={className} />;
    case 'wifi':
      return <Wifi size={size} className={className} />;
    case 'gamepad-2':
      return <Gamepad2 size={size} className={className} />;
    case 'heart-pulse':
      return <HeartPulse size={size} className={className} />;
    case 'coffee':
      return <Coffee size={size} className={className} />;
    case 'shopping-bag':
    case 'shopping_cart':
    case 'shopping_basket':
      return <ShoppingBag size={size} className={className} />;
    case 'smartphone':
      return <Smartphone size={size} className={className} />;
    case 'graduation-cap':
      return <GraduationCap size={size} className={className} />;
    case 'ellipsis':
      return <Ellipsis size={size} className={className} />;
    default:
      return <Tag size={size} className={className} />;
  }
};

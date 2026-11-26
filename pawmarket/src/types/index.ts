export type CategoryId = 'all' | 'dogs' | 'cats' | 'birds' | 'rodents' | 'reptiles' | 'accessories';

export type PetBadge = 'Привит' | 'С паспортом' | 'Ручной' | 'Редкий' | 'Хит' | 'Премиум';

export interface PetReview {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
}

export interface PetTraits {
  playfulness: number;
  friendliness: number;
  intelligence: number;
  quietness: number;
}

export interface PetNursery {
  name: string;
  city: string;
  rating: number;
  verified: boolean;
}

export interface Pet {
  id: string;
  name: string;
  breed: string;
  category: Exclude<CategoryId, 'all'>;
  price: number;
  oldPrice?: number;
  age: string;
  ageMonths: number;
  gender: 'male' | 'female' | 'none';
  weight: string;
  rating: number;
  reviewsCount: number;
  badges: PetBadge[];
  image: string;
  gallery?: string[];
  description: string;
  vaccinations: string;
  documents: string;
  careLevel: 'Лёгкий' | 'Средний' | 'Опытный';
  careTips: string;
  compatibility: string[];
  traits: PetTraits;
  nursery: PetNursery;
  stock: number;
  recommendedAccessoryIds?: string[];
  reviews?: PetReview[];
  isPopular?: boolean;
  isNew?: boolean;
}

export interface CartItem {
  petId: string;
  quantity: number;
}

export type DeliveryMethodId = 'special_courier' | 'pickup' | 'express_2h';

export type PaymentMethodId = 'tg_stars' | 'card' | 'ton' | 'cash';

export interface DeliveryOption {
  id: DeliveryMethodId;
  label: string;
  description: string;
  price: number;
  freeThreshold?: number;
}

export interface PromoCode {
  code: string;
  discount: number; // percentage
  label: string;
}

export interface Order {
  id: string;
  createdAt: string;
  items: Array<{
    petId: string;
    name: string;
    breed: string;
    image: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  discount: number;
  usedBonus?: number;
  deliveryCost: number;
  total: number;
  promoCode?: string;
  deliveryMethod: DeliveryMethodId;
  paymentMethod: PaymentMethodId;
  status: 'processing' | 'preparing' | 'delivering' | 'completed';
  customerName: string;
  phone: string;
  address: string;
  comment?: string;
  earnedBonus: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  isDefault: boolean;
}

export type ThemeMode = 'auto' | 'light' | 'dark';
export type TabId = 'home' | 'catalog' | 'checkout' | 'profile';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
}

export interface UserProfile {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  isPremium: boolean;
  photoUrl?: string;
}

export interface StoryItem {
  id: string;
  title: string;
  badge: string;
  headline: string;
  description: string;
  emoji: string;
  ringGradient: string;
  bgGradient: string;
  image?: string;
  ctaLabel: string;
  action: 'open_pet' | 'copy_promo' | 'open_matchmaker' | 'go_catalog';
  payload?: string;
}

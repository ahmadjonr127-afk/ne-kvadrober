export type MainTab = 'home' | 'catalog' | 'cart' | 'favorites' | 'profile';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type PetCategory =
  | 'all'
  | 'dogs'
  | 'cats'
  | 'birds'
  | 'rodents'
  | 'exotics'
  | 'accessories';

export type SearchCategoryGroup = 'all' | 'dogs' | 'cats' | 'other' | 'accessories';

export type PetSize = 'small' | 'medium' | 'large';

export type CoatLength = 'short' | 'medium' | 'long';

export type PetCollection = 'the_boys' | 'jjk' | 'rick_morty' | 'fnaf' | 'breaking_bad' | 'standard';

export type ItemKind = 'pet' | 'accessory';

export type ItemStatus = 'available' | 'reserved' | 'hidden';

export type UserRole = 'user' | 'moderator' | 'admin';

export type SortOption = 'ai_match' | 'price_asc' | 'price_desc' | 'rating' | 'newest';

export interface Nursery {
  id: string;
  name: string;
  ownerName: string;
  ownerAvatar: string;
  city: string;
  address: string;
  metro: string;
  driveTimeMin: number;
  rating: number;
  reviewCount: number;
  verifiedGosuslugi: boolean;
  verifiedClub: string;
  foundedYear: number;
  petsCount: number;
  specialization: string;
  description: string;
  mapPreviewImage: string;
  telegramHandle?: string;
}

export interface PedigreeMember {
  relation: string;
  name: string;
  title: string;
  club: string;
}

export interface AddOnKit {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  image: string;
}

export interface PetItem {
  id: string;
  name: string;
  breed: string;
  category: Exclude<PetCategory, 'all'>;
  categoryLabel: string;
  kind?: ItemKind;
  collection?: PetCollection;
  status?: ItemStatus;
  ageLabel: string;
  ageMonths: number;
  gender: 'boy' | 'girl' | 'unisex';
  color: string;
  price: number;
  oldPrice?: number;
  depositAmount: number;
  rating: number;
  reviewCount: number;
  city: string;
  district: string;
  nurseryId: string;
  image: string;
  photos: string[];
  badge: string;
  badgeVariant: 'emerald' | 'azure' | 'amber' | 'neutral';
  homeStatus: string;
  homeStatusHighlight?: boolean;
  favStatus: string;
  favStatusTone: 'emerald' | 'accent' | 'azure';
  size: PetSize;
  coat: CoatLength;
  traits: string[];
  description: string;
  hasVetPassport: boolean;
  hasPedigree: boolean;
  vetChecked: boolean;
  vetCheckDate: string;
  hasZooDelivery: boolean;
  kidFriendly: boolean;
  otherPetsFriendly: boolean;
  housingFit: ('apartment' | 'house' | 'yard')[];
  difficulty: 'Подходит новичкам' | 'Средняя сложность' | 'Для опытных';
  careHint: string;
  vaccinesInfo: string;
  chipId: string;
  registrySystem: string;
  isFeatured?: boolean;
  isNew?: boolean;
  createdAt?: number;
  pedigreeFather: string;
  pedigreeTree: PedigreeMember[];
  recommendedKitId: string;
}

export interface CartItem {
  petId: string;
  quantity: number;
  includeKit: boolean;
  selected: boolean;
  addedAt: string;
}

export type BookingFormat = 'meeting' | 'delivery' | 'video';

export type BookingPaymentMethod = 'tg_pay' | 'card' | 'ton';

export type BookingStatus = 'active' | 'completed' | 'cancelled';

export interface BookingRecord {
  id: string;
  petId: string;
  petName: string;
  petBreed: string;
  petAge: string;
  petImage: string;
  nurseryId: string;
  nurseryName: string;
  breederName: string;
  city: string;
  address: string;
  deliveryAddress?: string;
  metro: string;
  driveTimeMin: number;
  mapPreviewImage: string;
  format: BookingFormat;
  dateLabel: string;
  timeSlot: string;
  applicantName: string;
  applicantHandle: string;
  applicantPhone: string;
  comment: string;
  depositAmount: number;
  deliveryFee: number;
  addOnKitTitle?: string;
  addOnKitPrice: number;
  remainderAmount: number;
  paymentMethod: BookingPaymentMethod;
  status: BookingStatus;
  createdAt: string;
  addedToCalendar: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'breeder' | 'user';
  text: string;
  time: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'booking' | 'vet' | 'nursery' | 'promo' | 'admin_order';
  read: boolean;
  petId?: string;
  orderId?: string;
}

export interface RealtimeOrderItem {
  petId: string;
  petName: string;
  petBreed: string;
  petImage: string;
  quantity: number;
  price: number;
  depositAmount: number;
  addOnKitTitle?: string;
  addOnKitPrice?: number;
}

export type RealtimeOrderStatus = 'new' | 'confirmed' | 'completed' | 'cancelled';

export interface RealtimeOrderRecord {
  id: string;
  buyerTgId: number;
  buyerName: string;
  buyerUsername: string;
  buyerPhone: string;
  address: string;
  city: string;
  items: RealtimeOrderItem[];
  format: BookingFormat;
  dateLabel: string;
  timeSlot: string;
  paymentMethod: BookingPaymentMethod;
  depositTotal: number;
  deliveryFee: number;
  orderTotal: number;
  comment: string;
  status?: RealtimeOrderStatus;
  telegramSent?: number;
  telegramError?: string;
  createdAt: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

export interface UserProfile {
  name: string;
  username: string;
  phone: string;
  address: string;
  email: string;
  emailVerified: boolean;
  city: string;
  district: string;
  avatarUrl: string;
  storeName: string;
  gosuslugiVerified: boolean;
  gosuslugiDate: string;
  tgCloudPasswordActive: boolean;
  verifiedCardMask: string;
  lookingFor: 'dogs' | 'cats' | 'other';
  experience: 'beginner' | 'medium' | 'experienced';
  housing: 'apartment' | 'house' | 'yard';
  hasKids: boolean;
  hasOtherPets: boolean;
  botNotifications: boolean;
}

export interface DeviceAccount {
  accountId: string;
  tgId: number;
  name: string;
  username: string;
  avatarUrl: string;
  city: string;
  storeName: string;
  isTelegramManaged?: boolean;
}

export interface SearchFilters {
  query: string;
  activeTag: string | null;
  categoryGroup: SearchCategoryGroup;
  collection: 'all' | 'the_boys' | 'jjk' | 'rick_morty' | 'fnaf' | 'breaking_bad';
  sortBy: SortOption;
  minPrice: number;
  maxPrice: number;
  onlyVetPassport: boolean;
  onlyPedigree: boolean;
  onlyVetChecked: boolean;
  onlyKidFriendly: boolean;
  onlyDelivery: boolean;
  cityScope: string;
  selectedBreed: string | null;
  size: PetSize | 'any';
  coat: CoatLength | 'any';
  features: string[];
  nurseryId: string | null;
  cityExactOnly?: boolean;
}

export interface CatalogOverride {
  id: string;
  price?: number;
  oldPrice?: number | null;
  depositAmount?: number;
  status?: ItemStatus;
  isFeatured?: boolean;
  homeStatus?: string;
  updatedAt: number;
  updatedBy: number;
}

export interface RealtimeUserRecord {
  tgId: number;
  accountId: string;
  name: string;
  username: string;
  avatarUrl: string;
  city: string;
  platform: string;
  cartCount: number;
  favoritesCount: number;
  bookingsCount: number;
  totalSpent: number;
  online: boolean;
  lastSeenAt: number;
}

export interface BanRecord {
  tgId: number;
  reason: string;
  bannedBy: number;
  active: boolean;
  bannedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  tgId: number;
  userName: string;
  username: string;
  action: string;
  detail: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  createdAt: number;
}

export interface SystemAnnouncement {
  text: string;
  active: boolean;
  tone?: 'accent' | 'emerald' | 'dark' | 'danger';
}

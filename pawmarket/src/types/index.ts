export type MainTab = 'home' | 'catalog' | 'favorites' | 'profile';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type PetCategory = 'all' | 'dogs' | 'cats' | 'birds' | 'rodents' | 'exotics';

export type SearchCategoryGroup = 'dogs' | 'cats' | 'other';

export type PetSize = 'small' | 'medium' | 'large';

export type CoatLength = 'short' | 'medium' | 'long';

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
  ageLabel: string;
  ageMonths: number;
  gender: 'boy' | 'girl';
  color: string;
  price: number;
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
  pedigreeFather: string;
  pedigreeTree: PedigreeMember[];
  recommendedKitId: string;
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
  type: 'booking' | 'vet' | 'nursery' | 'promo';
  read: boolean;
  petId?: string;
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
  email: string;
  emailVerified: boolean;
  city: string;
  district: string;
  avatarUrl: string;
  gosuslugiVerified: boolean;
  gosuslugiDate: string;
  tgCloudPasswordActive: boolean;
  verifiedCardMask: string;
  lookingFor: SearchCategoryGroup;
  experience: 'beginner' | 'medium' | 'experienced';
  housing: 'apartment' | 'house' | 'yard';
  hasKids: boolean;
  hasOtherPets: boolean;
  botNotifications: boolean;
}

export interface SearchFilters {
  query: string;
  activeTag: string | null;
  categoryGroup: SearchCategoryGroup;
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
}

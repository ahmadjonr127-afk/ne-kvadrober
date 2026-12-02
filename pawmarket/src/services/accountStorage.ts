import type {
  AppNotification,
  BookingRecord,
  CartItem,
  ChatMessage,
  DeviceAccount,
  PetCategory,
  SearchFilters,
  ThemeMode,
  UserProfile,
} from '../types';

export const SUPER_ADMIN_TG_ID = 7746688563;

const ACTIVE_ACCOUNT_KEY = 'lapki-active-account-v2';
const ACTIVE_THEME_KEY = 'lapki-active-theme-v2';
const ACCOUNTS_REGISTRY_KEY = 'lapki-accounts-registry-v2';
const ACCOUNT_DATA_PREFIX = 'lapki-acc-v2:';
const LEGACY_DEMO_IDS = new Set(['local_9042817', 'local_9042818']);

export interface PersistedAccountData {
  themeMode: ThemeMode;
  selectedCity: string;
  homeCategory: PetCategory;
  filters: SearchFilters;
  favoritePetIds: string[];
  favoriteNurseryIds: string[];
  compareIds: string[];
  cartItems: CartItem[];
  bookings: BookingRecord[];
  chatThreads: Record<string, ChatMessage[]>;
  notifications: AppNotification[];
  recentlyViewedIds: string[];
  profile: UserProfile;
}

export const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  activeTag: null,
  categoryGroup: 'all',
  collection: 'all',
  sortBy: 'ai_match',
  minPrice: 4000,
  maxPrice: 150000,
  onlyVetPassport: false,
  onlyPedigree: false,
  onlyVetChecked: false,
  onlyKidFriendly: false,
  onlyDelivery: false,
  cityScope: 'Москва (в пределах МКАД + 30 км)',
  selectedBreed: null,
  size: 'any',
  coat: 'any',
  features: [],
  nurseryId: null,
  cityExactOnly: false,
};

export const DEFAULT_GUEST_ACCOUNT: DeviceAccount = {
  accountId: 'guest_default',
  tgId: 1000001,
  name: 'Гость Лапок',
  username: '@lapki_guest',
  avatarUrl: '',
  city: 'Москва',
  storeName: 'Лапки',
};

export function isLocalhostEnv(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.protocol === 'file:') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function createDefaultProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    name: 'Гость Лапок',
    username: '@lapki_guest',
    phone: '',
    address: '',
    email: 'user@lapki.app',
    emailVerified: true,
    city: 'Москва',
    district: 'Москва',
    avatarUrl: '',
    storeName: 'Лапки',
    gosuslugiVerified: true,
    gosuslugiDate: '29 ноября 2025 г.',
    tgCloudPasswordActive: true,
    verifiedCardMask: 'MIR •••• 8841',
    lookingFor: 'dogs',
    experience: 'beginner',
    housing: 'apartment',
    hasKids: false,
    hasOtherPets: false,
    botNotifications: true,
    ...overrides,
  };
}

export function createAccountSeedData(account: DeviceAccount): PersistedAccountData {
  return {
    themeMode: 'light',
    selectedCity: account.city || 'Москва',
    homeCategory: 'all',
    filters: {
      ...DEFAULT_FILTERS,
      cityScope:
        (account.city || 'Москва') === 'Москва'
          ? 'Москва (в пределах МКАД + 30 км)'
          : `${account.city} + доставка по области`,
    },
    favoritePetIds: [],
    favoriteNurseryIds: [],
    compareIds: [],
    cartItems: [],
    bookings: [],
    chatThreads: {},
    notifications: [
      {
        id: `n-welcome-${account.tgId}`,
        title: `Добро пожаловать в «Лапки», ${account.name.split(' ')[0]}!`,
        body: 'Проверенные питомники, ветпаспорта и безопасное оформление через эскроу.',
        time: 'Только что',
        type: 'promo',
        read: false,
      },
    ],
    recentlyViewedIds: [],
    profile: createDefaultProfile({
      name: account.name,
      username: account.username,
      avatarUrl: account.avatarUrl,
      city: account.city || 'Москва',
      district: account.city || 'Москва',
      storeName: account.storeName || 'Лапки',
    }),
  };
}

export function loadAccountsRegistry(): DeviceAccount[] {
  try {
    for (const legacyId of LEGACY_DEMO_IDS) {
      localStorage.removeItem(`${ACCOUNT_DATA_PREFIX}${legacyId}`);
    }
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DeviceAccount[];
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((a) => !LEGACY_DEMO_IDS.has(a.accountId));
        if (cleaned.length !== parsed.length) {
          saveAccountsRegistry(cleaned.length > 0 ? cleaned : [DEFAULT_GUEST_ACCOUNT]);
        }
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {
    // ignore
  }
  return [DEFAULT_GUEST_ACCOUNT];
}

export function saveAccountsRegistry(accounts: DeviceAccount[]) {
  try {
    localStorage.setItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function upsertDeviceAccount(account: DeviceAccount): DeviceAccount[] {
  const existing = loadAccountsRegistry();
  const idx = existing.findIndex((a) => a.accountId === account.accountId);
  const next =
    idx >= 0
      ? existing.map((a, i) => (i === idx ? { ...a, ...account } : a))
      : [account, ...existing];
  saveAccountsRegistry(next);
  return next;
}

export function getActiveAccountId(): string {
  try {
    const saved = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (saved && !LEGACY_DEMO_IDS.has(saved)) return saved;
  } catch {
    // ignore
  }
  return DEFAULT_GUEST_ACCOUNT.accountId;
}

export function setActiveAccountId(accountId: string) {
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, accountId);
  } catch {
    // ignore
  }
}

export function syncActiveThemeMarker(themeMode: ThemeMode) {
  try {
    localStorage.setItem(ACTIVE_THEME_KEY, themeMode);
  } catch {
    // ignore
  }
}

export function loadAccountData(account: DeviceAccount): PersistedAccountData {
  try {
    const raw = localStorage.getItem(`${ACCOUNT_DATA_PREFIX}${account.accountId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAccountData>;
      const seed = createAccountSeedData(account);
      const rawPhone = parsed.profile?.phone ?? seed.profile.phone;
      const cleanPhone = rawPhone === '+7 (999) 000-00-00' ? '' : rawPhone;
      return {
        ...seed,
        ...parsed,
        filters: { ...DEFAULT_FILTERS, ...(parsed.filters || {}) },
        profile: {
          ...seed.profile,
          ...(parsed.profile || {}),
          phone: cleanPhone,
          address: parsed.profile?.address ?? seed.profile.address,
        },
        cartItems: Array.isArray(parsed.cartItems) ? parsed.cartItems : seed.cartItems,
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : seed.bookings,
        favoritePetIds: Array.isArray(parsed.favoritePetIds)
          ? parsed.favoritePetIds
          : seed.favoritePetIds,
        favoriteNurseryIds: Array.isArray(parsed.favoriteNurseryIds)
          ? parsed.favoriteNurseryIds
          : seed.favoriteNurseryIds,
        compareIds: Array.isArray(parsed.compareIds) ? parsed.compareIds : seed.compareIds,
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : seed.notifications,
        recentlyViewedIds: Array.isArray(parsed.recentlyViewedIds)
          ? parsed.recentlyViewedIds
          : seed.recentlyViewedIds,
        chatThreads: parsed.chatThreads || seed.chatThreads,
      };
    }
  } catch {
    // ignore
  }
  const initial = createAccountSeedData(account);
  saveAccountData(account.accountId, initial);
  return initial;
}

export function saveAccountData(accountId: string, data: PersistedAccountData) {
  try {
    localStorage.setItem(`${ACCOUNT_DATA_PREFIX}${accountId}`, JSON.stringify(data));
    syncActiveThemeMarker(data.themeMode);
  } catch {
    // ignore
  }
}

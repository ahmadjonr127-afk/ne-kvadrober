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
import { BREEDER_AVATAR_FEMALE, USER_AVATAR_DEFAULT } from '../data/nurseries';

export const SUPER_ADMIN_TG_ID = 7746688563;

const ACTIVE_ACCOUNT_KEY = 'lapki-active-account-v2';
const ACTIVE_THEME_KEY = 'lapki-active-theme-v2';
const ACCOUNTS_REGISTRY_KEY = 'lapki-accounts-registry-v2';
const ACCOUNT_DATA_PREFIX = 'lapki-acc-v2:';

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

export const DEMO_ACCOUNTS: DeviceAccount[] = [
  {
    accountId: 'local_9042817',
    tgId: 9042817,
    name: 'Алексей Смирнов',
    username: '@alex_designer',
    avatarUrl: USER_AVATAR_DEFAULT,
    city: 'Москва',
    storeName: 'Магазин Алексея',
  },
  {
    accountId: 'local_9042818',
    tgId: 9042818,
    name: 'Мария Соколова',
    username: '@maria_cats',
    avatarUrl: BREEDER_AVATAR_FEMALE,
    city: 'Санкт-Петербург',
    storeName: 'Витрина Марии',
  },
];

export function isLocalhostEnv(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.protocol === 'file:') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function createDefaultProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const firstName = (overrides.name || 'Гость').split(' ')[0] || 'Гость';
  return {
    name: 'Гость Лапок',
    username: '@lapki_guest',
    phone: '+7 (999) 000-00-00',
    email: 'user@lapki.app',
    emailVerified: true,
    city: 'Москва',
    district: 'Москва',
    avatarUrl: '',
    storeName: `Витрина ${firstName}`,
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
  // Give the two pre-installed demo browser profiles distinct stores and carts out of the box
  if (account.accountId === 'local_9042817') {
    return {
      themeMode: 'light',
      selectedCity: 'Москва',
      homeCategory: 'all',
      filters: { ...DEFAULT_FILTERS, categoryGroup: 'all' },
      favoritePetIds: ['hamster-homelander', 'oliver', 'cat-butcher'],
      favoriteNurseryIds: ['nursery-vought', 'nursery-solnechny'],
      compareIds: ['oliver', 'moti'],
      cartItems: [
        {
          petId: 'hamster-homelander',
          quantity: 1,
          includeKit: true,
          selected: true,
          addedAt: 'Сегодня',
        },
        {
          petId: 'acc-bioterrarium',
          quantity: 1,
          includeKit: false,
          selected: true,
          addedAt: 'Сегодня',
        },
      ],
      bookings: [],
      chatThreads: {},
      notifications: [
        {
          id: 'n-alex-1',
          title: 'Коллекция «Пацаны» уже на витрине',
          body: '7 хомячков Семёрки и кот Билли Бутчер доступны для брони и в корзине.',
          time: 'Только что',
          type: 'promo',
          read: false,
          petId: 'hamster-homelander',
        },
      ],
      recentlyViewedIds: ['hamster-homelander', 'oliver'],
      profile: createDefaultProfile({
        name: account.name,
        username: account.username,
        avatarUrl: account.avatarUrl,
        city: 'Москва',
        district: 'Москва, м. Крылатское',
        storeName: account.storeName,
        lookingFor: 'dogs',
        hasKids: true,
      }),
    };
  }

  if (account.accountId === 'local_9042818') {
    return {
      themeMode: 'dark',
      selectedCity: 'Санкт-Петербург',
      homeCategory: 'cats',
      filters: {
        ...DEFAULT_FILTERS,
        categoryGroup: 'cats',
        cityScope: 'Санкт-Петербург + доставка по области',
      },
      favoritePetIds: ['luna', 'cat-sphynx'],
      favoriteNurseryIds: ['nursery-golden'],
      compareIds: ['luna', 'cat-sphynx'],
      cartItems: [
        {
          petId: 'cat-sphynx',
          quantity: 1,
          includeKit: false,
          selected: true,
          addedAt: 'Сегодня',
        },
      ],
      bookings: [],
      chatThreads: {},
      notifications: [
        {
          id: 'n-maria-1',
          title: 'Персональная подборка кошек в СПб',
          body: 'Для вашего профиля в Санкт-Петербурге добавлены сфинксы и шиншиллы.',
          time: '5 мин назад',
          type: 'nursery',
          read: false,
          petId: 'cat-sphynx',
        },
      ],
      recentlyViewedIds: ['cat-sphynx', 'luna'],
      profile: createDefaultProfile({
        name: account.name,
        username: account.username,
        avatarUrl: account.avatarUrl,
        city: 'Санкт-Петербург',
        district: 'Санкт-Петербург, м. Горьковская',
        storeName: account.storeName,
        lookingFor: 'cats',
        verifiedCardMask: 'VISA •••• 4412',
      }),
    };
  }

  // Fresh isolated shop & cart for every new account (including real Telegram accounts)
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
        title: `Добро пожаловать, ${account.name.split(' ')[0]}!`,
        body: 'Ваша личная витрина и корзина полностью изолированы от других аккаунтов на устройстве.',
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
      storeName: account.storeName || `Витрина ${account.name.split(' ')[0]}`,
    }),
  };
}

export function loadAccountsRegistry(): DeviceAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DeviceAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return [...DEMO_ACCOUNTS];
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
    if (saved) return saved;
  } catch {
    // ignore
  }
  return DEMO_ACCOUNTS[0]!.accountId;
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
      return {
        ...seed,
        ...parsed,
        filters: { ...DEFAULT_FILTERS, ...(parsed.filters || {}) },
        profile: { ...seed.profile, ...(parsed.profile || {}) },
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

export function deleteLocalAccountStorage(accountId: string): DeviceAccount[] {
  const existing = loadAccountsRegistry();
  const next = existing.filter((a) => a.accountId !== accountId);
  const safeNext = next.length > 0 ? next : [...DEMO_ACCOUNTS];
  saveAccountsRegistry(safeNext);
  try {
    localStorage.removeItem(`${ACCOUNT_DATA_PREFIX}${accountId}`);
  } catch {
    // ignore
  }
  return safeNext;
}

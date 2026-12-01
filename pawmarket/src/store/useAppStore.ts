import { create } from 'zustand';
import type {
  ActivityLogEntry,
  AppNotification,
  BanRecord,
  BookingFormat,
  BookingPaymentMethod,
  BookingRecord,
  CartItem,
  CatalogOverride,
  ChatMessage,
  DeviceAccount,
  MainTab,
  PetCategory,
  PetItem,
  RealtimeOrderItem,
  RealtimeOrderRecord,
  RealtimeUserRecord,
  SearchFilters,
  SystemAnnouncement,
  ThemeMode,
  ToastMessage,
  UserProfile,
  UserRole,
} from '../types';
import { ADDON_KITS, PETS as BASE_PETS } from '../data/pets';
import { getNurseryById } from '../data/nurseries';
import {
  DEFAULT_FILTERS,
  DEMO_ACCOUNTS,
  SUPER_ADMIN_TG_ID,
  createAccountSeedData,
  deleteLocalAccountStorage,
  getActiveAccountId,
  isLocalhostEnv,
  loadAccountData,
  loadAccountsRegistry,
  saveAccountData,
  setActiveAccountId,
  syncActiveThemeMarker,
  upsertDeviceAccount,
  type PersistedAccountData,
} from '../services/accountStorage';
import {
  dispatchAdminAction,
  dispatchModAction,
  fetchInitialRealtimeState,
  loadLocalSharedState,
  publishOrderNotification,
  publishPresence,
  subscribeRealtimeUpdates,
  type SharedRealtimeState,
} from '../services/realtimeService';

export function mergeCatalog(
  overrides: Record<string, CatalogOverride>,
  customItems: PetItem[],
): PetItem[] {
  const applyOverride = (item: PetItem): PetItem => {
    const ov = overrides[item.id];
    if (!ov) return item;
    return {
      ...item,
      ...(ov.price !== undefined ? { price: ov.price } : {}),
      ...(ov.oldPrice !== undefined ? { oldPrice: ov.oldPrice ?? undefined } : {}),
      ...(ov.depositAmount !== undefined ? { depositAmount: ov.depositAmount } : {}),
      ...(ov.status !== undefined ? { status: ov.status } : {}),
      ...(ov.isFeatured !== undefined ? { isFeatured: ov.isFeatured } : {}),
      ...(ov.homeStatus !== undefined ? { homeStatus: ov.homeStatus } : {}),
    };
  };

  const customIds = new Set(customItems.map((c) => c.id));
  const mergedCustom = customItems.map(applyOverride);
  const mergedBase = BASE_PETS.filter((b) => !customIds.has(b.id)).map(applyOverride);
  return [...mergedCustom, ...mergedBase];
}

export function computeMatchScore(pet: PetItem, profile: UserProfile): number {
  let score = 74;
  if (
    (profile.lookingFor === 'dogs' && pet.category === 'dogs') ||
    (profile.lookingFor === 'cats' && pet.category === 'cats') ||
    (profile.lookingFor === 'other' &&
      ['birds', 'rodents', 'exotics', 'accessories'].includes(pet.category))
  ) {
    score += 12;
  }
  if (profile.housing === 'apartment' && pet.housingFit.includes('apartment')) {
    score += 5;
  }
  if (profile.hasKids && pet.kidFriendly) {
    score += 4;
  }
  if (!profile.hasOtherPets || pet.otherPetsFriendly) {
    score += 3;
  }
  if (profile.experience === 'beginner' && pet.difficulty === 'Подходит новичкам') {
    score += 3;
  }
  return Math.min(99, Math.max(72, score));
}

function getPlatformName(): string {
  if (typeof window === 'undefined') return 'Web';
  const tg = window.Telegram?.WebApp as { platform?: string } | undefined;
  if (tg?.platform && tg.platform !== 'unknown') return `TG (${tg.platform})`;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Web';
  if (/Android/i.test(ua)) return 'Android Web';
  return 'Desktop Web';
}

function extractPersistedSlice(state: AppState): PersistedAccountData {
  return {
    themeMode: state.themeMode,
    selectedCity: state.selectedCity,
    homeCategory: state.homeCategory,
    filters: state.filters,
    favoritePetIds: state.favoritePetIds,
    favoriteNurseryIds: state.favoriteNurseryIds,
    compareIds: state.compareIds,
    cartItems: state.cartItems,
    bookings: state.bookings,
    chatThreads: state.chatThreads,
    notifications: state.notifications,
    recentlyViewedIds: state.recentlyViewedIds,
    profile: state.profile,
  };
}

function resolveInitialAccount(): {
  account: DeviceAccount;
  registry: DeviceAccount[];
  data: PersistedAccountData;
} {
  let registry = loadAccountsRegistry();

  // Check real Telegram user first
  const tgUser =
    typeof window !== 'undefined' ? window.Telegram?.WebApp?.initDataUnsafe?.user : undefined;
  if (tgUser?.id) {
    const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || 'Пользователь';
    const acc: DeviceAccount = {
      accountId: `tg_${tgUser.id}`,
      tgId: tgUser.id,
      name: fullName,
      username: tgUser.username ? `@${tgUser.username}` : `id:${tgUser.id}`,
      avatarUrl: tgUser.photo_url || '',
      city: 'Москва',
      storeName: `Магазин ${tgUser.first_name || 'TG'}`,
      isTelegramManaged: true,
    };
    registry = upsertDeviceAccount(acc);
    setActiveAccountId(acc.accountId);
    return { account: acc, registry, data: loadAccountData(acc) };
  }

  // Localhost-only preview param for testing specific IDs locally
  if (isLocalhostEnv() && typeof window !== 'undefined') {
    const previewIdParam = new URLSearchParams(window.location.search).get('tg_preview_id');
    const previewNum = previewIdParam ? Number(previewIdParam) : 0;
    if (previewNum > 0) {
      const existing = registry.find((a) => a.tgId === previewNum);
      const acc: DeviceAccount = existing ?? {
        accountId: `tg_${previewNum}`,
        tgId: previewNum,
        name: previewNum === SUPER_ADMIN_TG_ID ? 'Владелец Лапок' : `Пользователь #${previewNum}`,
        username: previewNum === SUPER_ADMIN_TG_ID ? '@owner_lapki' : `@user_${previewNum}`,
        avatarUrl: '',
        city: 'Москва',
        storeName: previewNum === SUPER_ADMIN_TG_ID ? 'Магазин Владельца' : 'Личная витрина',
      };
      registry = upsertDeviceAccount(acc);
      setActiveAccountId(acc.accountId);
      return { account: acc, registry, data: loadAccountData(acc) };
    }
  }

  const activeId = getActiveAccountId();
  const found =
    registry.find((a) => a.accountId === activeId) ?? registry[0] ?? DEMO_ACCOUNTS[0]!;
  // Security guard: never auto-restore SUPER_ADMIN_TG_ID outside Telegram or localhost
  const safeAccount =
    found.tgId === SUPER_ADMIN_TG_ID && !isLocalhostEnv() ? DEMO_ACCOUNTS[0]! : found;
  setActiveAccountId(safeAccount.accountId);
  return { account: safeAccount, registry, data: loadAccountData(safeAccount) };
}

interface AppState {
  // Active Account & Multi-account isolation
  activeAccountId: string;
  activeTgId: number;
  deviceAccounts: DeviceAccount[];
  switchAccount: (accountId: string) => void;
  createLocalAccount: (opts: {
    name: string;
    city: string;
    lookingFor: 'dogs' | 'cats' | 'other';
  }) => void;
  deleteLocalAccount: (accountId: string) => void;
  activateDevOwnerAccount: () => void;
  syncTelegramUser: (tgUser: {
    id: number;
    name: string;
    username: string;
    avatarUrl: string;
  }) => void;

  // Navigation & Theme
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;

  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;

  selectedCity: string;
  setSelectedCity: (city: string) => void;

  // Stack / sheet states
  activePetId: string | null;
  openPetDetail: (petId: string) => void;
  closePetDetail: () => void;

  bookingPetId: string | null;
  openBooking: (petId: string) => void;
  closeBooking: () => void;

  confirmedBookingId: string | null;
  openConfirmedBooking: (bookingId: string) => void;
  closeConfirmedBooking: () => void;

  isBreedParamsOpen: boolean;
  setBreedParamsOpen: (open: boolean) => void;

  isCompareOpen: boolean;
  setCompareOpen: (open: boolean) => void;

  isEditProfileOpen: boolean;
  setEditProfileOpen: (open: boolean) => void;

  isAccountSwitcherOpen: boolean;
  setAccountSwitcherOpen: (open: boolean) => void;

  isAdminPanelOpen: boolean;
  setAdminPanelOpen: (open: boolean) => void;
  adminPanelTab: 'orders' | 'users' | 'catalog' | 'logs' | 'settings';
  setAdminPanelTab: (tab: AppState['adminPanelTab']) => void;
  markAdminOrdersRead: () => void;

  isModPanelOpen: boolean;
  setModPanelOpen: (open: boolean) => void;

  chatNurseryId: string | null;
  chatPetName: string | null;
  openBreederChat: (nurseryId: string, petName?: string) => void;
  closeBreederChat: () => void;

  // Home category filter
  homeCategory: PetCategory;
  setHomeCategory: (cat: PetCategory) => void;

  // Search & Filter state
  filters: SearchFilters;
  updateFilters: (patch: Partial<SearchFilters>) => void;
  resetFilters: () => void;
  openSearchWithQuery: (opts?: Partial<SearchFilters>) => void;

  // Per-Account Favorites, Comparison & Recently Viewed
  favoritePetIds: string[];
  toggleFavoritePet: (petId: string) => void;
  clearFavoritePets: () => void;

  favoriteNurseryIds: string[];
  toggleFavoriteNursery: (nurseryId: string) => void;

  compareIds: string[];
  toggleCompare: (petId: string) => void;
  removeCompare: (petId: string) => void;

  recentlyViewedIds: string[];

  // Per-Account Shopping Cart
  cartItems: CartItem[];
  addToCart: (petId: string, includeKit?: boolean) => void;
  removeFromCart: (petId: string) => void;
  setCartQuantity: (petId: string, quantity: number) => void;
  toggleCartItemSelected: (petId: string) => void;
  toggleCartItemKit: (petId: string) => void;
  clearCart: () => void;
  checkoutCart: (opts: {
    format: BookingFormat;
    dateLabel: string;
    timeSlot: string;
    phone: string;
    comment: string;
    paymentMethod: BookingPaymentMethod;
  }) => string | null;

  // Bookings & Contracts
  bookings: BookingRecord[];
  createBooking: (booking: BookingRecord) => void;
  toggleBookingCalendar: (bookingId: string) => void;
  cancelBooking: (bookingId: string) => void;

  // Breeder Chat Messages
  chatThreads: Record<string, ChatMessage[]>;
  sendChatMessage: (nurseryId: string, text: string) => void;

  // Notifications
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;

  // User Profile & Preferences
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;

  // Live Telegram identity
  tgIdentity: { name: string; username: string; avatarUrl: string; id: number } | null;
  setTgIdentity: (identity: AppState['tgIdentity']) => void;

  // Live Realtime Catalog, Users, Bans, Roles & Logs
  catalogItems: PetItem[];
  rtOverrides: Record<string, CatalogOverride>;
  rtCustomItems: PetItem[];
  rtUsers: Record<number, RealtimeUserRecord>;
  rtBans: Record<number, BanRecord>;
  rtRoles: Record<number, UserRole>;
  rtLogs: ActivityLogEntry[];
  rtOrders: RealtimeOrderRecord[];
  rtAnnouncement: SystemAnnouncement;
  initRealtime: () => () => void;
  heartbeatPresence: (logAction?: {
    action: string;
    detail: string;
    tone?: ActivityLogEntry['tone'];
  }) => Promise<void>;

  // Admin & Moderator Actions
  adminBanUser: (targetTgId: number, reason: string) => Promise<void>;
  adminUnbanUser: (targetTgId: number) => Promise<void>;
  adminSetRole: (targetTgId: number, role: 'user' | 'moderator') => Promise<void>;
  adminSetAnnouncement: (
    text: string,
    active: boolean,
    tone?: SystemAnnouncement['tone'],
  ) => Promise<void>;
  adminClearLogs: () => Promise<void>;
  modUpdateItem: (patch: {
    id: string;
    price?: number;
    oldPrice?: number | null;
    depositAmount?: number;
    status?: 'available' | 'reserved' | 'hidden';
    isFeatured?: boolean;
    homeStatus?: string;
  }) => Promise<void>;
  modAddOrEditCustomItem: (item: PetItem) => Promise<void>;
  modDeleteCustomItem: (id: string) => Promise<void>;
  modResetOverride: (id: string) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const initialAccountBundle = resolveInitialAccount();
const initialRealtime = loadLocalSharedState();
syncActiveThemeMarker(initialAccountBundle.data.themeMode);

function persistCurrentAccount(get: () => AppState) {
  const s = get();
  saveAccountData(s.activeAccountId, extractPersistedSlice(s));
}

function loadAdminAlertedIds(adminTgId: number): string[] {
  try {
    const raw = localStorage.getItem(`lapki-admin-alerted-orders-v1:${adminTgId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    }
  } catch {
    // ignore
  }
  return [];
}

function saveAdminAlertedIds(adminTgId: number, ids: string[]) {
  try {
    localStorage.setItem(
      `lapki-admin-alerted-orders-v1:${adminTgId}`,
      JSON.stringify(ids.slice(0, 120)),
    );
  } catch {
    // ignore
  }
}

function syncAdminOrderAlerts(
  get: () => AppState,
  set: (partial: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void,
) {
  const s = get();
  const isAdmin = s.activeTgId === SUPER_ADMIN_TG_ID || s.rtRoles[s.activeTgId] === 'admin';
  if (!isAdmin || s.rtOrders.length === 0) return;

  const alerted = new Set(loadAdminAlertedIds(s.activeTgId));
  const incoming = s.rtOrders.filter(
    (order) => order.buyerTgId !== s.activeTgId && !alerted.has(order.id),
  );
  if (incoming.length === 0) return;

  const existingNotifIds = new Set(s.notifications.map((n) => n.id));
  const newNotifs: AppNotification[] = [];

  for (const order of incoming) {
    alerted.add(order.id);
    const notifId = `admin-order-${order.id}`;
    if (existingNotifIds.has(notifId)) continue;
    const itemsSummary = order.items
      .map((i) => `${i.petName}${i.quantity > 1 ? ` × ${i.quantity}` : ''}`)
      .join(', ');
    const commentText = order.comment ? ` • 💬 Комментарий: «${order.comment}»` : '';
    newNotifs.push({
      id: notifId,
      title: `🛍 Заказ #${order.id} от ${order.buyerName}`,
      body: `${itemsSummary} • ${Math.round(order.depositTotal).toLocaleString('ru-RU')} ₽ (${order.buyerPhone})${commentText}`,
      time: 'Только что',
      type: 'admin_order',
      read: false,
      orderId: order.id,
      petId: order.items[0]?.petId,
    });
  }

  saveAdminAlertedIds(s.activeTgId, Array.from(alerted));

  if (newNotifs.length > 0) {
    set((state) => ({
      notifications: [...newNotifs, ...state.notifications],
    }));
    persistCurrentAccount(get);
    const newest = incoming[0]!;
    get().showToast(
      `🛍 Новый заказ #${newest.id} (${newest.buyerName})${newest.comment ? `: «${newest.comment}»` : ''}`,
      'info',
    );
  }
}

function applySharedRealtimeState(
  set: (partial: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void,
  get: () => AppState,
  shared: SharedRealtimeState,
) {
  set({
    rtOverrides: shared.overrides,
    rtCustomItems: shared.customItems,
    rtUsers: shared.users,
    rtBans: shared.bans,
    rtRoles: shared.roles,
    rtLogs: shared.logs,
    rtOrders: shared.orders ?? [],
    rtAnnouncement: shared.announcement,
    catalogItems: mergeCatalog(shared.overrides, shared.customItems),
  });
  syncAdminOrderAlerts(get, set);
}

export const useAppStore = create<AppState>()((set, get) => ({
  activeAccountId: initialAccountBundle.account.accountId,
  activeTgId: initialAccountBundle.account.tgId,
  deviceAccounts: initialAccountBundle.registry,

  switchAccount: (accountId) => {
    const state = get();
    if (state.activeAccountId === accountId) return;
    persistCurrentAccount(get);

    const target = state.deviceAccounts.find((a) => a.accountId === accountId);
    if (!target) return;
    if (target.tgId === SUPER_ADMIN_TG_ID && !isLocalhostEnv() && !window.Telegram?.WebApp?.initData) {
      return;
    }

    setActiveAccountId(target.accountId);
    const loaded = loadAccountData(target);
    syncActiveThemeMarker(loaded.themeMode);

    set({
      activeAccountId: target.accountId,
      activeTgId: target.tgId,
      ...loaded,
      activePetId: null,
      bookingPetId: null,
      confirmedBookingId: null,
      isAccountSwitcherOpen: false,
      isAdminPanelOpen: false,
      isModPanelOpen: false,
      activeTab: 'home',
    });

    get().showToast(`Переключено на «${loaded.profile.storeName}»`, 'info');
    syncAdminOrderAlerts(get, set);
    void get().heartbeatPresence({
      action: 'Смена аккаунта на устройстве',
      detail: `${loaded.profile.name} (${loaded.profile.city})`,
      tone: 'info',
    });
  },

  createLocalAccount: ({ name, city, lookingFor }) => {
    persistCurrentAccount(get);
    const cleanName = name.trim() || 'Новый покупатель';
    const tgId = Math.floor(1000000 + Math.random() * 8999999);
    const accountId = `local_${tgId}`;
    const firstName = cleanName.split(' ')[0] || cleanName;
    const handle = `@user_${String(tgId).slice(-4)}`;

    const newAccount: DeviceAccount = {
      accountId,
      tgId,
      name: cleanName,
      username: handle,
      avatarUrl: '',
      city,
      storeName: `Витрина ${firstName}`,
    };

    const seed = createAccountSeedData(newAccount);
    seed.profile.lookingFor = lookingFor;
    seed.homeCategory = lookingFor === 'cats' ? 'cats' : lookingFor === 'dogs' ? 'dogs' : 'all';
    seed.filters.categoryGroup =
      lookingFor === 'cats' ? 'cats' : lookingFor === 'dogs' ? 'dogs' : 'all';

    saveAccountData(accountId, seed);
    const nextRegistry = upsertDeviceAccount(newAccount);
    setActiveAccountId(accountId);
    syncActiveThemeMarker(seed.themeMode);

    set({
      deviceAccounts: nextRegistry,
      activeAccountId: accountId,
      activeTgId: tgId,
      ...seed,
      isAccountSwitcherOpen: false,
      isAdminPanelOpen: false,
      isModPanelOpen: false,
      activeTab: 'home',
    });

    get().showToast(`Создан отдельный магазин «${seed.profile.storeName}»`, 'success');
    void get().heartbeatPresence({
      action: 'Новый аккаунт создан',
      detail: `${cleanName} (${city})`,
      tone: 'success',
    });
  },

  deleteLocalAccount: (accountId) => {
    const state = get();
    if (DEMO_ACCOUNTS.some((d) => d.accountId === accountId)) return;
    const target = state.deviceAccounts.find((a) => a.accountId === accountId);
    if (!target || target.isTelegramManaged) return;

    const nextRegistry = deleteLocalAccountStorage(accountId);
    if (state.activeAccountId === accountId) {
      const fallback = nextRegistry[0] ?? DEMO_ACCOUNTS[0]!;
      const loaded = loadAccountData(fallback);
      setActiveAccountId(fallback.accountId);
      syncActiveThemeMarker(loaded.themeMode);
      set({
        deviceAccounts: nextRegistry,
        activeAccountId: fallback.accountId,
        activeTgId: fallback.tgId,
        ...loaded,
        isAdminPanelOpen: false,
        isModPanelOpen: false,
      });
    } else {
      set({ deviceAccounts: nextRegistry });
    }
    get().showToast(`Аккаунт «${target.name}» удалён`, 'info');
  },

  activateDevOwnerAccount: () => {
    if (!isLocalhostEnv() || window.Telegram?.WebApp?.initData) return;
    persistCurrentAccount(get);
    const ownerAccount: DeviceAccount = {
      accountId: `tg_${SUPER_ADMIN_TG_ID}`,
      tgId: SUPER_ADMIN_TG_ID,
      name: 'Владелец Лапок',
      username: '@owner_7746688563',
      avatarUrl: '',
      city: 'Москва',
      storeName: 'Магазин Владельца',
    };
    const nextRegistry = upsertDeviceAccount(ownerAccount);
    const loaded = loadAccountData(ownerAccount);
    setActiveAccountId(ownerAccount.accountId);
    syncActiveThemeMarker(loaded.themeMode);

    set({
      deviceAccounts: nextRegistry,
      activeAccountId: ownerAccount.accountId,
      activeTgId: SUPER_ADMIN_TG_ID,
      ...loaded,
      isAccountSwitcherOpen: false,
    });
    get().showToast('Включён локальный профиль ID 7746688563', 'success');
    syncAdminOrderAlerts(get, set);
    void get().heartbeatPresence({
      action: 'Вход владельца',
      detail: `ID ${SUPER_ADMIN_TG_ID}`,
      tone: 'warning',
    });
  },

  syncTelegramUser: (tgUser) => {
    const targetAccountId = `tg_${tgUser.id}`;
    const state = get();
    const acc: DeviceAccount = {
      accountId: targetAccountId,
      tgId: tgUser.id,
      name: tgUser.name || 'Пользователь Telegram',
      username: tgUser.username || `id:${tgUser.id}`,
      avatarUrl: tgUser.avatarUrl || '',
      city: state.activeAccountId === targetAccountId ? state.selectedCity : 'Москва',
      storeName: `Витрина ${(tgUser.name || 'Гостя').split(' ')[0]}`,
      isTelegramManaged: true,
    };

    const nextRegistry = upsertDeviceAccount(acc);
    if (state.activeAccountId !== targetAccountId) {
      persistCurrentAccount(get);
      const loaded = loadAccountData(acc);
      loaded.profile = {
        ...loaded.profile,
        name: tgUser.name || loaded.profile.name,
        username: tgUser.username || loaded.profile.username,
        avatarUrl: tgUser.avatarUrl || loaded.profile.avatarUrl,
      };
      setActiveAccountId(targetAccountId);
      syncActiveThemeMarker(loaded.themeMode);
      set({
        deviceAccounts: nextRegistry,
        activeAccountId: targetAccountId,
        activeTgId: tgUser.id,
        tgIdentity: tgUser,
        ...loaded,
      });
    } else {
      set((s) => ({
        deviceAccounts: nextRegistry,
        activeTgId: tgUser.id,
        tgIdentity: tgUser,
        profile: {
          ...s.profile,
          name: tgUser.name || s.profile.name,
          username: tgUser.username || s.profile.username,
          avatarUrl: tgUser.avatarUrl || s.profile.avatarUrl,
        },
      }));
      persistCurrentAccount(get);
    }

    syncAdminOrderAlerts(get, set);
    void get().heartbeatPresence({
      action: 'Вход в Mini App',
      detail: `${acc.name} (${getPlatformName()})`,
      tone: 'info',
    });
  },

  activeTab: 'home',
  setActiveTab: (activeTab) => set({ activeTab }),

  themeMode: initialAccountBundle.data.themeMode,
  setThemeMode: (themeMode) => {
    set({ themeMode });
    persistCurrentAccount(get);
  },
  cycleThemeMode: () => {
    const order: ThemeMode[] = ['light', 'dark', 'auto'];
    const cur = get().themeMode;
    const next = order[(order.indexOf(cur) + 1) % order.length]!;
    set({ themeMode: next });
    persistCurrentAccount(get);
    const label =
      next === 'dark' ? 'Тёмная тема' : next === 'light' ? 'Светлая тема' : 'Авто (как в Telegram)';
    get().showToast(label, 'info');
  },

  selectedCity: initialAccountBundle.data.selectedCity,
  setSelectedCity: (selectedCity) => {
    set((s) => ({
      selectedCity,
      profile: { ...s.profile, city: selectedCity },
      deviceAccounts: s.deviceAccounts.map((a) =>
        a.accountId === s.activeAccountId ? { ...a, city: selectedCity } : a,
      ),
    }));
    persistCurrentAccount(get);
    void get().heartbeatPresence();
  },

  activePetId: null,
  openPetDetail: (petId) => {
    set((s) => ({
      activePetId: petId,
      recentlyViewedIds: [petId, ...s.recentlyViewedIds.filter((id) => id !== petId)].slice(0, 10),
    }));
    persistCurrentAccount(get);
  },
  closePetDetail: () => set({ activePetId: null }),

  bookingPetId: null,
  openBooking: (petId) => set({ bookingPetId: petId, activePetId: null }),
  closeBooking: () => set({ bookingPetId: null }),

  confirmedBookingId: null,
  openConfirmedBooking: (bookingId) => set({ confirmedBookingId: bookingId, bookingPetId: null }),
  closeConfirmedBooking: () => set({ confirmedBookingId: null }),

  isBreedParamsOpen: false,
  setBreedParamsOpen: (isBreedParamsOpen) => set({ isBreedParamsOpen }),

  isCompareOpen: false,
  setCompareOpen: (isCompareOpen) => set({ isCompareOpen }),

  isEditProfileOpen: false,
  setEditProfileOpen: (isEditProfileOpen) => set({ isEditProfileOpen }),

  isAccountSwitcherOpen: false,
  setAccountSwitcherOpen: (isAccountSwitcherOpen) => set({ isAccountSwitcherOpen }),

  isAdminPanelOpen: false,
  setAdminPanelOpen: (isAdminPanelOpen) => set({ isAdminPanelOpen }),
  adminPanelTab: 'users',
  setAdminPanelTab: (adminPanelTab) => set({ adminPanelTab }),
  markAdminOrdersRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.type === 'admin_order' ? { ...n, read: true } : n,
      ),
    }));
    persistCurrentAccount(get);
  },

  isModPanelOpen: false,
  setModPanelOpen: (isModPanelOpen) => set({ isModPanelOpen }),

  chatNurseryId: null,
  chatPetName: null,
  openBreederChat: (nurseryId, petName) =>
    set({ chatNurseryId: nurseryId, chatPetName: petName ?? null }),
  closeBreederChat: () => set({ chatNurseryId: null, chatPetName: null }),

  homeCategory: initialAccountBundle.data.homeCategory,
  setHomeCategory: (homeCategory) => {
    set({ homeCategory });
    persistCurrentAccount(get);
  },

  filters: initialAccountBundle.data.filters,
  updateFilters: (patch) => {
    set((state) => ({ filters: { ...state.filters, ...patch } }));
    persistCurrentAccount(get);
  },
  resetFilters: () => {
    set({
      filters: {
        ...DEFAULT_FILTERS,
        minPrice: 4000,
        maxPrice: 150000,
      },
    });
    persistCurrentAccount(get);
  },
  openSearchWithQuery: (opts) => {
    set((state) => ({
      activeTab: 'catalog',
      activePetId: null,
      filters: { ...state.filters, ...opts },
    }));
    persistCurrentAccount(get);
  },

  favoritePetIds: initialAccountBundle.data.favoritePetIds,
  toggleFavoritePet: (petId) => {
    const current = get().favoritePetIds;
    const exists = current.includes(petId);
    if (exists) {
      set({
        favoritePetIds: current.filter((id) => id !== petId),
        compareIds: get().compareIds.filter((id) => id !== petId),
      });
      get().showToast('Удалено из избранного', 'info');
    } else {
      set({ favoritePetIds: [petId, ...current] });
      get().showToast('Добавлено в избранное', 'success');
    }
    persistCurrentAccount(get);
    void get().heartbeatPresence();
  },
  clearFavoritePets: () => {
    set({ favoritePetIds: [], compareIds: [] });
    persistCurrentAccount(get);
    get().showToast('Список избранного очищен', 'info');
  },

  favoriteNurseryIds: initialAccountBundle.data.favoriteNurseryIds,
  toggleFavoriteNursery: (nurseryId) => {
    const current = get().favoriteNurseryIds;
    const exists = current.includes(nurseryId);
    set({
      favoriteNurseryIds: exists
        ? current.filter((id) => id !== nurseryId)
        : [nurseryId, ...current],
    });
    persistCurrentAccount(get);
    get().showToast(
      exists ? 'Питомник удалён из подписок' : 'Питомник сохранён в подписки',
      exists ? 'info' : 'success',
    );
  },

  compareIds: initialAccountBundle.data.compareIds,
  toggleCompare: (petId) => {
    const current = get().compareIds;
    if (current.includes(petId)) {
      set({ compareIds: current.filter((id) => id !== petId) });
      persistCurrentAccount(get);
      return;
    }
    if (current.length >= 3) {
      get().showToast('Можно сравнить до 3 позиций одновременно', 'warning');
      return;
    }
    set({ compareIds: [...current, petId] });
    persistCurrentAccount(get);
  },
  removeCompare: (petId) => {
    set((state) => ({ compareIds: state.compareIds.filter((id) => id !== petId) }));
    persistCurrentAccount(get);
  },

  recentlyViewedIds: initialAccountBundle.data.recentlyViewedIds,

  cartItems: initialAccountBundle.data.cartItems,
  addToCart: (petId, includeKit = false) => {
    const pet = get().catalogItems.find((p) => p.id === petId);
    if (!pet) return;
    if (pet.status === 'reserved' || pet.status === 'hidden') {
      get().showToast('Эта позиция сейчас недоступна для добавления', 'warning');
      return;
    }

    const cur = get().cartItems;
    const existing = cur.find((c) => c.petId === petId);
    if (existing) {
      if (pet.kind === 'accessory') {
        set({
          cartItems: cur.map((c) =>
            c.petId === petId ? { ...c, quantity: c.quantity + 1, selected: true } : c,
          ),
        });
        get().showToast(`Количество «${pet.name}» увеличено`, 'success');
      } else {
        get().showToast(`«${pet.name}» уже в вашей корзине`, 'info');
      }
    } else {
      set({
        cartItems: [
          {
            petId,
            quantity: 1,
            includeKit,
            selected: true,
            addedAt: 'Только что',
          },
          ...cur,
        ],
      });
      get().showToast(`«${pet.name}» добавлен в корзину`, 'success');
    }

    persistCurrentAccount(get);
    void get().heartbeatPresence({
      action: 'Добавление в корзину',
      detail: `${pet.name} (${pet.price.toLocaleString('ru-RU')} ₽)`,
      tone: 'info',
    });
  },

  removeFromCart: (petId) => {
    set((s) => ({ cartItems: s.cartItems.filter((c) => c.petId !== petId) }));
    persistCurrentAccount(get);
    get().showToast('Позиция удалена из корзины', 'info');
    void get().heartbeatPresence();
  },

  setCartQuantity: (petId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(petId);
      return;
    }
    const pet = get().catalogItems.find((p) => p.id === petId);
    const safeQty = pet?.kind === 'accessory' ? Math.min(10, quantity) : 1;
    set((s) => ({
      cartItems: s.cartItems.map((c) => (c.petId === petId ? { ...c, quantity: safeQty } : c)),
    }));
    persistCurrentAccount(get);
    void get().heartbeatPresence();
  },

  toggleCartItemSelected: (petId) => {
    set((s) => ({
      cartItems: s.cartItems.map((c) => (c.petId === petId ? { ...c, selected: !c.selected } : c)),
    }));
    persistCurrentAccount(get);
  },

  toggleCartItemKit: (petId) => {
    set((s) => ({
      cartItems: s.cartItems.map((c) =>
        c.petId === petId ? { ...c, includeKit: !c.includeKit } : c,
      ),
    }));
    persistCurrentAccount(get);
  },

  clearCart: () => {
    set({ cartItems: [] });
    persistCurrentAccount(get);
    get().showToast('Корзина очищена', 'info');
    void get().heartbeatPresence();
  },

  checkoutCart: ({ format, dateLabel, timeSlot, phone, comment, paymentMethod }) => {
    const state = get();
    const selectedItems = state.cartItems.filter((c) => c.selected);
    if (selectedItems.length === 0) return null;

    const newBookings: BookingRecord[] = [];
    const newNotifs: AppNotification[] = [];
    const orderItems: RealtimeOrderItem[] = [];
    let firstId: string | null = null;
    let totalDeposit = 0;
    let totalOrderSum = 0;
    let totalDelivery = 0;

    selectedItems.forEach((ci, idx) => {
      const pet = state.catalogItems.find((p) => p.id === ci.petId);
      if (!pet || pet.status === 'reserved' || pet.status === 'hidden') return;
      const nursery = getNurseryById(pet.nurseryId);
      const kit = ADDON_KITS.find((k) => k.id === pet.recommendedKitId) ?? ADDON_KITS[0]!;
      const kitPrice = ci.includeKit && pet.kind !== 'accessory' ? kit.price : 0;
      const deliveryFee = format === 'delivery' && idx === 0 ? 2500 : 0;
      const itemDeposit = pet.depositAmount * ci.quantity + deliveryFee;
      const itemTotal = pet.price * ci.quantity + kitPrice;
      const remainder = Math.max(0, itemTotal - pet.depositAmount * ci.quantity);
      const bookingId = `LK-${Math.floor(1000 + Math.random() * 8999)}`;
      if (!firstId) firstId = bookingId;

      totalDeposit += itemDeposit;
      totalOrderSum += itemTotal;
      totalDelivery += deliveryFee;

      orderItems.push({
        petId: pet.id,
        petName: pet.name,
        petBreed: pet.breed,
        petImage: pet.image,
        quantity: ci.quantity,
        price: pet.price,
        depositAmount: pet.depositAmount,
        addOnKitTitle: kitPrice > 0 ? kit.title : undefined,
        addOnKitPrice: kitPrice,
      });

      newBookings.push({
        id: bookingId,
        petId: pet.id,
        petName: ci.quantity > 1 ? `${pet.name} × ${ci.quantity}` : pet.name,
        petBreed: pet.breed,
        petAge: pet.ageLabel,
        petImage: pet.image,
        nurseryId: nursery.id,
        nurseryName: `Питомник «${nursery.name}»`,
        breederName: nursery.ownerName,
        city: pet.city,
        address: nursery.address,
        metro: nursery.metro,
        driveTimeMin: nursery.driveTimeMin,
        mapPreviewImage: nursery.mapPreviewImage,
        format,
        dateLabel,
        timeSlot,
        applicantName: state.profile.name,
        applicantHandle: state.profile.username,
        applicantPhone: phone || state.profile.phone,
        comment,
        depositAmount: itemDeposit,
        deliveryFee,
        addOnKitTitle: kitPrice > 0 ? kit.title : undefined,
        addOnKitPrice: kitPrice,
        remainderAmount: remainder,
        paymentMethod,
        status: 'active',
        createdAt: 'Только что',
        addedToCalendar: false,
      });

      newNotifs.push({
        id: `notif-${Date.now()}-${idx}`,
        title: `Заказ ${bookingId} оформлен`,
        body: `${pet.name}: депозит ${itemDeposit.toLocaleString('ru-RU')} ₽ на эскроу. ${dateLabel}, ${timeSlot}.`,
        time: 'Только что',
        type: 'booking',
        read: false,
        petId: pet.id,
      });
    });

    if (newBookings.length === 0 || !firstId) return null;

    set((s) => ({
      bookings: [...newBookings, ...s.bookings],
      notifications: [...newNotifs, ...s.notifications],
      cartItems: s.cartItems.filter((c) => !c.selected),
      confirmedBookingId: firstId,
    }));
    persistCurrentAccount(get);

    const orderRecord: RealtimeOrderRecord = {
      id: firstId,
      buyerTgId: state.activeTgId,
      buyerName: state.tgIdentity?.name || state.profile.name,
      buyerUsername: state.tgIdentity?.username || state.profile.username,
      buyerPhone: phone || state.profile.phone,
      city: state.selectedCity,
      items: orderItems,
      format,
      dateLabel,
      timeSlot,
      paymentMethod,
      depositTotal: totalDeposit,
      deliveryFee: totalDelivery,
      orderTotal: totalOrderSum + totalDelivery,
      comment: comment.trim(),
      createdAt: Date.now(),
    };

    void publishOrderNotification(orderRecord).then((next) =>
      applySharedRealtimeState(set, get, next),
    );

    get().showToast(`Оформлено позиций: ${newBookings.length} через эскроу`, 'success');
    void get().heartbeatPresence({
      action: 'Оформление корзины',
      detail: `${newBookings.length} поз. на эскроу (${paymentMethod})${comment.trim() ? ` • «${comment.trim()}»` : ''}`,
      tone: 'success',
    });
    return firstId;
  },

  bookings: initialAccountBundle.data.bookings,
  createBooking: (booking) => {
    const s = get();
    set((state) => ({
      bookings: [booking, ...state.bookings],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Бронь ${booking.id} подтверждена`,
          body: `Задаток ${booking.depositAmount.toLocaleString('ru-RU')} ₽ захолдирован на эскроу. Встреча: ${booking.dateLabel}, ${booking.timeSlot}.`,
          time: 'Только что',
          type: 'booking',
          read: false,
          petId: booking.petId,
        },
        ...state.notifications,
      ],
    }));
    persistCurrentAccount(get);

    const cleanComment =
      booking.comment === 'По стандартным условиям питомника' ? '' : (booking.comment || '').trim();
    const orderRecord: RealtimeOrderRecord = {
      id: booking.id,
      buyerTgId: s.activeTgId,
      buyerName: booking.applicantName,
      buyerUsername: booking.applicantHandle,
      buyerPhone: booking.applicantPhone,
      city: booking.city,
      items: [
        {
          petId: booking.petId,
          petName: booking.petName,
          petBreed: booking.petBreed,
          petImage: booking.petImage,
          quantity: 1,
          price: booking.depositAmount - booking.deliveryFee + booking.remainderAmount - booking.addOnKitPrice,
          depositAmount: booking.depositAmount - booking.deliveryFee,
          addOnKitTitle: booking.addOnKitTitle,
          addOnKitPrice: booking.addOnKitPrice,
        },
      ],
      format: booking.format,
      dateLabel: booking.dateLabel,
      timeSlot: booking.timeSlot,
      paymentMethod: booking.paymentMethod,
      depositTotal: booking.depositAmount,
      deliveryFee: booking.deliveryFee,
      orderTotal: booking.depositAmount + booking.remainderAmount,
      comment: cleanComment,
      createdAt: Date.now(),
    };

    void publishOrderNotification(orderRecord).then((next) =>
      applySharedRealtimeState(set, get, next),
    );

    void get().heartbeatPresence({
      action: 'Новая бронь',
      detail: `${booking.petName} — задаток ${booking.depositAmount.toLocaleString('ru-RU')} ₽${cleanComment ? ` • «${cleanComment}»` : ''}`,
      tone: 'success',
    });
  },
  toggleBookingCalendar: (bookingId) => {
    set((state) => ({
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, addedToCalendar: true } : b,
      ),
    }));
    persistCurrentAccount(get);
  },
  cancelBooking: (bookingId) => {
    set((state) => ({
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'cancelled' } : b,
      ),
    }));
    persistCurrentAccount(get);
    get().showToast('Бронь отменена. Задаток возвращён на счёт', 'info');
  },

  chatThreads: initialAccountBundle.data.chatThreads,
  sendChatMessage: (nurseryId, text) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const existing = get().chatThreads[nurseryId] || [];
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text, time };
    set((state) => ({
      chatThreads: {
        ...state.chatThreads,
        [nurseryId]: [...existing, userMsg],
      },
    }));
    persistCurrentAccount(get);

    setTimeout(() => {
      const replyDate = new Date();
      const replyTime = `${String(replyDate.getHours()).padStart(2, '0')}:${String(replyDate.getMinutes()).padStart(2, '0')}`;
      const reply: ChatMessage = {
        id: `b-${Date.now() + 1}`,
        sender: 'breeder',
        text: 'Спасибо за сообщение! Документы и ветпаспорт приготовлю к вашему визиту. До связи в «Лапках»!',
        time: replyTime,
      };
      set((state) => ({
        chatThreads: {
          ...state.chatThreads,
          [nurseryId]: [...(state.chatThreads[nurseryId] || []), reply],
        },
      }));
      persistCurrentAccount(get);
    }, 700);
  },

  notifications: initialAccountBundle.data.notifications,
  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
    persistCurrentAccount(get);
  },
  markNotificationRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    persistCurrentAccount(get);
  },

  profile: initialAccountBundle.data.profile,
  updateProfile: (patch) => {
    set((state) => ({
      profile: { ...state.profile, ...patch },
      ...(patch.city ? { selectedCity: patch.city } : {}),
      deviceAccounts: state.deviceAccounts.map((a) =>
        a.accountId === state.activeAccountId
          ? {
            ...a,
            name: patch.name ?? a.name,
            city: patch.city ?? a.city,
            storeName: patch.storeName ?? a.storeName,
          }
          : a,
      ),
    }));
    persistCurrentAccount(get);
    void get().heartbeatPresence();
  },

  tgIdentity: null,
  setTgIdentity: (tgIdentity) => set({ tgIdentity }),

  // Live Realtime state
  catalogItems: mergeCatalog(initialRealtime.overrides, initialRealtime.customItems),
  rtOverrides: initialRealtime.overrides,
  rtCustomItems: initialRealtime.customItems,
  rtUsers: initialRealtime.users,
  rtBans: initialRealtime.bans,
  rtRoles: initialRealtime.roles,
  rtLogs: initialRealtime.logs,
  rtOrders: initialRealtime.orders ?? [],
  rtAnnouncement: initialRealtime.announcement,

  initRealtime: () => {
    let active = true;
    syncAdminOrderAlerts(get, set);
    fetchInitialRealtimeState()
      .then((shared) => {
        if (active) applySharedRealtimeState(set, get, shared);
      })
      .catch(() => { });

    const unsub = subscribeRealtimeUpdates((shared) => {
      if (active) applySharedRealtimeState(set, get, shared);
    });

    void get().heartbeatPresence();
    const interval = setInterval(() => {
      if (active) void get().heartbeatPresence();
    }, 15000);

    return () => {
      active = false;
      clearInterval(interval);
      unsub();
    };
  },

  heartbeatPresence: async (logAction) => {
    const s = get();
    const spent = s.bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + b.depositAmount, 0);

    const record: RealtimeUserRecord = {
      tgId: s.activeTgId,
      accountId: s.activeAccountId,
      name: s.tgIdentity?.name || s.profile.name,
      username: s.tgIdentity?.username || s.profile.username,
      avatarUrl: s.tgIdentity?.avatarUrl || s.profile.avatarUrl,
      city: s.selectedCity,
      platform: getPlatformName(),
      cartCount: s.cartItems.reduce((sum, c) => sum + c.quantity, 0),
      favoritesCount: s.favoritePetIds.length,
      bookingsCount: s.bookings.length,
      totalSpent: spent,
      online: true,
      lastSeenAt: Date.now(),
    };

    const nextShared = await publishPresence(record, logAction);
    if (nextShared) {
      applySharedRealtimeState(set, get, nextShared);
    }
  },

  adminBanUser: async (targetTgId, reason) => {
    const s = get();
    try {
      const next = await dispatchAdminAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'ban', targetTgId, reason },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast(`Пользователь ID ${targetTgId} заблокирован`, 'warning');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка блокировки', 'warning');
    }
  },

  adminUnbanUser: async (targetTgId) => {
    const s = get();
    try {
      const next = await dispatchAdminAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'unban', targetTgId },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast(`Пользователь ID ${targetTgId} разблокирован`, 'success');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка разблокировки', 'warning');
    }
  },

  adminSetRole: async (targetTgId, role) => {
    const s = get();
    try {
      const next = await dispatchAdminAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'set_role', targetTgId, role },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast(
        role === 'moderator'
          ? `ID ${targetTgId} назначен модератором`
          : `Права модератора сняты с ID ${targetTgId}`,
        'info',
      );
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка смены роли', 'warning');
    }
  },

  adminSetAnnouncement: async (text, active, tone = 'accent') => {
    const s = get();
    try {
      const next = await dispatchAdminAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'set_announcement', text, active, tone },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast(active ? 'Объявление опубликовано на витрине' : 'Объявление скрыто', 'info');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка обновления баннера', 'warning');
    }
  },

  adminClearLogs: async () => {
    const s = get();
    try {
      const next = await dispatchAdminAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'clear_logs' },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast('Локальная лента событий очищена', 'info');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Не удалось очистить логи', 'warning');
    }
  },

  modUpdateItem: async (patch) => {
    const s = get();
    try {
      const next = await dispatchModAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'update_override', ...patch },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast('Изменения применены в реальном времени', 'success');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка обновления товара', 'warning');
    }
  },

  modAddOrEditCustomItem: async (item) => {
    const s = get();
    try {
      const next = await dispatchModAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'upsert_custom_item', item },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast(`Товар «${item.name}» сохранён в каталоге`, 'success');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка сохранения товара', 'warning');
    }
  },

  modDeleteCustomItem: async (id) => {
    const s = get();
    try {
      const next = await dispatchModAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'delete_custom_item', id },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast('Товар удалён из каталога', 'info');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка удаления товара', 'warning');
    }
  },

  modResetOverride: async (id) => {
    const s = get();
    try {
      const next = await dispatchModAction(
        { tgId: s.activeTgId, name: s.profile.name, username: s.profile.username },
        { action: 'reset_override', id },
      );
      applySharedRealtimeState(set, get, next);
      get().showToast('Правки карточки сброшены к оригиналу', 'info');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Ошибка сброса правок', 'warning');
    }
  },

  toasts: [],
  showToast: (text, tone = 'success') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-2), { id, text, tone }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 2600);
  },
  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

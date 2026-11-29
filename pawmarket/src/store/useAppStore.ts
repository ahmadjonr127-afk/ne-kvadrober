import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppNotification,
  BookingRecord,
  ChatMessage,
  MainTab,
  PetItem,
  SearchFilters,
  ThemeMode,
  ToastMessage,
  UserProfile,
} from '../types';
import { MOSCOW_MAP_PREVIEW, USER_AVATAR_DEFAULT } from '../data/nurseries';

interface AppState {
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

  chatNurseryId: string | null;
  chatPetName: string | null;
  openBreederChat: (nurseryId: string, petName?: string) => void;
  closeBreederChat: () => void;

  // Home category filter
  homeCategory: 'all' | 'dogs' | 'cats' | 'birds' | 'rodents' | 'exotics';
  setHomeCategory: (cat: 'all' | 'dogs' | 'cats' | 'birds' | 'rodents' | 'exotics') => void;

  // Search & Filter state
  filters: SearchFilters;
  updateFilters: (patch: Partial<SearchFilters>) => void;
  resetFilters: () => void;
  openSearchWithQuery: (opts?: Partial<SearchFilters>) => void;

  // Favorites & Comparison
  favoritePetIds: string[];
  toggleFavoritePet: (petId: string) => void;
  clearFavoritePets: () => void;

  favoriteNurseryIds: string[];
  toggleFavoriteNursery: (nurseryId: string) => void;

  compareIds: string[];
  toggleCompare: (petId: string) => void;
  removeCompare: (petId: string) => void;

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

  // Live Telegram identity (non-persisted – read from TG WebApp on mount)
  tgIdentity: { name: string; username: string; avatarUrl: string; id: number } | null;
  setTgIdentity: (identity: AppState['tgIdentity']) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  activeTag: null,
  categoryGroup: 'dogs',
  minPrice: 10000,
  maxPrice: 120000,
  onlyVetPassport: true,
  onlyPedigree: true,
  onlyVetChecked: false,
  onlyKidFriendly: false,
  onlyDelivery: false,
  cityScope: 'Москва (в пределах МКАД + 30 км)',
  selectedBreed: null,
  size: 'any',
  coat: 'any',
  features: [],
  nurseryId: null,
};

const INITIAL_BOOKINGS: BookingRecord[] = [
  {
    id: 'LK-9042',
    petId: 'oliver',
    petName: 'Корги «Оливер»',
    petBreed: 'Вельш-корги пемброк',
    petAge: '3 мес.',
    petImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCW95wqPApXGfrEQ7hyL-FxgFwiKo51yPuGV0799FRPtUbiRwrTzgZurDuruO7l_OAUpApfJhmHx5AiT2yI-_UdhjCPZVFgh_dqXaC3JqLUsjv-9tgKnjG9zVs-ndkX7thnMlWoXxWhbKVMxzksUVL2PY34lbX8eqkJR5A8_jIPKF2S4uXYWQbHIsNY71_6R5Y1Yq6V-9tms5w0Q-ny2WBAwHDPj9JAkocvixpJCjA',
    nurseryId: 'nursery-solnechny',
    nurseryName: 'Питомник «Солнечный Хвост»',
    breederName: 'Елена В.',
    city: 'Москва',
    address: 'Москва, ул. Баррикадная, 12',
    metro: 'Питомник, подъезд 3, код домофона 42K',
    driveTimeMin: 25,
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    format: 'meeting',
    dateLabel: 'Завтра, 29 нояб.',
    timeSlot: '16:00–18:00',
    applicantName: 'Алексей Смирнов',
    applicantHandle: '@alex_designer',
    applicantPhone: '+7 (999) 123-45-67',
    comment: 'Хотим приехать всей семьей с ребенком',
    depositAmount: 5000,
    deliveryFee: 0,
    addOnKitPrice: 0,
    remainderAmount: 50000,
    paymentMethod: 'tg_pay',
    status: 'active',
    createdAt: '28 ноября, 14:20',
    addedToCalendar: false,
  },
  {
    id: 'LK-7814',
    petId: 'kleo',
    petName: 'Клео',
    petBreed: 'Скоттиш-фолд',
    petAge: '2.5 мес.',
    petImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCYPQuFVa3n8cPZstlrCQi--bjEt5zo1Sunw82gHcUZxghP1dOoAk44eezw7CiXY2_gUjMgbZutUbi_4mswGSze3-lLWn_Vte_4tn9eFDZWdXMKdvN-u_Sr8lbT3pl3R8YgnGxaH841I4BT-mZ_Utf6LGefAJcvhfP7igmyZ4lbWx9j_KqmsqK3RbfVXQgFHHxuZKfQwckN6MdfpGYxHdd2X6C-7XwXNTvSETV9YTY',
    nurseryId: 'nursery-mooncat',
    nurseryName: 'Питомник «MoonCat»',
    breederName: 'Анна М.',
    city: 'Москва',
    address: 'Москва, пр-т Мира, 102',
    metro: 'м. Алексеевская',
    driveTimeMin: 20,
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    format: 'meeting',
    dateLabel: '14 ноября',
    timeSlot: '14:00–16:00',
    applicantName: 'Алексей Смирнов',
    applicantHandle: '@alex_designer',
    applicantPhone: '+7 (999) 123-45-67',
    comment: 'Предварительное знакомство',
    depositAmount: 3800,
    deliveryFee: 0,
    addOnKitPrice: 0,
    remainderAmount: 34200,
    paymentMethod: 'card',
    status: 'completed',
    createdAt: '12 ноября, 11:05',
    addedToCalendar: true,
  },
];

export function computeMatchScore(pet: PetItem, profile: UserProfile): number {
  let score = 74;
  if (
    (profile.lookingFor === 'dogs' && pet.category === 'dogs') ||
    (profile.lookingFor === 'cats' && pet.category === 'cats') ||
    (profile.lookingFor === 'other' && ['birds', 'rodents', 'exotics'].includes(pet.category))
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

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeTab: 'home',
      setActiveTab: (tab) => set({ activeTab: tab }),

      themeMode: 'light',
      setThemeMode: (mode) => set({ themeMode: mode }),
      cycleThemeMode: () => {
        const order: ThemeMode[] = ['light', 'dark', 'auto'];
        const cur = get().themeMode;
        const next = order[(order.indexOf(cur) + 1) % order.length];
        set({ themeMode: next });
        const label = next === 'dark' ? 'Тёмная тема' : next === 'light' ? 'Светлая тема' : 'Авто (как в Telegram)';
        get().showToast(label, 'info');
      },

      selectedCity: 'Москва',
      setSelectedCity: (city) => set({ selectedCity: city }),

      activePetId: null,
      openPetDetail: (petId) => set({ activePetId: petId }),
      closePetDetail: () => set({ activePetId: null }),

      bookingPetId: null,
      openBooking: (petId) => set({ bookingPetId: petId, activePetId: null }),
      closeBooking: () => set({ bookingPetId: null }),

      confirmedBookingId: null,
      openConfirmedBooking: (bookingId) => set({ confirmedBookingId: bookingId, bookingPetId: null }),
      closeConfirmedBooking: () => set({ confirmedBookingId: null }),

      isBreedParamsOpen: false,
      setBreedParamsOpen: (open) => set({ isBreedParamsOpen: open }),

      isCompareOpen: false,
      setCompareOpen: (open) => set({ isCompareOpen: open }),

      isEditProfileOpen: false,
      setEditProfileOpen: (open) => set({ isEditProfileOpen: open }),

      chatNurseryId: null,
      chatPetName: null,
      openBreederChat: (nurseryId, petName) =>
        set({ chatNurseryId: nurseryId, chatPetName: petName ?? null }),
      closeBreederChat: () => set({ chatNurseryId: null, chatPetName: null }),

      homeCategory: 'all',
      setHomeCategory: (homeCategory) => set({ homeCategory }),

      filters: DEFAULT_FILTERS,
      updateFilters: (patch) =>
        set((state) => ({ filters: { ...state.filters, ...patch } })),
      resetFilters: () =>
        set({
          filters: {
            ...DEFAULT_FILTERS,
            onlyVetPassport: false,
            onlyPedigree: false,
            minPrice: 5000,
            maxPrice: 120000,
          },
        }),
      openSearchWithQuery: (opts) =>
        set((state) => ({
          activeTab: 'catalog',
          activePetId: null,
          filters: { ...state.filters, ...opts },
        })),

      favoritePetIds: ['oliver', 'luna', 'archi', 'zevs'],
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
      },
      clearFavoritePets: () => {
        set({ favoritePetIds: [], compareIds: [] });
        get().showToast('Список избранного очищен', 'info');
      },

      favoriteNurseryIds: ['nursery-solnechny', 'nursery-mooncat'],
      toggleFavoriteNursery: (nurseryId) => {
        const current = get().favoriteNurseryIds;
        const exists = current.includes(nurseryId);
        set({
          favoriteNurseryIds: exists
            ? current.filter((id) => id !== nurseryId)
            : [nurseryId, ...current],
        });
        get().showToast(
          exists ? 'Питомник удалён из подписок' : 'Питомник сохранён в подписки',
          exists ? 'info' : 'success',
        );
      },

      compareIds: ['oliver', 'luna'],
      toggleCompare: (petId) => {
        const current = get().compareIds;
        if (current.includes(petId)) {
          set({ compareIds: current.filter((id) => id !== petId) });
          return;
        }
        if (current.length >= 3) {
          get().showToast('Можно сравнить до 3 питомцев одновременно', 'warning');
          return;
        }
        set({ compareIds: [...current, petId] });
      },
      removeCompare: (petId) =>
        set((state) => ({ compareIds: state.compareIds.filter((id) => id !== petId) })),

      bookings: INITIAL_BOOKINGS,
      createBooking: (booking) =>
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
        })),
      toggleBookingCalendar: (bookingId) =>
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId ? { ...b, addedToCalendar: true } : b,
          ),
        })),
      cancelBooking: (bookingId) => {
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId ? { ...b, status: 'cancelled' } : b,
          ),
        }));
        get().showToast('Бронь отменена. Задаток возвращён на счёт', 'info');
      },

      chatThreads: {
        'nursery-solnechny': [
          {
            id: 'm1',
            sender: 'breeder',
            text: 'Здравствуйте! Оливер сегодня прошёл плановый осмотр у ветеринара — малыш бодрый, весит 3,4 кг. Можем показать по видео или ждём вас завтра на Баррикадной.',
            time: '12:40',
          },
        ],
        'nursery-mooncat': [
          {
            id: 'm2',
            sender: 'breeder',
            text: 'Добрый день! У Клео готовы результаты гентестов и метрика WCF. Подскажите, в какой день вам удобно приехать познакомиться?',
            time: 'Вчера',
          },
        ],
      },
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

        setTimeout(() => {
          const reply: ChatMessage = {
            id: `b-${Date.now() + 1}`,
            sender: 'breeder',
            text: 'Спасибо за сообщение! Документы РКФ/WCF и оригинал ветпаспорта приготовлю к вашему визиту. До связи в «Лапках»!',
            time,
          };
          set((state) => ({
            chatThreads: {
              ...state.chatThreads,
              [nurseryId]: [...(state.chatThreads[nurseryId] || []), reply],
            },
          }));
        }, 700);
      },

      notifications: [
        {
          id: 'n1',
          title: 'Встреча с Оливером завтра',
          body: 'Заводчик Елена В. («Солнечный Хвост») подтвердила время 16:00–18:00.',
          time: '15 мин назад',
          type: 'booking',
          read: false,
          petId: 'oliver',
        },
        {
          id: 'n2',
          title: 'Ветконтроль РКФ пройден',
          body: 'Для щенка «Малыш Моти» загружен свежий ветсертификат и чип.',
          time: '2 ч назад',
          type: 'vet',
          read: false,
          petId: 'moti',
        },
        {
          id: 'n3',
          title: 'Снижение спроса в вашей подборке',
          body: 'У британки Луны остался последний свободный котёнок ny12.',
          time: 'Вчера',
          type: 'nursery',
          read: true,
          petId: 'luna',
        },
      ],
      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),
      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      profile: {
        name: 'Алексей Смирнов',
        username: '@alex_designer',
        phone: '+7 (999) 123-45-67',
        email: 'alex.smirnov@example.com',
        emailVerified: true,
        city: 'Москва',
        district: 'Москва, м. Крылатское',
        avatarUrl: USER_AVATAR_DEFAULT,
        gosuslugiVerified: true,
        gosuslugiDate: '14 февраля 2025 г.',
        tgCloudPasswordActive: true,
        verifiedCardMask: 'MIR •••• 8841',
        lookingFor: 'dogs',
        experience: 'medium',
        housing: 'apartment',
        hasKids: true,
        hasOtherPets: false,
        botNotifications: true,
      },
      updateProfile: (patch) => {
        set((state) => ({ profile: { ...state.profile, ...patch } }));
        if (patch.city) {
          set({ selectedCity: patch.city });
        }
      },

      tgIdentity: null,
      setTgIdentity: (identity) => set({ tgIdentity: identity }),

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
    }),
    {
      name: 'lapki-storage-v1',
      partialize: (state) => ({
        themeMode: state.themeMode,
        selectedCity: state.selectedCity,
        favoritePetIds: state.favoritePetIds,
        favoriteNurseryIds: state.favoriteNurseryIds,
        compareIds: state.compareIds,
        bookings: state.bookings,
        chatThreads: state.chatThreads,
        notifications: state.notifications,
        profile: state.profile,
      }),
    },
  ),
);

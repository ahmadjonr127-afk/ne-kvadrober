import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Order, SavedAddress, ThemeMode, TabId, ToastMessage, CategoryId } from '../types';
import { pets } from '../data/pets';

type ProfileTab = 'orders' | 'favorites' | 'addresses';

interface AppState {
  activeTab: TabId;
  profileTab: ProfileTab;
  selectedPetId: string | null;
  catalogCategory: CategoryId;
  catalogSearch: string;
  focusCatalogSearch: boolean;
  isMatchmakerOpen: boolean;
  activeStoryId: string | null;

  cart: CartItem[];
  favorites: string[];
  compareIds: string[];
  viewedStories: string[];
  recentSearches: string[];
  orders: Order[];
  bonusPoints: number;
  savedAddresses: SavedAddress[];
  themeMode: ThemeMode;
  toasts: ToastMessage[];

  setActiveTab: (tab: TabId) => void;
  setProfileTab: (tab: ProfileTab) => void;
  setSelectedPetId: (id: string | null) => void;
  setCatalogCategory: (cat: CategoryId) => void;
  setCatalogSearch: (search: string) => void;
  setFocusCatalogSearch: (focus: boolean) => void;
  setMatchmakerOpen: (open: boolean) => void;
  setActiveStoryId: (id: string | null) => void;

  addToCart: (petId: string) => void;
  removeFromCart: (petId: string) => void;
  updateQuantity: (petId: string, quantity: number) => void;
  clearCart: () => void;

  toggleFavorite: (petId: string) => void;
  toggleCompare: (petId: string) => void;
  clearCompare: () => void;
  markStoryViewed: (storyId: string) => void;
  addRecentSearch: (q: string) => void;

  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  repeatOrder: (orderId: string) => void;

  addBonusPoints: (points: number) => void;

  addAddress: (address: SavedAddress) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  setThemeMode: (mode: ThemeMode) => void;

  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeTab: 'home',
      profileTab: 'orders',
      selectedPetId: null,
      catalogCategory: 'all',
      catalogSearch: '',
      focusCatalogSearch: false,
      isMatchmakerOpen: false,
      activeStoryId: null,

      cart: [],
      favorites: ['dog-1', 'cat-1'],
      compareIds: [],
      viewedStories: [],
      recentSearches: ['Корги', 'Мейн-кун', 'Переноска'],
      orders: [
        {
          id: 'PM-10001',
          createdAt: '2026-11-20T14:30:00.000Z',
          items: [
            {
              petId: 'cat-1',
              name: 'Луна',
              breed: 'Британская золотая шиншилла',
              image: 'https://images.unsplash.com/photo-1615497001839-b0a0eac3274c?auto=format&fit=crop&w=600&q=80',
              price: 49000,
              quantity: 1,
            },
          ],
          subtotal: 49000,
          discount: 0,
          usedBonus: 0,
          deliveryCost: 0,
          total: 49000,
          deliveryMethod: 'special_courier',
          paymentMethod: 'card',
          status: 'completed',
          customerName: 'Алексей Смирнов',
          phone: '+7 (999) 123-45-67',
          address: 'ул. Арбат, д. 15, кв. 42',
          earnedBonus: 2450,
        },
      ],
      bonusPoints: 1250,
      savedAddresses: [
        { id: 'addr-1', label: 'Дом', address: 'ул. Арбат, д. 15, кв. 42', isDefault: true },
        { id: 'addr-2', label: 'Офис', address: 'Пресненская наб., д. 12, Башня Федерация', isDefault: false },
      ],
      themeMode: 'auto',
      toasts: [],

      setActiveTab: (tab) => set({ activeTab: tab }),
      setProfileTab: (tab) => set({ profileTab: tab }),
      setSelectedPetId: (id) => set({ selectedPetId: id }),
      setCatalogCategory: (cat) => set({ catalogCategory: cat }),
      setCatalogSearch: (search) => set({ catalogSearch: search }),
      setFocusCatalogSearch: (focus) => set({ focusCatalogSearch: focus }),
      setMatchmakerOpen: (open) => set({ isMatchmakerOpen: open }),
      setActiveStoryId: (id) => set({ activeStoryId: id }),

      addToCart: (petId) =>
        set((state) => {
          const pet = pets.find((p) => p.id === petId);
          const maxStock = pet?.stock ?? 10;
          const existing = state.cart.find((c) => c.petId === petId);
          if (existing) {
            if (existing.quantity >= maxStock) {
              return {
                toasts: [
                  ...state.toasts,
                  {
                    id: `${Date.now()}-${Math.random()}`,
                    message: `Доступно максимум ${maxStock} шт. для «${pet?.name ?? 'товара'}»`,
                    type: 'info',
                    duration: 2500,
                  },
                ],
              };
            }
            return {
              cart: state.cart.map((c) =>
                c.petId === petId ? { ...c, quantity: c.quantity + 1 } : c,
              ),
            };
          }
          return { cart: [...state.cart, { petId, quantity: 1 }] };
        }),
      removeFromCart: (petId) =>
        set((state) => ({
          cart: state.cart.filter((c) => c.petId !== petId),
        })),
      updateQuantity: (petId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { cart: state.cart.filter((c) => c.petId !== petId) };
          }
          const pet = pets.find((p) => p.id === petId);
          const maxStock = pet?.stock ?? 10;
          const clamped = Math.min(quantity, maxStock);
          return {
            cart: state.cart.map((c) =>
              c.petId === petId ? { ...c, quantity: clamped } : c,
            ),
          };
        }),
      clearCart: () => set({ cart: [] }),

      toggleFavorite: (petId) =>
        set((state) => ({
          favorites: state.favorites.includes(petId)
            ? state.favorites.filter((id) => id !== petId)
            : [...state.favorites, petId],
        })),

      toggleCompare: (petId) =>
        set((state) => {
          if (state.compareIds.includes(petId)) {
            return { compareIds: state.compareIds.filter((id) => id !== petId) };
          }
          if (state.compareIds.length >= 3) {
            return {
              toasts: [
                ...state.toasts,
                {
                  id: `${Date.now()}-${Math.random()}`,
                  message: 'Можно сравнивать до 3 карточек одновременно',
                  type: 'info',
                  duration: 2600,
                },
              ],
            };
          }
          return { compareIds: [...state.compareIds, petId] };
        }),
      clearCompare: () => set({ compareIds: [] }),

      markStoryViewed: (storyId) =>
        set((state) => ({
          viewedStories: state.viewedStories.includes(storyId)
            ? state.viewedStories
            : [...state.viewedStories, storyId],
        })),

      addRecentSearch: (q) =>
        set((state) => {
          const clean = q.trim();
          if (clean.length < 2) return state;
          const next = [clean, ...state.recentSearches.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
          return { recentSearches: next };
        }),

      addOrder: (order) =>
        set((state) => ({
          orders: [order, ...state.orders],
          bonusPoints: Math.max(0, state.bonusPoints - (order.usedBonus ?? 0)) + order.earnedBonus,
        })),

      updateOrderStatus: (orderId, status) =>
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
        })),

      repeatOrder: (orderId) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return;
        order.items.forEach((item) => {
          const pet = pets.find((p) => p.id === item.petId);
          if (pet) {
            get().addToCart(pet.id);
          }
        });
        set({ activeTab: 'checkout' });
      },

      addBonusPoints: (points) =>
        set((state) => ({ bonusPoints: state.bonusPoints + points })),

      addAddress: (address) =>
        set((state) => ({
          savedAddresses: [...state.savedAddresses, address],
        })),
      removeAddress: (id) =>
        set((state) => ({
          savedAddresses: state.savedAddresses.filter((a) => a.id !== id),
        })),
      setDefaultAddress: (id) =>
        set((state) => ({
          savedAddresses: state.savedAddresses.map((a) => ({
            ...a,
            isDefault: a.id === id,
          })),
        })),

      setThemeMode: (mode) => set({ themeMode: mode }),

      showToast: (message, type) =>
        set((state) => ({
          toasts: [
            ...state.toasts,
            { id: `${Date.now()}-${Math.random()}`, message, type, duration: 3000 },
          ],
        })),
      removeToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'pawmarket-storage-v2',
      partialize: (state) => ({
        cart: state.cart,
        favorites: state.favorites,
        viewedStories: state.viewedStories,
        recentSearches: state.recentSearches,
        orders: state.orders,
        bonusPoints: state.bonusPoints,
        savedAddresses: state.savedAddresses,
        themeMode: state.themeMode,
      }),
    },
  ),
);

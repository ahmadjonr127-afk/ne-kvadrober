import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  ShoppingBag,
  Heart,
  MapPin,
  Star,
  Plus,
  Trash2,
  Sun,
  Moon,
  Monitor,
  ChevronRight,
  Sparkles,
  Crown,
} from 'lucide-react';
import SmartImage from '../components/common/SmartImage';
import PetCard from '../components/common/PetCard';
import OrderDetailModal from '../components/profile/OrderDetailModal';
import { useAppStore } from '../store/useAppStore';
import { useTelegram, useBackButton, useTheme } from '../hooks/useTelegram';
import { pets } from '../data/pets';
import { formatPrice } from '../utils/format';
import { cn } from '../utils/cn';
import type { ThemeMode, Order } from '../types';

type ProfileTab = 'orders' | 'favorites' | 'addresses';

const statusLabels: Record<Order['status'], { label: string; color: string }> = {
  processing: {
    label: 'В обработке',
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  preparing: {
    label: 'Ветосмотр',
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  delivering: {
    label: 'В пути',
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  },
  completed: {
    label: 'Доставлен',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
};

export default function ProfilePage() {
  const { user, haptic, openTelegramLink } = useTelegram();
  const orders = useAppStore((s) => s.orders);
  const favorites = useAppStore((s) => s.favorites);
  const bonusPoints = useAppStore((s) => s.bonusPoints);
  const { themeMode, isDark, setThemeMode, isTelegramEnv } = useTheme();
  const savedAddresses = useAppStore((s) => s.savedAddresses);
  const addAddress = useAppStore((s) => s.addAddress);
  const removeAddress = useAppStore((s) => s.removeAddress);
  const setDefaultAddress = useAppStore((s) => s.setDefaultAddress);
  const activeSection = useAppStore((s) => s.profileTab);
  const setActiveSection = useAppStore((s) => s.setProfileTab);
  const selectedPetId = useAppStore((s) => s.selectedPetId);
  const addToCart = useAppStore((s) => s.addToCart);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setMatchmakerOpen = useAppStore((s) => s.setMatchmakerOpen);
  const showToast = useAppStore((s) => s.showToast);

  const [newAddressLabel, setNewAddressLabel] = useState('');
  const [newAddressValue, setNewAddressValue] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useBackButton(activeSection !== 'orders' && !selectedPetId, () => setActiveSection('orders'));

  const favPets = pets.filter((p) => favorites.includes(p.id));
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;
  const initials = `${(user.first_name?.[0] ?? '').toUpperCase()}${(user.last_name?.[0] ?? '').toUpperCase()}`;

  const tierNextTarget = 5000;
  const tierProgress = Math.min(100, Math.round((bonusPoints / tierNextTarget) * 100));
  const isPlatinum = bonusPoints >= tierNextTarget;

  const handleAddAddress = () => {
    if (newAddressLabel.trim() && newAddressValue.trim()) {
      addAddress({
        id: `addr-${Date.now()}`,
        label: newAddressLabel.trim(),
        address: newAddressValue.trim(),
        isDefault: savedAddresses.length === 0,
      });
      setNewAddressLabel('');
      setNewAddressValue('');
      setShowAddForm(false);
      showToast('Адрес добавлен', 'success');
      haptic.notification('success');
    }
  };

  const themeModes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'auto', label: 'Авто', icon: Monitor },
    { id: 'light', label: 'Дневная', icon: Sun },
    { id: 'dark', label: 'Ночная', icon: Moon },
  ];

  const handleSelectTheme = (mode: ThemeMode) => {
    haptic.selection();
    document.documentElement.classList.add('theme-switching');
    window.setTimeout(() => {
      document.documentElement.classList.remove('theme-switching');
    }, 320);
    setThemeMode(mode);
  };

  return (
    <div className="pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <div className="px-4 pt-5 space-y-5">
        {/* Profile Header */}
        <div className="flex flex-col items-center text-center">
          {user.photo_url ? (
            <img
              src={user.photo_url}
              alt={user.first_name}
              className="w-20 h-20 rounded-full object-cover ring-2 ring-brand/25"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand to-brand-light flex items-center justify-center text-white font-display font-extrabold text-2xl relative shadow-glow">
              {initials}
              {user.is_premium && (
                <span className="absolute -top-1 -right-1 text-lg">👑</span>
              )}
            </div>
          )}
          <h2 className="font-display font-extrabold text-lg text-gray-900 dark:text-white mt-3">
            {user.first_name} {user.last_name ?? ''}
          </h2>
          {user.username && (
            <p className="text-sm text-gray-500 dark:text-gray-400">@{user.username}</p>
          )}
          <p className="text-xs text-gray-400 mt-0.5">Telegram ID: #{user.id}</p>
          <span className="inline-flex items-center gap-1.5 mt-2 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-3 py-1 rounded-full text-xs font-bold">
            <Crown size={12} />
            {isPlatinum ? 'Platinum Club • Кэшбэк 8%' : 'Gold Member • Кэшбэк 5%'}
          </span>
        </div>

        {/* Loyalty Card with subtle metallic sheen */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-zinc-900 rounded-3xl p-4 text-white shadow-soft space-y-3 border border-white/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent animate-sheen"
          />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[11px] text-gray-300">Баланс бонусов</p>
              <p className="font-display text-2xl font-extrabold mt-0.5">
                {bonusPoints.toLocaleString('ru-RU')} Б
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
              1 Б = 1 ₽
            </span>
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-gray-300 mb-1.5">
              <span>{isPlatinum ? 'Максимальный уровень!' : 'До Platinum (8% кэшбэк)'}</span>
              <span>{tierProgress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-brand"
                style={{ width: `${tierProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            onClick={() => {
              haptic.selection();
              setActiveSection('orders');
            }}
            className="bg-white dark:bg-card-dark rounded-2xl p-3 text-center shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]"
          >
            <ShoppingBag size={18} className="text-brand mx-auto" />
            <p className="font-display font-extrabold text-base text-gray-900 dark:text-white mt-1">
              {orders.length}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Заказы</p>
          </button>
          <button
            onClick={() => {
              haptic.selection();
              setActiveSection('favorites');
            }}
            className="bg-white dark:bg-card-dark rounded-2xl p-3 text-center shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]"
          >
            <Heart size={18} className="text-rose-500 mx-auto" />
            <p className="font-display font-extrabold text-base text-gray-900 dark:text-white mt-1">
              {favorites.length}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Избранное</p>
          </button>
          <div className="bg-white dark:bg-card-dark rounded-2xl p-3 text-center shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]">
            <Star size={18} className="text-amber-500 mx-auto" />
            <p className="font-display font-extrabold text-base text-gray-900 dark:text-white mt-1">
              {bonusPoints.toLocaleString('ru-RU')}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Бонусы</p>
          </div>
        </div>

        {/* Section tabs */}
        <div className="flex bg-gray-100 dark:bg-card-dark rounded-2xl p-1 border border-black/[0.04] dark:border-white/[0.06]">
          {(['orders', 'favorites', 'addresses'] as ProfileTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                haptic.selection();
                setActiveSection(tab);
              }}
              className={cn(
                'flex-1 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px]',
                activeSection === tab
                  ? 'bg-white dark:bg-surface-dark text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400',
              )}
            >
              {tab === 'orders' ? 'Заказы' : tab === 'favorites' ? 'Избранное' : 'Адреса'}
            </button>
          ))}
        </div>

        {/* Sections content */}
        <AnimatePresence mode="wait">
          {activeSection === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              {orders.length === 0 ? (
                <div className="text-center py-10">
                  <span className="text-4xl">📦</span>
                  <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">Пока нет заказов</p>
                </div>
              ) : (
                orders.map((order) => {
                  const status = statusLabels[order.status];
                  return (
                    <button
                      key={order.id}
                      onClick={() => setSelectedOrderId(order.id)}
                      className="w-full text-left bg-white dark:bg-card-dark rounded-2xl p-4 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-display font-bold text-sm text-gray-900 dark:text-white">
                          #{order.id}
                        </span>
                        <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full', status.color)}>
                          {order.status !== 'completed' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                          )}
                          {status.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mb-2.5">
                        {new Date(order.createdAt).toLocaleDateString('ru-RU', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                      <div className="flex items-center gap-2 mb-3">
                        {order.items.slice(0, 3).map((item) => {
                          const petObj = pets.find((p) => p.id === item.petId);
                          return (
                            <SmartImage
                              key={item.petId}
                              src={item.image}
                              alt={item.name}
                              category={petObj?.category}
                              className="w-12 h-12 rounded-xl shrink-0"
                            />
                          );
                        })}
                        <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 ml-1 flex-1">
                          {order.items
                            .map((i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`)
                            .join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-white/[0.06]">
                        <span className="font-display font-extrabold text-sm text-gray-900 dark:text-white">
                          {formatPrice(order.total)}
                        </span>
                        <span className="text-xs font-bold text-brand flex items-center gap-0.5">
                          Подробнее
                          <ChevronRight size={14} />
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </motion.div>
          )}

          {activeSection === 'favorites' && (
            <motion.div
              key="favorites"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              {favPets.length === 0 ? (
                <div className="text-center py-10">
                  <span className="text-4xl">💜</span>
                  <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">
                    Вы ещё не добавили питомцев в избранное
                  </p>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => {
                      favPets.forEach((p) => addToCart(p.id));
                      showToast('Избранное добавлено в корзину', 'success');
                      setActiveTab('checkout');
                    }}
                    className="w-full text-xs font-bold text-brand bg-brand/10 py-2.5 rounded-xl"
                  >
                    Добавить всё в корзину ({favPets.length})
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    {favPets.map((pet) => (
                      <PetCard key={pet.id} pet={pet} />
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {activeSection === 'addresses' && (
            <motion.div
              key="addresses"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              {savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  onClick={() => {
                    haptic.selection();
                    setDefaultAddress(addr.id);
                  }}
                  className={cn(
                    'flex items-start gap-3 bg-white dark:bg-card-dark rounded-2xl p-4 shadow-soft dark:shadow-none border transition-colors cursor-pointer',
                    addr.isDefault
                      ? 'border-brand/50'
                      : 'border-black/[0.05] dark:border-white/10',
                  )}
                >
                  <MapPin size={18} className="text-brand mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-gray-900 dark:text-white">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] bg-brand/10 text-brand font-bold px-2 py-0.5 rounded-full">
                          По умолчанию
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                      {addr.address}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      haptic.impact('light');
                      removeAddress(addr.id);
                    }}
                    aria-label="Удалить адрес"
                    className="text-gray-400 hover:text-red-500 min-h-[38px] min-w-[38px] flex items-center justify-center"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}

              {showAddForm ? (
                <div className="bg-white dark:bg-card-dark rounded-2xl p-4 space-y-3 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/10">
                  <input
                    type="text"
                    value={newAddressLabel}
                    onChange={(e) => setNewAddressLabel(e.target.value)}
                    placeholder="Название (Дом, Офис...)"
                    className="w-full bg-gray-50 dark:bg-surface-dark border border-gray-200/80 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none min-h-[44px]"
                  />
                  <input
                    type="text"
                    value={newAddressValue}
                    onChange={(e) => setNewAddressValue(e.target.value)}
                    placeholder="Адрес"
                    className="w-full bg-gray-50 dark:bg-surface-dark border border-gray-200/80 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none min-h-[44px]"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="flex-1 bg-gray-100 dark:bg-surface-dark text-gray-600 dark:text-gray-300 font-semibold py-2.5 rounded-xl text-sm min-h-[44px]"
                    >
                      Отмена
                    </button>
                    <button
                      onClick={handleAddAddress}
                      className="flex-1 bg-brand text-white font-bold py-2.5 rounded-xl text-sm min-h-[44px]"
                    >
                      Добавить
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="w-full flex items-center justify-center gap-2 bg-white dark:bg-card-dark rounded-2xl p-4 text-brand font-bold text-sm shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/10 min-h-[48px]"
                >
                  <Plus size={16} />
                  Добавить адрес
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Settings */}
        <div className="space-y-3">
          <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">
            Настройки и помощь
          </h2>

          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 shadow-soft dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] border border-black/[0.05] dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-sm font-semibold text-gray-900 dark:text-white block">
                  Дневной и ночной режим
                </span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  {themeMode === 'auto'
                    ? isTelegramEnv
                      ? 'Подстраивается под тему Telegram'
                      : 'Подстраивается под тему устройства'
                    : themeMode === 'light'
                      ? 'Светлое дневное оформление'
                      : 'Тёмное ночное оформление для глаз'}
                </span>
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 border',
                  isDark
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25'
                    : 'bg-amber-50 text-amber-700 border-amber-200/70',
                )}
              >
                {isDark ? <Moon size={12} /> : <Sun size={12} />}
                {isDark ? 'Ночь' : 'День'}
              </span>
            </div>

            <div className="flex bg-gray-100 dark:bg-surface-dark rounded-xl p-1 border border-black/[0.03] dark:border-white/[0.05]">
              {themeModes.map((mode) => {
                const Icon = mode.icon;
                const active = themeMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => handleSelectTheme(mode.id)}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs font-semibold transition-all min-h-[42px]',
                      active
                        ? 'bg-white dark:bg-card-dark text-gray-900 dark:text-white shadow-sm dark:ring-1 dark:ring-white/10'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200',
                    )}
                  >
                    <Icon
                      size={14}
                      className={cn(
                        'shrink-0',
                        active && mode.id === 'light' && 'text-amber-500',
                        active && mode.id === 'dark' && 'text-indigo-400',
                        active && mode.id === 'auto' && 'text-brand',
                      )}
                    />
                    <span className="truncate">{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => setMatchmakerOpen(true)}
            className="w-full flex items-center gap-3 bg-white dark:bg-card-dark rounded-2xl p-4 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08] min-h-[52px]"
          >
            <Sparkles size={19} className="text-brand" />
            <span className="text-sm font-semibold text-gray-900 dark:text-white flex-1 text-left">
              Умный подбор питомца
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>

          <button
            onClick={() => openTelegramLink('https://t.me/pawmarket_support')}
            className="w-full flex items-center gap-3 bg-white dark:bg-card-dark rounded-2xl p-4 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08] min-h-[52px]"
          >
            <MessageCircle size={19} className="text-tg-blue" />
            <span className="text-sm font-semibold text-gray-900 dark:text-white flex-1 text-left">
              Поддержка в Telegram
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>
      </div>

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrderId(null)} />
    </div>
  );
}

import { useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Minus, Plus, Truck, Store, Zap, Tag, X, Sparkles, Check } from 'lucide-react';
import SmartImage from '../components/common/SmartImage';
import ThemeToggle from '../components/common/ThemeToggle';
import CardForm from '../components/checkout/CardForm';
import PaymentFlowModal from '../components/checkout/PaymentFlowModal';
import { useAppStore } from '../store/useAppStore';
import { useTelegram } from '../hooks/useTelegram';
import { pets } from '../data/pets';
import { findPromo, promoCodes } from '../data/promos';
import { deliveryOptions } from '../data/delivery';
import { formatPrice, formatStars, formatTon, formatPhone, isValidPhone } from '../utils/format';
import { cn } from '../utils/cn';
import type { DeliveryMethodId, PaymentMethodId, Order } from '../types';

function generateOrderId(): string {
  return `PM-${Math.floor(10000 + Math.random() * 89999)}`;
}

const FREE_DELIVERY_THRESHOLD = 50000;

export default function CheckoutPage() {
  const cart = useAppStore((s) => s.cart);
  const addToCart = useAppStore((s) => s.addToCart);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const updateQuantity = useAppStore((s) => s.updateQuantity);
  const clearCart = useAppStore((s) => s.clearCart);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const addOrder = useAppStore((s) => s.addOrder);
  const savedAddresses = useAppStore((s) => s.savedAddresses);
  const bonusPoints = useAppStore((s) => s.bonusPoints);
  const showToast = useAppStore((s) => s.showToast);
  const { user, haptic } = useTelegram();

  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number } | null>(null);
  const [useBonusPoints, setUseBonusPoints] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethodId>('special_courier');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('tg_stars');
  const [customerName, setCustomerName] = useState(
    `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`,
  );
  const [phone, setPhone] = useState('+7');
  const [address, setAddress] = useState(savedAddresses.find((a) => a.isDefault)?.address ?? '');
  const [comment, setComment] = useState('');
  const [cardValid, setCardValid] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [showPayment, setShowPayment] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);

  const formRef = useRef<HTMLDivElement>(null);

  const cartItems = useMemo(
    () =>
      cart
        .map((ci) => {
          const pet = pets.find((p) => p.id === ci.petId);
          return pet ? { ...ci, pet } : null;
        })
        .filter(Boolean) as Array<{ petId: string; quantity: number; pet: (typeof pets)[number] }>,
    [cart],
  );

  const upsellAccessories = useMemo(
    () =>
      pets
        .filter((p) => p.category === 'accessories' && !cart.some((c) => c.petId === p.id))
        .slice(0, 3),
    [cart],
  );

  const subtotal = cartItems.reduce((sum, item) => sum + item.pet.price * item.quantity, 0);
  const discountAmount = appliedPromo ? Math.round(subtotal * (appliedPromo.discount / 100)) : 0;
  const maxRedeemableBonus = Math.min(bonusPoints, Math.floor((subtotal - discountAmount) * 0.2));
  const usedBonus = useBonusPoints ? maxRedeemableBonus : 0;
  const deliveryOption = deliveryOptions.find((d) => d.id === deliveryMethod)!;
  const isFreeDelivery = deliveryOption.freeThreshold ? subtotal >= deliveryOption.freeThreshold : false;
  const deliveryCost = isFreeDelivery ? 0 : deliveryOption.price;
  const total = Math.max(0, subtotal - discountAmount - usedBonus + deliveryCost);
  const earnedBonus = Math.round(total * 0.05);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const deliveryProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const handleApplyPromo = (codeOverride?: string) => {
    const raw = codeOverride ?? promoInput;
    const promo = findPromo(raw);
    if (promo) {
      setAppliedPromo({ code: promo.code, discount: promo.discount });
      setPromoInput(promo.code);
      setPromoError('');
      showToast(`Промокод ${promo.code} применён! Скидка ${promo.discount}%`, 'success');
      haptic.notification('success');
    } else {
      setPromoError('Промокод не найден. Попробуйте PAW15');
      showToast('Промокод не найден. Попробуйте PAW15', 'error');
      haptic.notification('error');
    }
  };

  const handleCardValidChange = useCallback(
    (valid: boolean, _data: { number: string; expiry: string; cvv: string }) => {
      setCardValid(valid);
      if (valid) {
        setErrors((prev) => ({ ...prev, card: false }));
      }
    },
    [],
  );

  const validate = (): boolean => {
    const newErrors: Record<string, boolean> = {};
    if (!customerName.trim()) newErrors['name'] = true;
    if (!isValidPhone(phone)) newErrors['phone'] = true;
    if (deliveryMethod !== 'pickup' && !address.trim()) newErrors['address'] = true;
    if (paymentMethod === 'card' && !cardValid) newErrors['card'] = true;
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      haptic.notification('error');
      showToast('Заполните обязательные поля', 'error');
      const firstKey = Object.keys(newErrors)[0]!;
      const el = formRef.current?.querySelector(`[data-field="${firstKey}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  };

  const handlePay = () => {
    if (!validate()) return;
    haptic.impact('heavy');

    const orderId = generateOrderId();
    const order: Order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      items: cartItems.map((ci) => ({
        petId: ci.pet.id,
        name: ci.pet.name,
        breed: ci.pet.breed,
        image: ci.pet.image,
        price: ci.pet.price,
        quantity: ci.quantity,
      })),
      subtotal,
      discount: discountAmount,
      usedBonus,
      deliveryCost,
      total,
      promoCode: appliedPromo?.code,
      deliveryMethod,
      paymentMethod,
      status: 'processing',
      customerName: customerName.trim(),
      phone,
      address: deliveryMethod === 'pickup' ? 'Самовывоз из питомника' : address.trim(),
      comment: comment.trim() || undefined,
      earnedBonus,
    };

    setPendingOrder(order);
    setShowPayment(true);
  };

  const handlePaymentSuccess = useCallback(() => {
    if (pendingOrder) {
      addOrder(pendingOrder);
    }
    clearCart();
  }, [pendingOrder, addOrder, clearCart]);

  const handlePaymentComplete = () => {
    setShowPayment(false);
    setPendingOrder(null);
    setAppliedPromo(null);
    setUseBonusPoints(false);
    setPromoInput('');
    setPromoError('');
  };

  if (cartItems.length === 0 && !showPayment) {
    return (
      <div className="relative flex flex-col items-center justify-center min-h-[75vh] px-6 text-center pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="w-20 h-20 rounded-3xl bg-brand/10 flex items-center justify-center text-4xl mb-4">
          🛒
        </div>
        <h2 className="font-display text-xl font-extrabold text-gray-900 dark:text-white">
          В корзине пока пусто
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 max-w-[260px]">
          Добавьте питомца или аксессуары из каталога — оформим бережную доставку за 2 минуты
        </p>
        <button
          onClick={() => setActiveTab('catalog')}
          className="mt-6 bg-gradient-to-r from-brand to-brand-light text-white font-bold px-8 py-3.5 rounded-2xl min-h-[48px] text-sm shadow-glow active:scale-[0.98] transition-transform"
        >
          Выбрать питомца
        </button>
      </div>
    );
  }

  const deliveryIcons: Record<DeliveryMethodId, typeof Truck> = {
    special_courier: Truck,
    pickup: Store,
    express_2h: Zap,
  };

  const payButtonLabel =
    paymentMethod === 'tg_stars'
      ? `Оплатить ${formatStars(total)}`
      : paymentMethod === 'ton'
        ? `Оплатить ${formatTon(total)}`
        : paymentMethod === 'cash'
          ? 'Оформить заказ'
          : `Оплатить ${formatPrice(total)}`;

  return (
    <div className="pb-[calc(10.5rem+env(safe-area-inset-bottom))]" ref={formRef}>
      <div className="px-4 pt-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-xl font-extrabold text-gray-900 dark:text-white">
            Корзина ({totalItems})
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                clearCart();
                showToast('Корзина очищена', 'info');
              }}
              className="text-xs font-semibold text-gray-400 hover:text-red-500 px-2 py-1"
            >
              Очистить
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Free delivery progress */}
        <div className="bg-white dark:bg-card-dark rounded-2xl p-3.5 border border-black/[0.05] dark:border-white/[0.08] shadow-soft dark:shadow-none">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
              <Truck size={14} className="text-brand shrink-0" />
              {remainingForFree === 0
                ? 'Бесплатная спецдоставка активирована!'
                : `До бесплатной доставки: ${formatPrice(remainingForFree)}`}
            </span>
            <span className="font-bold text-brand">{deliveryProgress}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-gray-100 dark:bg-surface-dark overflow-hidden">
            <motion.div
              animate={{ width: `${deliveryProgress}%` }}
              className="h-full rounded-full bg-gradient-to-r from-brand to-emerald-500"
            />
          </div>
        </div>

        {/* Cart items */}
        <div className="space-y-2.5">
          <AnimatePresence>
            {cartItems.map((item) => (
              <motion.div
                key={item.petId}
                layout
                exit={{ opacity: 0, x: -80 }}
                className="flex gap-3 bg-white dark:bg-card-dark rounded-2xl p-3 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]"
              >
                <SmartImage
                  src={item.pet.image}
                  alt={item.pet.name}
                  category={item.pet.category}
                  className="w-20 h-20 rounded-xl shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white truncate">
                        {item.pet.name}
                      </h3>
                      <button
                        onClick={() => {
                          haptic.impact('medium');
                          removeFromCart(item.petId);
                        }}
                        aria-label="Удалить из корзины"
                        className="text-gray-400 hover:text-red-500 p-0.5"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {item.pet.breed}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <p className="font-display font-extrabold text-sm text-gray-900 dark:text-white">
                      {formatPrice(item.pet.price * item.quantity)}
                    </p>
                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-surface-dark rounded-xl">
                      <button
                        onClick={() => {
                          haptic.impact('light');
                          updateQuantity(item.petId, item.quantity - 1);
                        }}
                        aria-label="Уменьшить количество"
                        className="w-8 h-8 flex items-center justify-center text-gray-500"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="text-xs font-bold text-gray-900 dark:text-white min-w-[18px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => {
                          haptic.impact('light');
                          updateQuantity(item.petId, item.quantity + 1);
                        }}
                        aria-label="Увеличить количество"
                        className="w-8 h-8 flex items-center justify-center text-brand"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Upsell */}
        {upsellAccessories.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-display font-bold text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Добавить к переезду
            </h2>
            <div className="flex gap-2.5 overflow-x-auto scrollbar-none -mx-4 px-4 pb-1">
              {upsellAccessories.map((acc) => (
                <div
                  key={acc.id}
                  className="shrink-0 w-52 bg-white dark:bg-card-dark rounded-2xl p-2.5 border border-black/[0.05] dark:border-white/[0.08] flex items-center gap-2.5"
                >
                  <SmartImage
                    src={acc.image}
                    alt={acc.name}
                    category={acc.category}
                    className="w-11 h-11 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-xs text-gray-900 dark:text-white truncate">
                      {acc.name}
                    </p>
                    <p className="text-xs font-semibold text-brand">{formatPrice(acc.price)}</p>
                  </div>
                  <button
                    onClick={() => {
                      haptic.impact('light');
                      addToCart(acc.id);
                      showToast(`${acc.name} добавлен`, 'success');
                    }}
                    aria-label={`Добавить ${acc.name}`}
                    className="w-8 h-8 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Promo */}
        <div className="bg-white dark:bg-card-dark rounded-2xl p-4 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]">
          <div className="flex items-center gap-2 mb-2">
            <Tag size={15} className="text-brand" />
            <span className="font-display font-bold text-sm text-gray-900 dark:text-white">
              Промокод
            </span>
          </div>
          {appliedPromo ? (
            <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-900/30 rounded-xl px-3.5 py-2">
              <div className="flex items-center gap-2">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                  {appliedPromo.code}
                </span>
                <span className="text-emerald-600 dark:text-emerald-300 text-xs font-semibold">
                  −{appliedPromo.discount}%
                </span>
              </div>
              <button
                onClick={() => setAppliedPromo(null)}
                aria-label="Отменить промокод"
                className="text-gray-400 min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    if (promoError) setPromoError('');
                  }}
                  placeholder="Код (например PAW15)"
                  className={cn(
                    'flex-1 min-w-0 bg-gray-50 dark:bg-surface-dark border rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none min-h-[44px]',
                    promoError ? 'border-red-400' : 'border-gray-200/80 dark:border-white/10',
                  )}
                />
                <button
                  onClick={() => handleApplyPromo()}
                  disabled={!promoInput.trim()}
                  className="bg-brand text-white font-bold px-4 rounded-xl text-xs min-h-[44px] shrink-0 disabled:opacity-50"
                >
                  Ок
                </button>
              </div>
              {promoError && <p className="text-xs text-red-500 mt-1.5">{promoError}</p>}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {promoCodes.map((p) => (
                  <button
                    key={p.code}
                    onClick={() => handleApplyPromo(p.code)}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-brand/10 text-brand"
                  >
                    {p.code} (−{p.discount}%)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bonus Points Toggle */}
        {bonusPoints > 0 && maxRedeemableBonus > 0 && (
          <button
            onClick={() => {
              haptic.selection();
              setUseBonusPoints(!useBonusPoints);
            }}
            className={cn(
              'w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl text-left border transition-all',
              useBonusPoints
                ? 'bg-amber-50 dark:bg-amber-900/25 border-amber-400/60'
                : 'bg-white dark:bg-card-dark border-black/[0.05] dark:border-white/[0.08] shadow-soft dark:shadow-none',
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Sparkles size={16} />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm text-gray-900 dark:text-white">
                  Списать {maxRedeemableBonus.toLocaleString('ru-RU')} Б
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Доступно {bonusPoints.toLocaleString('ru-RU')} Б (до 20% заказа)
                </p>
              </div>
            </div>
            <div
              className={cn(
                'w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                useBonusPoints
                  ? 'bg-amber-500 border-amber-500 text-white'
                  : 'border-gray-300 dark:border-gray-600',
              )}
            >
              {useBonusPoints && <Check size={14} />}
            </div>
          </button>
        )}

        {/* Delivery */}
        <div className="space-y-2">
          <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">
            Способ получения
          </h2>
          {deliveryOptions.map((option) => {
            const Icon = deliveryIcons[option.id];
            const isSelected = deliveryMethod === option.id;
            const isFree = option.freeThreshold
              ? subtotal >= option.freeThreshold
              : option.price === 0;
            return (
              <button
                key={option.id}
                onClick={() => {
                  haptic.selection();
                  setDeliveryMethod(option.id);
                  if (option.id === 'pickup') {
                    setErrors((prev) => ({ ...prev, address: false }));
                  }
                }}
                className={cn(
                  'w-full flex items-start gap-3 p-3.5 rounded-2xl text-left transition-all',
                  isSelected
                    ? 'bg-brand/5 dark:bg-brand/10 border-2 border-brand'
                    : 'bg-white dark:bg-card-dark border-2 border-black/[0.05] shadow-soft dark:shadow-none dark:border-white/10',
                )}
              >
                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                    isSelected
                      ? 'bg-brand/15 text-brand'
                      : 'bg-gray-100 dark:bg-surface-dark text-gray-400',
                  )}
                >
                  <Icon size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-sm text-gray-900 dark:text-white">
                      {option.label}
                    </span>
                    {isFree && option.price > 0 && (
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full">
                        Бесплатно!
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {option.description}
                  </p>
                </div>
                <span className="font-bold text-xs text-gray-900 dark:text-white shrink-0">
                  {isFree ? 'Бесплатно' : formatPrice(option.price)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Contact info */}
        <div className="space-y-3 bg-white dark:bg-card-dark rounded-2xl p-4 border border-black/[0.05] dark:border-white/[0.08] shadow-soft dark:shadow-none">
          <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">
            Контактные данные
          </h2>

          <div data-field="name">
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Имя</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setErrors((prev) => ({ ...prev, name: false }));
              }}
              placeholder="Ваше имя"
              className={cn(
                'w-full bg-gray-50 dark:bg-surface-dark border rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none min-h-[44px]',
                errors['name']
                  ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/50'
                  : 'border-gray-200/80 dark:border-white/10 focus:ring-2 focus:ring-brand/20',
              )}
            />
            {errors['name'] && <p className="text-xs text-red-500 mt-1">Укажите имя получателя</p>}
          </div>

          <div data-field="phone">
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Телефон</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(formatPhone(e.target.value));
                setErrors((prev) => ({ ...prev, phone: false }));
              }}
              placeholder="+7 (999) 000-00-00"
              className={cn(
                'w-full bg-gray-50 dark:bg-surface-dark border rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none min-h-[44px]',
                errors['phone']
                  ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/50'
                  : 'border-gray-200/80 dark:border-white/10 focus:ring-2 focus:ring-brand/20',
              )}
            />
            {errors['phone'] && (
              <p className="text-xs text-red-500 mt-1">Введите корректный номер</p>
            )}
          </div>

          {deliveryMethod !== 'pickup' && (
            <div data-field="address">
              <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
                Адрес доставки
              </label>
              {savedAddresses.length > 0 && (
                <div className="flex gap-2 mb-2 overflow-x-auto scrollbar-none">
                  {savedAddresses.map((sa) => (
                    <button
                      key={sa.id}
                      onClick={() => {
                        haptic.selection();
                        setAddress(sa.address);
                        setErrors((prev) => ({ ...prev, address: false }));
                      }}
                      className={cn(
                        'shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors min-h-[34px] flex items-center',
                        address === sa.address
                          ? 'bg-brand text-white'
                          : 'bg-gray-100 dark:bg-surface-dark text-gray-600 dark:text-gray-300',
                      )}
                    >
                      {sa.label}
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setErrors((prev) => ({ ...prev, address: false }));
                }}
                placeholder="ул. Ленина, д. 1, кв. 42"
                className={cn(
                  'w-full bg-gray-50 dark:bg-surface-dark border rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none min-h-[44px]',
                  errors['address']
                    ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/50'
                    : 'border-gray-200/80 dark:border-white/10 focus:ring-2 focus:ring-brand/20',
                )}
              />
              {errors['address'] && (
                <p className="text-xs text-red-500 mt-1">Укажите адрес доставки</p>
              )}
            </div>
          )}

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
              Комментарий (необязательно)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Код домофона, пожелания..."
              rows={2}
              className="w-full bg-gray-50 dark:bg-surface-dark border border-gray-200/80 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 outline-none resize-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </div>

        {/* Payment methods */}
        <div className="space-y-2">
          <h2 className="font-display font-bold text-base text-gray-900 dark:text-white">
            Способ оплаты
          </h2>

          {[
            { id: 'tg_stars' as const, label: 'Telegram Stars', extra: formatStars(total), emoji: '⭐' },
            { id: 'card' as const, label: 'Банковская карта', extra: 'Visa / MC / Uzcard / Мир', emoji: '💳' },
            { id: 'ton' as const, label: 'TON / Crypto Wallet', extra: formatTon(total), emoji: '💎' },
            {
              id: 'cash' as const,
              label: 'При получении',
              extra: 'Наличными или картой курьеру',
              emoji: '💵',
            },
          ].map((pm) => {
            const isSelected = paymentMethod === pm.id;
            return (
              <div key={pm.id}>
                <button
                  onClick={() => {
                    haptic.selection();
                    setPaymentMethod(pm.id);
                    if (pm.id !== 'card') {
                      setErrors((prev) => ({ ...prev, card: false }));
                    }
                  }}
                  className={cn(
                    'w-full flex items-center gap-3 p-3.5 rounded-2xl text-left transition-all',
                    isSelected
                      ? 'bg-brand/5 dark:bg-brand/10 border-2 border-brand'
                      : 'bg-white dark:bg-card-dark border-2 border-transparent shadow-soft dark:shadow-none dark:border-white/10',
                  )}
                >
                  <span className="text-xl shrink-0">{pm.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-sm text-gray-900 dark:text-white">
                      {pm.label}
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{pm.extra}</p>
                  </div>
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                      isSelected ? 'border-brand bg-brand' : 'border-gray-300 dark:border-gray-600',
                    )}
                  >
                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                </button>

                <AnimatePresence>
                  {pm.id === 'card' && isSelected && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                      data-field="card"
                    >
                      <CardForm
                        hasError={Boolean(errors['card'])}
                        onValidChange={handleCardValidChange}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {pm.id === 'ton' && isSelected && (
                  <div className="mt-2 ml-2 px-3 py-2 rounded-xl bg-tg-blue/10 text-tg-blue text-xs font-semibold inline-flex items-center gap-1.5">
                    <span>💎</span>
                    <span>TON Connect • К оплате {formatTon(total)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Receipt */}
        <div className="bg-white dark:bg-card-dark rounded-2xl p-4 space-y-2.5 shadow-soft dark:shadow-none border border-black/[0.05] dark:border-white/[0.08]">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Товары ({totalItems} шт.)</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {formatPrice(subtotal)}
            </span>
          </div>
          {appliedPromo && (
            <div className="flex justify-between text-sm">
              <span className="text-emerald-600 dark:text-emerald-400">
                Скидка {appliedPromo.code}
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                −{formatPrice(discountAmount)}
              </span>
            </div>
          )}
          {usedBonus > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-amber-600 dark:text-amber-400">Списано бонусов</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                −{formatPrice(usedBonus)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Доставка</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {deliveryCost === 0 ? 'Бесплатно' : formatPrice(deliveryCost)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">Кэшбэк</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              +{earnedBonus} Б
            </span>
          </div>
          <div className="border-t border-gray-100 dark:border-white/10 pt-2.5 mt-2">
            <div className="flex justify-between items-baseline">
              <span className="font-display font-extrabold text-gray-900 dark:text-white">
                Итого к оплате
              </span>
              <div className="text-right">
                <span className="font-display text-xl font-extrabold text-gray-900 dark:text-white">
                  {formatPrice(total)}
                </span>
                {paymentMethod === 'tg_stars' && (
                  <p className="text-xs text-gray-400 mt-0.5">{formatStars(total)}</p>
                )}
                {paymentMethod === 'ton' && (
                  <p className="text-xs text-gray-400 mt-0.5">{formatTon(total)}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Telegram MainButton cleanly above BottomNav */}
      <div className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] inset-x-0 z-30 px-4 pb-2 pointer-events-none">
        <div className="max-w-[430px] mx-auto pointer-events-auto">
          <button
            onClick={handlePay}
            className="w-full bg-gradient-to-r from-brand to-brand-light text-white font-bold text-sm py-3.5 rounded-2xl shadow-glow transition-transform active:scale-[0.98] min-h-[50px]"
          >
            {payButtonLabel}
          </button>
        </div>
      </div>

      <PaymentFlowModal
        isOpen={showPayment}
        total={pendingOrder?.total ?? total}
        earnedBonus={pendingOrder?.earnedBonus ?? earnedBonus}
        orderId={pendingOrder?.id ?? ''}
        paymentMethod={pendingOrder?.paymentMethod ?? paymentMethod}
        onPaymentSuccess={handlePaymentSuccess}
        onComplete={handlePaymentComplete}
      />
    </div>
  );
}

import { useState } from 'react';
import {
  Building,
  Camera,
  CheckCircle2,
  Home,
  Lock,
  MapPin,
  Save,
  Send,
  ShieldCheck,
  Trees,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import Avatar from '../common/Avatar';
import { formatPhone } from '../../utils/format';
import { cn } from '../../utils/cn';

export default function EditProfileSheet() {
  const open = useAppStore((s) => s.isEditProfileOpen);
  const setOpen = useAppStore((s) => s.setEditProfileOpen);
  useBackButton(open, () => setOpen(false));

  if (!open) return null;
  return <EditProfileInner onClose={() => setOpen(false)} />;
}

function EditProfileInner({ onClose }: { onClose: () => void }) {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const tgIdentity = useAppStore((s) => s.tgIdentity);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const tgName = tgIdentity?.name || '';
  const tgUsername = tgIdentity?.username || '';
  const tgAvatarUrl = tgIdentity?.avatarUrl || '';

  const [form, setForm] = useState(profile);
  const setOpen = (v: boolean) => {
    if (!v) onClose();
  };

  const handleSave = () => {
    haptic.notification('success');
    updateProfile(form);
    showToast('Профиль и личная витрина сохранены', 'success');
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      {/* Header */}
      <header className="h-14 px-4 glass-bar flex items-center justify-between shrink-0 pt-safe">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[15px] font-medium text-lapki-muted hover:text-lapki-ink"
        >
          Отмена
        </button>
        <h1 className="text-[16px] font-bold text-lapki-ink">Редактирование профиля</h1>
        <button
          type="button"
          onClick={handleSave}
          className="text-[15px] font-bold text-lapki-accent"
        >
          Готово
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-5 pb-32 flex flex-col gap-6 no-scrollbar">
        {/* Avatar Section */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="relative w-24 h-24">
            <Avatar
              src={tgAvatarUrl || form.avatarUrl}
              name={tgName || form.name}
              className="w-24 h-24 ring-2 ring-lapki-accent/25"
              textClassName="text-[32px]"
            />
            <button
              type="button"
              onClick={() => {
                haptic.selection();
                showToast('Фото синхронизируется с вашим Telegram', 'info');
              }}
              aria-label="Изменить фото"
              className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-lapki-card border border-black/[0.08] dark:border-white/[0.18] shadow-md flex items-center justify-center text-lapki-accent active:scale-90 transition-transform"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
          <span className="text-[14px] font-semibold text-lapki-accent mt-1">
            {tgUsername || form.username}
          </span>
          <p className="text-[12px] text-lapki-muted max-w-[260px] leading-snug">
            Контактные данные подставляются при оформлении заказа
          </p>
        </div>

        {/* Personal Details Section */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-lapki-muted">
              Личные данные и адрес
            </span>
            <span className="text-[11.5px] font-bold text-lapki-emerald flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              РКФ & Госуслуги
            </span>
          </div>

          <div className="rounded-[24px] bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.08]">
            <label className="block px-4 py-3">
              <span className="text-[11px] font-medium text-lapki-muted">Имя и фамилия</span>
              <input
                type="text"
                value={form.name}
                placeholder={tgName || 'Ваше имя'}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-transparent text-[15.5px] font-semibold text-lapki-ink outline-none mt-0.5"
              />
            </label>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-lapki-muted">
                  Имя пользователя Telegram
                </span>
                <div className="text-[15.5px] font-semibold text-lapki-ink/80 price-numeral mt-0.5">
                  {tgUsername || form.username}
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-lapki-azureSoft text-lapki-azure flex items-center justify-center shrink-0">
                <Send className="w-4 h-4" />
              </div>
            </div>

            <label className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-medium text-lapki-muted">Номер телефона</span>
                <input
                  type="tel"
                  value={form.phone}
                  placeholder="+7 (999) 123-45-67"
                  onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })}
                  className="w-full bg-transparent text-[15.5px] font-semibold text-lapki-ink price-numeral outline-none mt-0.5"
                />
              </div>
              <CheckCircle2 className="w-5 h-5 text-lapki-emerald shrink-0" />
            </label>

            <label className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-medium text-lapki-muted">Электронная почта</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-transparent text-[15px] font-semibold text-lapki-ink outline-none mt-0.5"
                />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-lapki-emerald text-white text-[11px] font-bold shrink-0">
                Подтверждена
              </span>
            </label>

            <label className="px-4 py-3 flex items-center gap-3">
              <MapPin className="w-5 h-5 text-lapki-accent shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-medium text-lapki-muted">Адрес доставки</span>
                <input
                  type="text"
                  value={form.address}
                  placeholder="Улица, дом, квартира"
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full bg-transparent text-[15px] font-semibold text-lapki-ink outline-none mt-0.5"
                />
              </div>
            </label>

            <label className="px-4 py-3 flex items-center gap-3">
              <MapPin className="w-5 h-5 text-lapki-muted shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-medium text-lapki-muted">Город и район</span>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full bg-transparent text-[15px] font-semibold text-lapki-ink outline-none mt-0.5"
                />
              </div>
            </label>
          </div>
        </section>

        {/* Pet Matchmaker Preferences Section */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-lapki-muted">
              Предпочтения в питомцах
            </span>
            <span className="text-[11.5px] text-lapki-muted">Для ИИ-подбора</span>
          </div>

          <div className="rounded-[24px] bg-lapki-card p-4 shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] flex flex-col gap-4">
            {/* Looking For */}
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-bold text-lapki-ink">Кого вы ищете?</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'dogs', label: 'Собаку' },
                    { id: 'cats', label: 'Кошку' },
                    { id: 'other', label: 'Другого' },
                  ] as const
                ).map((item) => {
                  const active = form.lookingFor === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        haptic.selection();
                        setForm({ ...form, lookingFor: item.id });
                      }}
                      className={cn(
                        'py-2.5 rounded-full text-[13px] font-semibold transition-all',
                        active
                          ? 'bg-lapki-accent text-white shadow-cta-orange'
                          : 'bg-lapki-elevated text-lapki-ink border border-black/[0.04] dark:border-white/[0.08]',
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Experience */}
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-bold text-lapki-ink">Опыт содержания</span>
              <div className="p-1 rounded-full bg-lapki-elevated flex items-center gap-1">
                {(
                  [
                    { id: 'beginner', label: 'Впервые' },
                    { id: 'medium', label: 'Был опыт' },
                    { id: 'experienced', label: 'Опытный' },
                  ] as const
                ).map((exp) => {
                  const active = form.experience === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        haptic.selection();
                        setForm({ ...form, experience: exp.id });
                      }}
                      className={cn(
                        'flex-1 py-2 rounded-full text-[12.5px] font-semibold transition-all',
                        active
                          ? 'bg-lapki-card text-lapki-ink shadow-sm'
                          : 'text-lapki-muted',
                      )}
                    >
                      {exp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Housing */}
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-bold text-lapki-ink">Условия проживания</span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'apartment', label: 'Квартира', icon: Building },
                    { id: 'house', label: 'Частный дом', icon: Home },
                    { id: 'yard', label: 'Свой двор', icon: Trees },
                  ] as const
                ).map((h) => {
                  const Icon = h.icon;
                  const active = form.housing === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        haptic.selection();
                        setForm({ ...form, housing: h.id });
                      }}
                      className={cn(
                        'px-3.5 py-2 rounded-full text-[13px] font-semibold flex items-center gap-1.5 transition-all',
                        active
                          ? 'bg-lapki-accentSoft text-lapki-accent ring-1.5 ring-lapki-accent'
                          : 'bg-lapki-elevated text-lapki-ink border border-black/[0.04] dark:border-white/[0.08]',
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{h.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kids & Other Pets Toggles */}
            <div className="flex flex-col gap-3 pt-2 border-t border-black/[0.05] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  haptic.selection();
                  setForm({ ...form, hasKids: !form.hasKids });
                }}
                className="flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-[14px] font-semibold text-lapki-ink">В семье есть дети</div>
                  <div className="text-[12px] text-lapki-muted">
                    Подберём терпеливых и ласковых питомцев
                  </div>
                </div>
                <div
                  className={cn(
                    'w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                    form.hasKids ? 'bg-lapki-accent justify-end' : 'bg-lapki-elevated justify-start',
                  )}
                >
                  <div className="w-6 h-6 rounded-full bg-white shadow" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  haptic.selection();
                  setForm({ ...form, hasOtherPets: !form.hasOtherPets });
                }}
                className="flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-[14px] font-semibold text-lapki-ink">
                    Уже есть другие питомцы
                  </div>
                  <div className="text-[12px] text-lapki-muted">
                    Учтём совместимость по характеру и полу
                  </div>
                </div>
                <div
                  className={cn(
                    'w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                    form.hasOtherPets
                      ? 'bg-lapki-accent justify-end'
                      : 'bg-lapki-elevated justify-start',
                  )}
                >
                  <div className="w-6 h-6 rounded-full bg-white shadow" />
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Verification & Security */}
        <section className="flex flex-col gap-2">
          <span className="px-1 text-[11.5px] font-bold uppercase tracking-wider text-lapki-muted">
            Верификация и безопасность
          </span>
          <div className="rounded-[24px] bg-lapki-card shadow-glass-card border border-black/[0.04] dark:border-white/[0.08] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.08]">
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-lapki-emeraldSoft text-lapki-emerald flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14.5px] font-bold text-lapki-ink">Госуслуги ID</span>
                  <span className="px-2 py-0.5 rounded-full bg-lapki-emerald text-white text-[10.5px] font-bold">
                    Подтверждено
                  </span>
                </div>
                <p className="text-[12px] text-lapki-muted mt-0.5 leading-snug">
                  Личность проверена {profile.gosuslugiDate}. Полный доступ к бронированию и реестрам РКФ.
                </p>
              </div>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-lapki-muted shrink-0" />
                <div>
                  <div className="text-[14px] font-semibold text-lapki-ink">
                    Telegram Cloud Password
                  </div>
                  <div className="text-[12px] font-semibold text-lapki-emerald">
                    Защита активна
                  </div>
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-lapki-emerald shrink-0" />
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Sticky Action Capsule */}
      <div className="fixed bottom-0 inset-x-0 z-30 pb-safe px-4 pb-3 pt-2 pointer-events-none max-w-[440px] mx-auto">
        <div className="pointer-events-auto p-1.5 rounded-full glass-capsule flex items-center gap-2 shadow-glass-dock">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-6 h-12 rounded-full bg-lapki-elevated text-lapki-ink font-semibold text-[14.5px] active:scale-95 transition-transform"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 h-12 rounded-full bg-gradient-to-r from-lapki-accent to-lapki-accentDeep text-white font-bold text-[15px] shadow-cta-orange flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <Save className="w-4 h-4" />
            <span>Сохранить</span>
          </button>
        </div>
      </div>
    </div>
  );
}

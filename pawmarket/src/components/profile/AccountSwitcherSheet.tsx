import { useState } from 'react';
import { Check, Plus, ShieldAlert, Store, Trash2, Users, X } from 'lucide-react';
import { CITIES } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import {
  DEMO_ACCOUNTS,
  isLocalhostEnv,
  loadAccountData,
  SUPER_ADMIN_TG_ID,
} from '../../services/accountStorage';
import Avatar from '../common/Avatar';
import { pluralizeItems } from '../../utils/format';
import { cn } from '../../utils/cn';

export default function AccountSwitcherSheet() {
  const open = useAppStore((s) => s.isAccountSwitcherOpen);
  const setOpen = useAppStore((s) => s.setAccountSwitcherOpen);
  const deviceAccounts = useAppStore((s) => s.deviceAccounts);
  const activeAccountId = useAppStore((s) => s.activeAccountId);
  const rtRoles = useAppStore((s) => s.rtRoles);
  const switchAccount = useAppStore((s) => s.switchAccount);
  const createLocalAccount = useAppStore((s) => s.createLocalAccount);
  const deleteLocalAccount = useAppStore((s) => s.deleteLocalAccount);
  const activateDevOwnerAccount = useAppStore((s) => s.activateDevOwnerAccount);
  const { haptic, isTelegramEnv } = useTelegram();

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Москва');
  const [lookingFor, setLookingFor] = useState<'dogs' | 'cats' | 'other'>('dogs');

  useBackButton(open, () => setOpen(false));

  if (!open) return null;

  const showDevOwnerBtn = isLocalhostEnv() && !isTelegramEnv;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    haptic.notification('success');
    createLocalAccount({ name, city, lookingFor });
    setName('');
    setCreating(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs"
      onClick={() => setOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[85vh] rounded-t-[32px] bg-lapki-card border-t border-white/20 p-5 pb-8 shadow-2xl flex flex-col gap-4"
      >
        <div className="w-11 h-1.5 rounded-full bg-lapki-subtle/30 mx-auto shrink-0" />

        <div className="flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-[19px] font-bold text-lapki-ink flex items-center gap-2">
              <Users className="w-5 h-5 text-lapki-accent" />
              <span>Аккаунты на устройстве</span>
            </h2>
            <p className="text-[12.5px] text-lapki-muted mt-0.5">
              У каждого аккаунта свой магазин, витрина и отдельная корзина
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-9 h-9 rounded-full bg-lapki-elevated flex items-center justify-center text-lapki-muted shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto no-scrollbar flex flex-col gap-2.5">
          {deviceAccounts
            .filter((acc) => acc.tgId !== SUPER_ADMIN_TG_ID || isLocalhostEnv() || isTelegramEnv)
            .map((acc) => {
              const isActive = acc.accountId === activeAccountId;
              const snapshot = loadAccountData(acc);
              const cartCount = snapshot.cartItems.reduce((sum, c) => sum + c.quantity, 0);
              const isDemo = DEMO_ACCOUNTS.some((d) => d.accountId === acc.accountId);
              const canDelete = !isDemo && !acc.isTelegramManaged && acc.tgId !== SUPER_ADMIN_TG_ID;
              const isAccAdmin = acc.tgId === SUPER_ADMIN_TG_ID || rtRoles[acc.tgId] === 'admin';

              return (
                <div
                  key={acc.accountId}
                  className={cn(
                    'w-full p-3 rounded-[22px] flex items-center justify-between gap-2 transition-all',
                    isActive
                      ? 'bg-lapki-accent/12 ring-2 ring-lapki-accent'
                      : 'bg-lapki-elevated hover:bg-lapki-soft',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      haptic.selection();
                      switchAccount(acc.accountId);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <Avatar
                      src={acc.avatarUrl}
                      name={acc.name}
                      className="w-11 h-11"
                      textClassName="text-[16px]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14.5px] font-bold text-lapki-ink truncate">
                          {acc.name}
                        </span>
                        {isAccAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 text-[10px] font-bold">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-lapki-muted truncate flex items-center gap-1">
                        <Store className="w-3 h-3 shrink-0" />
                        <span>
                          {snapshot.profile.storeName} • {snapshot.selectedCity}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-lapki-emerald mt-0.5 price-numeral">
                        Корзина: {pluralizeItems(cartCount)} • Избранное: {snapshot.favoritePetIds.length}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          haptic.selection();
                          deleteLocalAccount(acc.accountId);
                        }}
                        aria-label={`Удалить аккаунт ${acc.name}`}
                        className="w-7 h-7 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isActive && (
                      <div className="w-7 h-7 rounded-full bg-lapki-accent text-white flex items-center justify-center">
                        <Check className="w-4 h-4" strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

          {creating ? (
            <form
              onSubmit={handleCreate}
              className="p-3.5 rounded-[22px] bg-lapki-elevated flex flex-col gap-2.5"
            >
              <div className="text-[13.5px] font-bold text-lapki-ink">
                Новый изолированный аккаунт
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Имя покупателя (например, Дмитрий)"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-lapki-card text-[13.5px] text-lapki-ink outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-lapki-card text-[13px] text-lapki-ink outline-none"
                >
                  {CITIES.filter((c) => c !== 'Вся Россия').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={lookingFor}
                  onChange={(e) => setLookingFor(e.target.value as 'dogs' | 'cats' | 'other')}
                  className="px-3 py-2.5 rounded-xl bg-lapki-card text-[13px] text-lapki-ink outline-none"
                >
                  <option value="dogs">Интересуют собаки</option>
                  <option value="cats">Интересуют кошки</option>
                  <option value="other">Грызуны / Экзотика</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="flex-1 py-2.5 rounded-full bg-lapki-card text-[13px] font-semibold text-lapki-muted"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-lapki-accent text-white text-[13px] font-bold"
                >
                  Создать магазин
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="w-full py-3 rounded-[20px] border-2 border-dashed border-lapki-accent/40 text-lapki-accent font-bold text-[13.5px] flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Добавить аккаунт на устройство</span>
            </button>
          )}

          {showDevOwnerBtn && (
            <button
              type="button"
              onClick={activateDevOwnerAccount}
              className="w-full py-2.5 px-3 rounded-[18px] bg-red-500/10 border border-red-500/25 text-red-500 text-[12px] font-bold flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Local Dev: переключиться на ID {SUPER_ADMIN_TG_ID}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

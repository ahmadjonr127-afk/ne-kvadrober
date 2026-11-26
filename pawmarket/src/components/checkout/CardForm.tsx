import { useState, useMemo } from 'react';
import { CreditCard } from 'lucide-react';
import { formatCardNumber, formatExpiry, detectCardSystem } from '../../utils/format';
import { cn } from '../../utils/cn';

interface CardFormProps {
  hasError?: boolean;
  onValidChange: (valid: boolean, data: { number: string; expiry: string; cvv: string }) => void;
}

function isExpiryValid(expiryDigits: string): boolean {
  if (expiryDigits.length !== 4) return false;
  const month = Number(expiryDigits.substring(0, 2));
  return month >= 1 && month <= 12;
}

export default function CardForm({ hasError = false, onValidChange }: CardFormProps) {
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const cardSystem = useMemo(() => detectCardSystem(number), [number]);
  const digits = number.replace(/\D/g, '');
  const expiryDigits = expiry.replace(/\D/g, '');

  const numberValid = digits.length === 16;
  const expiryValid = isExpiryValid(expiryDigits);
  const cvvValid = cvv.length === 3;

  const handleNumberChange = (val: string) => {
    const formatted = formatCardNumber(val);
    setNumber(formatted);
    const d = val.replace(/\D/g, '').substring(0, 16);
    onValidChange(d.length === 16 && isExpiryValid(expiryDigits) && cvv.length === 3, {
      number: d,
      expiry: expiryDigits,
      cvv,
    });
  };

  const handleExpiryChange = (val: string) => {
    const formatted = formatExpiry(val);
    setExpiry(formatted);
    const d = val.replace(/\D/g, '').substring(0, 4);
    onValidChange(digits.length === 16 && isExpiryValid(d) && cvv.length === 3, {
      number: digits,
      expiry: d,
      cvv,
    });
  };

  const handleCvvChange = (val: string) => {
    const v = val.replace(/\D/g, '').substring(0, 3);
    setCvv(v);
    onValidChange(digits.length === 16 && isExpiryValid(expiryDigits) && v.length === 3, {
      number: digits,
      expiry: expiryDigits,
      cvv: v,
    });
  };

  return (
    <div className="space-y-3 mt-3 p-4 bg-gray-50 dark:bg-card-dark rounded-2xl">
      {/* Card Number */}
      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
          Номер карты
        </label>
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            value={number}
            onChange={(e) => handleNumberChange(e.target.value)}
            placeholder="0000 0000 0000 0000"
            maxLength={19}
            className={cn(
              'w-full bg-white dark:bg-surface-dark border rounded-xl pl-4 pr-24 py-3 text-sm font-mono text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-brand/30 transition-all min-h-[44px]',
              hasError && !numberValid
                ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/50'
                : 'border-gray-200 dark:border-white/10',
            )}
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {cardSystem && (
              <span className="text-xs font-semibold bg-brand/10 text-brand px-2 py-0.5 rounded-md">
                {cardSystem}
              </span>
            )}
            <CreditCard size={18} className="text-gray-400" />
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        {/* Expiry */}
        <div className="flex-1">
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
            Срок (MM/YY)
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={expiry}
            onChange={(e) => handleExpiryChange(e.target.value)}
            placeholder="MM/YY"
            maxLength={5}
            className={cn(
              'w-full bg-white dark:bg-surface-dark border rounded-xl px-4 py-3 text-sm font-mono text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-brand/30 transition-all min-h-[44px]',
              hasError && !expiryValid
                ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/50'
                : 'border-gray-200 dark:border-white/10',
            )}
          />
        </div>
        {/* CVV */}
        <div className="flex-1">
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
            CVV/CVC
          </label>
          <input
            type="password"
            inputMode="numeric"
            value={cvv}
            onChange={(e) => handleCvvChange(e.target.value)}
            placeholder="•••"
            maxLength={3}
            className={cn(
              'w-full bg-white dark:bg-surface-dark border rounded-xl px-4 py-3 text-sm font-mono text-gray-900 dark:text-white placeholder-gray-400 outline-none focus:ring-2 focus:ring-brand/30 transition-all min-h-[44px]',
              hasError && !cvvValid
                ? 'border-red-400 ring-2 ring-red-200 dark:ring-red-900/50'
                : 'border-gray-200 dark:border-white/10',
            )}
          />
        </div>
      </div>

      {hasError && (!numberValid || !expiryValid || !cvvValid) && (
        <p className="text-xs text-red-500">
          Введите 16-значный номер карты, корректный срок (MM/YY) и 3 цифры CVV
        </p>
      )}
    </div>
  );
}

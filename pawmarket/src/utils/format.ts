export function formatPrice(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`;
}

export function formatStars(rubAmount: number): string {
  const stars = Math.max(10, Math.round(rubAmount / 2.2));
  return `${stars.toLocaleString('ru-RU')} ★`;
}

export function formatTon(rubAmount: number): string {
  const ton = (rubAmount / 520).toFixed(2);
  return `${ton} TON`;
}

export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  let clean = digits;
  if (clean.startsWith('8')) clean = `7${clean.slice(1)}`;
  if (!clean.startsWith('7') && clean.length > 0) clean = `7${clean}`;
  clean = clean.slice(0, 11);

  if (clean.length === 0) return '';
  let formatted = '+7';
  if (clean.length > 1) formatted += ` (${clean.slice(1, 4)}`;
  if (clean.length >= 4) formatted += ')';
  if (clean.length > 4) formatted += ` ${clean.slice(4, 7)}`;
  if (clean.length > 7) formatted += `-${clean.slice(7, 9)}`;
  if (clean.length > 9) formatted += `-${clean.slice(9, 11)}`;
  return formatted;
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 11 && digits !== '79990000000';
}

export function isValidAddress(address: string): boolean {
  return address.trim().length >= 5;
}

export function formatDateTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function pluralizePets(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} позиция`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} позиции`;
  return `${count} позиций`;
}

export function pluralizeItems(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} товар`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} товара`;
  return `${count} товаров`;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 15) return 'Только что';
  if (diffSec < 60) return `${diffSec} сек назад`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} мин назад`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} ч назад`;
  return new Date(timestamp).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

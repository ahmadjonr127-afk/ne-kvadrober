export function formatPrice(price: number): string {
  return price.toLocaleString('ru-RU') + ' ₽';
}

export function priceToStars(price: number): number {
  return Math.ceil(price / 2.2);
}

export function priceToTon(price: number): string {
  return (price / 520).toFixed(2);
}

export function formatStars(price: number): string {
  return `${priceToStars(price).toLocaleString('ru-RU')} ⭐`;
}

export function formatTon(price: number): string {
  return `${priceToTon(price)} TON`;
}

export function formatPhone(value: string): string {
  const trimmed = value.trim();
  const digits = value.replace(/\D/g, '');
  if (digits.length === 0) return trimmed.startsWith('+') ? '+' : '';

  // Allow free international format if user cleared +7 and typed another country code (not 7, 8, 9)
  if (trimmed.startsWith('+') && !digits.startsWith('7') && !digits.startsWith('8') && !digits.startsWith('9')) {
    return '+' + digits.substring(0, 15);
  }

  let normalized = digits;
  if (normalized.startsWith('8')) {
    normalized = '7' + normalized.substring(1);
  } else if (!normalized.startsWith('7')) {
    normalized = '7' + normalized;
  }
  normalized = normalized.substring(0, 11);

  let formatted = '+7';
  if (normalized.length > 1) {
    formatted += ' (' + normalized.substring(1, 4);
  }
  if (normalized.length > 4) {
    formatted += ') ' + normalized.substring(4, 7);
  }
  if (normalized.length > 7) {
    formatted += '-' + normalized.substring(7, 9);
  }
  if (normalized.length > 9) {
    formatted += '-' + normalized.substring(9, 11);
  }
  return formatted;
}

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').substring(0, 16);
  const groups = digits.match(/.{1,4}/g);
  return groups ? groups.join(' ') : '';
}

export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').substring(0, 4);
  if (digits.length <= 2) return digits;
  return digits.substring(0, 2) + '/' + digits.substring(2);
}

export function detectCardSystem(number: string): string | null {
  const digits = number.replace(/\D/g, '');
  if (digits.startsWith('8600')) return 'Uzcard';
  if (digits.startsWith('220')) return 'Мир';
  if (digits.startsWith('4')) return 'Visa';
  if (digits.startsWith('5')) return 'MasterCard';
  return null;
}

export function getPhoneDigits(formatted: string): string {
  return formatted.replace(/\D/g, '');
}

export function isValidPhone(formatted: string): boolean {
  const digits = getPhoneDigits(formatted);
  if (digits.startsWith('7')) {
    return digits.length >= 11;
  }
  return digits.length >= 10;
}

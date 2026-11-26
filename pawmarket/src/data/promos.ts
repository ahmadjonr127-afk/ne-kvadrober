import type { PromoCode } from '../types';

export const promoCodes: PromoCode[] = [
  { code: 'PAW15', discount: 15, label: 'Скидка 15% на первый заказ' },
  { code: 'START10', discount: 10, label: 'Скидка 10% для новых клиентов' },
  { code: 'VIP20', discount: 20, label: 'Клубная скидка 20% на всё' },
];

export function findPromo(code: string): PromoCode | undefined {
  return promoCodes.find((p) => p.code.toLowerCase() === code.trim().toLowerCase());
}

import type { DeliveryOption } from '../types';

export const deliveryOptions: DeliveryOption[] = [
  {
    id: 'special_courier',
    label: 'Спецдоставка курьером',
    description: 'Бережная доставка с климат-контролем и сопровождением ветеринара',
    price: 990,
    freeThreshold: 50000,
  },
  {
    id: 'pickup',
    label: 'Самовывоз из питомника',
    description: 'Заберите питомца лично и познакомьтесь заранее',
    price: 0,
  },
  {
    id: 'express_2h',
    label: 'Экспресс за 2 часа',
    description: 'Максимально быстрая доставка по городу',
    price: 1990,
  },
];

export interface Banner {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  buttonText: string;
  gradient: string;
  action: 'open_pet' | 'copy_promo' | 'go_catalog' | 'open_matchmaker';
  payload?: string;
  emoji: string;
  image?: string;
}

export const banners: Banner[] = [
  {
    id: 'banner-1',
    tag: 'Выбор редакции',
    title: 'Питомец недели — Корги Оливер',
    subtitle: 'Международный ветпаспорт, чип и родословная РКФ. Готов к переезду!',
    buttonText: 'Познакомиться',
    gradient: 'from-orange-500 via-amber-500 to-orange-400',
    action: 'open_pet',
    payload: 'dog-1',
    emoji: '🐾',
    image: 'https://images.unsplash.com/photo-1612536057832-2ff7ead58194?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'banner-2',
    tag: 'Подарок новичкам',
    title: 'Скидка −15% по промокоду PAW15',
    subtitle: 'Действует на питомцев и премиальные стартовые наборы при оформлении',
    buttonText: 'Скопировать PAW15',
    gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    action: 'copy_promo',
    payload: 'PAW15',
    emoji: '🎁',
  },
  {
    id: 'banner-3',
    tag: 'ИИ-ассистент',
    title: 'Умный подбор друга за 30 секунд',
    subtitle: 'Ответьте на 4 вопроса — подберём питомца под ваш ритм жизни и квартиру',
    buttonText: 'Пройти подбор',
    gradient: 'from-violet-500 via-purple-500 to-fuchsia-500',
    action: 'open_matchmaker',
    emoji: '✨',
  },
  {
    id: 'banner-4',
    tag: 'VIP Сервис',
    title: 'Бережная спецдоставка с ветеринаром',
    subtitle: 'Авто с климат-контролем, фотоотчёт в пути и бесплатная доставка от 50 000 ₽',
    buttonText: 'Смотреть каталог',
    gradient: 'from-blue-500 via-indigo-500 to-sky-500',
    action: 'go_catalog',
    emoji: '🚐',
  },
];

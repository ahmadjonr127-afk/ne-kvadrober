import type { StoryItem } from '../types';

export const stories: StoryItem[] = [
  {
    id: 'story-1',
    title: 'Оливер',
    badge: 'Питомец недели',
    headline: 'Очаровательный корги Оливер ищет семью',
    description:
      '3 месяца, полностью привит Нобиваком, знает команды «сидеть» и «дай лапу». Обожает прогулки и внимание.',
    emoji: '🐕',
    ringGradient: 'from-orange-500 via-amber-400 to-rose-500',
    bgGradient: 'from-orange-500 via-amber-500 to-rose-500',
    image: 'https://images.unsplash.com/photo-1612536057832-2ff7ead58194?auto=format&fit=crop&w=600&q=80',
    ctaLabel: 'Открыть профиль Оливера',
    action: 'open_pet',
    payload: 'dog-1',
  },
  {
    id: 'story-2',
    title: 'Подбор',
    badge: 'Персонально',
    headline: 'Не уверены, кто подойдёт именно вам?',
    description:
      'Наш мини-тест проанализирует площадь жилья, свободное время и бюджет, чтобы найти идеальное совпадение.',
    emoji: '✨',
    ringGradient: 'from-violet-500 via-fuchsia-500 to-pink-500',
    bgGradient: 'from-indigo-600 via-purple-600 to-pink-500',
    ctaLabel: 'Запустить подбор',
    action: 'open_matchmaker',
  },
  {
    id: 'story-3',
    title: 'Скидка',
    badge: 'Выгода −15%',
    headline: 'Дарим скидку −15% на первый заказ',
    description:
      'Скопируйте промокод PAW15 одним нажатием и примените в корзине. Работает вместе с кэшбэком 5% баллами!',
    emoji: '🎁',
    ringGradient: 'from-emerald-400 via-teal-500 to-cyan-500',
    bgGradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    ctaLabel: 'Скопировать PAW15',
    action: 'copy_promo',
    payload: 'PAW15',
  },
  {
    id: 'story-4',
    title: 'Ветчек',
    badge: 'Гарантия 30 дней',
    headline: '100% проверка здоровья перед передачей',
    description:
      'Каждый малыш проходит осмотр у лицензированного ветеринара, получает чип и международный паспорт.',
    emoji: '🩺',
    ringGradient: 'from-sky-400 via-blue-500 to-indigo-500',
    bgGradient: 'from-sky-600 via-blue-600 to-indigo-700',
    image: 'https://images.unsplash.com/photo-1615497001839-b0a0eac3274c?auto=format&fit=crop&w=600&q=80',
    ctaLabel: 'Перейти в каталог',
    action: 'go_catalog',
  },
  {
    id: 'story-5',
    title: 'Доставка',
    badge: 'Комфорт-класс',
    headline: 'Бережная доставка до двери с климат-контролем',
    description:
      'Перевозим малышей в тихих термо-боксах под присмотром специалиста. От 50 000 ₽ — абсолютно бесплатно!',
    emoji: '🚐',
    ringGradient: 'from-amber-400 via-orange-500 to-red-500',
    bgGradient: 'from-slate-800 via-slate-900 to-zinc-900',
    ctaLabel: 'Выбрать питомца',
    action: 'go_catalog',
  },
];

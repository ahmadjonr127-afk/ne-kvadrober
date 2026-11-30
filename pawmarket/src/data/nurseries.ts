import type { Nursery, PetItem } from '../types';

export const MOSCOW_MAP_PREVIEW =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAULdjE58KbRDRQLR0VvSd0V3VbdWQ3hN-Ns2LP52l1H6saFlCYOvj0RhSOy0ksYgp8ZYmTrz-LNt7lVGDbj9ygeX7UKKnkYGJOlnZJmAJvYQ2TJw8DkDt5VhHqziphbN3HuiughqPCNNPxN0QX_cCNU4nOVqjxq6CpUhmwH5OFFnFO-3S5I42RqZVC5g4fffLhhTS2id2P08KlTld9TF4fS-QX7Wz9Rj-X_LAWEaE';

export const BREEDER_AVATAR_FEMALE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAG2uKIv-WA59lbf9bQtesw6jQJpob0LHOUgDkuYUmtBpFrdhQsOyHAPmb0GQknxp_kSwkQf3eizJgUIPUFnE3ahQwWJi3POrwil1p5HBRaZluk3jhEidFAnNkQUsNmDtuuZyDFmBiVRlQCdCJUvlROWk3Hx06F6tvXax4IH5sWPzrlH0CWrTxofDd4qZ_VwGnVxvLkXCndO3SYkzyUe1oZl9ScF0Nqd_-REu70Vnc';

export const USER_AVATAR_DEFAULT =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuD3QgK3EbVhNMWmXvnNKBdNS98JdjEfewcOqage4gUg9k65ZXwXh6_8OEw_urG7UG45_mi7lEc_UOp31nLuCs0uBUEmDQfGB0dR4Au2uIblpT63h1ZXBIMO4rfmdNL_1CxzQ33xtiZtKtHc7UtnQupIeyksQJ9aaw2YwGhk9oSWfOhRj1Q5e12XxRu302lF2ND6tR-2rBJlBioh6g0K8wkYEQ_KDGwa90EkTg0Uxoc';

export const NURSERIES: Nursery[] = [
  {
    id: 'nursery-vought',
    name: 'Vought Hero Pets',
    ownerName: 'Виктор Б.',
    ownerAvatar: './pets/cat-butcher.jpg',
    city: 'Москва',
    address: 'Москва, Пресненская наб., 10',
    metro: 'м. Деловой центр',
    driveTimeMin: 16,
    rating: 5.0,
    reviewCount: 77,
    verifiedGosuslugi: true,
    verifiedClub: 'VOUGHT / РКФ #7777',
    foundedYear: 2021,
    petsCount: 8,
    specialization: 'Эксклюзивная серия «Пацаны» — хомячки Семёрки и харизматичные коты',
    description:
      'Коллекционный шоу-питомник с дизайнерскими мини-костюмами из гипоаллергенного хлопка, ручной социализацией и полной ветеринарной гарантией.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_vought_bot',
  },
  {
    id: 'nursery-solnechny',
    name: 'Солнечный Хвост',
    ownerName: 'Елена В.',
    ownerAvatar: BREEDER_AVATAR_FEMALE,
    city: 'Москва',
    address: 'Москва, ул. Баррикадная, 12',
    metro: 'м. Крылатское / Баррикадная',
    driveTimeMin: 25,
    rating: 4.9,
    reviewCount: 42,
    verifiedGosuslugi: true,
    verifiedClub: 'РКФ / FCI #4419',
    foundedYear: 2016,
    petsCount: 5,
    specialization: 'Вельш-корги пемброк, французский бульдог, золотистый ретривер',
    description:
      'Семейный племенной питомник с постоянным ветеринарным сопровождением, социализацией щенков в кругу семьи и прозрачной 4-коленной родословной.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_solnechny_bot',
  },
  {
    id: 'nursery-kitsune',
    name: 'Kitsune',
    ownerName: 'Илья К.',
    ownerAvatar: USER_AVATAR_DEFAULT,
    city: 'Москва',
    address: 'Москва, Новорижское ш., 18',
    metro: 'м. Строгино',
    driveTimeMin: 30,
    rating: 4.9,
    reviewCount: 31,
    verifiedGosuslugi: true,
    verifiedClub: 'РКФ / NIPPO #8812',
    foundedYear: 2018,
    petsCount: 3,
    specialization: 'Японские сиба-ину и померанские шпицы',
    description:
      'Питомник японских и декоративных пород, зарегистрированный в системе NIPPO & РКФ. Психологическое тестирование каждого помёта.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_kitsune_bot',
  },
  {
    id: 'nursery-mooncat',
    name: 'MoonCat',
    ownerName: 'Анна М.',
    ownerAvatar: BREEDER_AVATAR_FEMALE,
    city: 'Москва',
    address: 'Москва, пр-т Мира, 102',
    metro: 'м. Алексеевская',
    driveTimeMin: 20,
    rating: 4.8,
    reviewCount: 19,
    verifiedGosuslugi: true,
    verifiedClub: 'WCF #RU-0912',
    foundedYear: 2019,
    petsCount: 3,
    specialization: 'Шотландские фолды, бенгалы и канадские сфинксы',
    description:
      'Домашний питомник элитных кошек. Все котята проходят гентесты N/N на PKD и прививаются по международному протоколу.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_mooncat_bot',
  },
  {
    id: 'nursery-silver',
    name: 'Silver Pride',
    ownerName: 'Виктория Л.',
    ownerAvatar: BREEDER_AVATAR_FEMALE,
    city: 'Москва',
    address: 'Москва, ул. Остоженка, 27',
    metro: 'м. Парк Культуры',
    driveTimeMin: 18,
    rating: 4.9,
    reviewCount: 28,
    verifiedGosuslugi: true,
    verifiedClub: 'FIFE / WCF #3104',
    foundedYear: 2015,
    petsCount: 2,
    specialization: 'Мейн-куны и полидакты',
    description:
      'Племенная линия европейских чемпионов. Крупный костяк, кисточки, чистые кардио- и ген-чеки HCM/SMA.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_silver_bot',
  },
  {
    id: 'nursery-golden',
    name: 'Golden Velvet',
    ownerName: 'Мария Д.',
    ownerAvatar: BREEDER_AVATAR_FEMALE,
    city: 'Санкт-Петербург',
    address: 'Санкт-Петербург, Петроградская наб., 22',
    metro: 'м. Горьковская',
    driveTimeMin: 22,
    rating: 4.9,
    reviewCount: 36,
    verifiedGosuslugi: true,
    verifiedClub: 'WCF #SPB-718',
    foundedYear: 2017,
    petsCount: 2,
    specialization: 'Британские золотые шиншиллы ny11 / ny12',
    description:
      'Редкие драгоценные золотые окрасы с изумрудными глазами. Своевременная доставка в Москву и регионы со штатным курьером.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_golden_bot',
  },
  {
    id: 'nursery-tropik',
    name: 'Тропик Арт',
    ownerName: 'Дмитрий Р.',
    ownerAvatar: USER_AVATAR_DEFAULT,
    city: 'Казань',
    address: 'Казань, ул. Баумана, 44 / Москва (шоу-рум)',
    metro: 'м. Кремлёвская',
    driveTimeMin: 15,
    rating: 4.8,
    reviewCount: 24,
    verifiedGosuslugi: true,
    verifiedClub: 'CITES / Союз заводчиков экзотов',
    foundedYear: 2020,
    petsCount: 5,
    specialization: 'Выкормыши попугаев, декоративные кролики, аксолотли и рептилии',
    description:
      'Официально легализованные питомцы с документами CITES и осмотром ратолога/орнитолога.',
    mapPreviewImage: MOSCOW_MAP_PREVIEW,
    telegramHandle: 'lapki_tropik_bot',
  },
];

export const CITIES = ['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Вся Россия'];

export function getNurseryById(id: string): Nursery {
  return NURSERIES.find((n) => n.id === id) ?? NURSERIES[1]!;
}

export function getNurseryPetCount(nurseryId: string, catalog: PetItem[]): number {
  return catalog.filter((p) => p.nurseryId === nurseryId && p.status !== 'hidden').length;
}

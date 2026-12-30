export interface Review {
  id: string;
  author: string;
  city?: string;
  rating: number;
  product?: string;
  text: string;
  date: string;
}

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'seed-1',
    author: 'Оксана Мельник',
    city: 'Львів',
    rating: 5,
    product: 'Лляна олія',
    text: 'Неймовірний горіховий аромат і насичений смак без гіркоти. Замовляю вже третю пляшку — додаємо всією родиною до каш і салатів.',
    date: '2026-11-14',
  },
  {
    id: 'seed-2',
    author: 'Андрій Коваленко',
    city: 'Київ',
    rating: 5,
    product: 'Лляна олія',
    text: 'Олія справді свіжого гарячого віджиму, відчувається одразу. Приїхала Новою Поштою дуже швидко і надійно запакована.',
    date: '2026-11-28',
  },
  {
    id: 'seed-3',
    author: 'Ірина Савченко',
    city: 'Івано-Франківськ',
    rating: 5,
    product: 'Свіжа лляна макуха',
    text: 'Беремо олію 500 мл і макуху для випічки та смузі. Макуха свіжа, ароматна, зовсім не порівняти з магазинною.',
    date: '2026-12-09',
  },
];

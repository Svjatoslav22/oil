export interface ProductVariant {
  id: string;
  label: string;
  price: number;
}

export interface CatalogProduct {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  badge?: string;
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  price: number;
  quantity: number;
}

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: 'flax-oil-250',
    name: 'Лляна олія',
    subtitle: '250 мл · Крафтовий гарячий віджим',
    description:
      'Ароматна нерафінована олія гарячого віджиму з добірного насіння золотого та темного льону. Насичений горіховий смак і теплий бурштиновий відтінок.',
    badge: 'Хіт продажів',
    variants: [
      { id: '250ml', label: '250 мл', price: 150 },
      { id: '2x250ml', label: '2 × 250 мл', price: 300 },
    ],
  },
  {
    id: 'flax-oil-500',
    name: 'Лляна олія',
    subtitle: '500 мл · Сімейний формат',
    description:
      'Повноцінний запас свіжої олії гарячого віджиму у темному склі. Ідеально підходить для салатів, каш, соусів і щоденного столу.',
    variants: [
      { id: '500ml', label: '500 мл', price: 280 },
      { id: '2x500ml', label: '2 × 500 мл', price: 560 },
    ],
  },
  {
    id: 'flax-oil-1000',
    name: 'Лляна олія',
    subtitle: '1 л · Вигідний об’єм',
    description:
      'Максимальний об’єм свіжовідтиснутої крафтової олії для всієї родини. Гарячий віджим свіжими партіями під замовлення.',
    badge: 'Вигідна ціна',
    variants: [{ id: '1l', label: '1 л', price: 500 }],
  },
  {
    id: 'flax-cake',
    name: 'Свіжа лляна макуха',
    subtitle: '500 г · Клітковина та рослинний білок',
    description:
      'Натуральна свіжа лляна макуха, що залишається після гарячого пресування насіння. Ароматна й поживна — ідеально для смузі, випічки, каш та раціону.',
    variants: [
      { id: '500g', label: '500 г', price: 180 },
      { id: '1kg', label: '1 кг', price: 330 },
    ],
  },
];

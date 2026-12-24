export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  note?: string;
  badge?: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  badge?: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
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
    id: 'flax-oil',
    name: 'Лляна олія',
    subtitle: 'Крафтовий гарячий віджим',
    description:
      'Ароматна нерафінована олія гарячого віджиму з добірного насіння золотого та темного льону. Насичений горіховий смак і теплий бурштиновий відтінок — тиснемо свіжими партіями під замовлення. Багата на незамінні жирні кислоти Омега-3, Омега-6 та Омега-9, вітамін Е і природні антиоксиданти для підтримки серця, травлення та краси шкіри.',
    badge: 'Хіт продажів',
    image: '/media/clips/bottle.webp',
    imageAlt: 'Розлив свіжої крафтової лляної олії у пляшку',
    imageWidth: 720,
    imageHeight: 1280,
    variants: [
      { id: '250ml', label: '250 мл', price: 150, note: 'На пробу', badge: 'Хіт продажів' },
      { id: '500ml', label: '500 мл', price: 280, note: 'Сімейний формат' },
      { id: '1l', label: '1 л', price: 500, note: 'Вигідний об’єм', badge: 'Вигідна ціна' },
    ],
  },
  {
    id: 'flax-cake',
    name: 'Свіжа лляна макуха',
    subtitle: 'Клітковина та рослинний білок',
    description:
      'Натуральна свіжа лляна макуха, що залишається після гарячого пресування насіння. Ароматна й поживна — ідеально для смузі, випічки, каш та щоденного раціону.',
    image: '/media/clips/makuha.webp',
    imageAlt: 'Свіжа пресована лляна макуха після віджиму олії',
    imageWidth: 960,
    imageHeight: 720,
    variants: [
      { id: '7-10kg', label: '7–10 кг', price: 100 },
    ],
  },
];

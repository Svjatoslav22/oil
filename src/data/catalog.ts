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
    subtitle: '250 мл · Свіжий холодний віджим',
    description:
      'Класична нерафінована олія з добірного насіння золотого та темного льону. М’який горіховий смак без гіркоти, високий вміст Омега-3.',
    badge: 'Хіт продажів',
    variants: [
      { id: '250ml', label: '250 мл', price: 320 },
      { id: '2x250ml', label: '2 × 250 мл', price: 610 },
    ],
  },
  {
    id: 'flax-oil-500',
    name: 'Лляна олія',
    subtitle: '500 мл · Сімейний формат',
    description:
      'Повноцінний запас живої олії першого холодного віджиму у темному склі. Оптимально для щоденного раціону та заправки салатів.',
    variants: [
      { id: '500ml', label: '500 мл', price: 540 },
      { id: '2x500ml', label: '2 × 500 мл', price: 1020 },
    ],
  },
  {
    id: 'tasting-set',
    name: 'Дегустаційний набір 3×250 мл',
    subtitle: 'Три смаки крафтового віджиму',
    description:
      'Подарунковий сет із трьох пляшок по 250 мл: делікатна золота олія, насичена темна олія та авторський купаж обох сортів.',
    badge: 'Подарунковий сет',
    variants: [{ id: 'set-3x250', label: 'Набір 3 × 250 мл', price: 890 }],
  },
  {
    id: 'flax-cake',
    name: 'Свіжа лляна макуха',
    subtitle: '500 г · Клітковина та рослинний білок',
    description:
      'Натуральний знежирений жмих, що залишається після холодного пресування насіння. Ідеально для смузі, випічки, каш та детокс-раціону.',
    variants: [
      { id: '500g', label: '500 г', price: 180 },
      { id: '1kg', label: '1 кг', price: 330 },
    ],
  },
];

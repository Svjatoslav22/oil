# PROJECT_CONTEXT — Llineom Oil

> **Призначення цього файла:** швидка й точна карта проєкту для AI-асистентів і розробників. Описує актуальну архітектуру, потоки даних, API, ключові інваріанти та обмеження, щоб не доводилось вгадувати структуру або читати весь репозиторій.

---

## 1. Короткий огляд (TL;DR)

**Llineom Oil** — український лендінг і вітрина крафтової лляної олії гарячого віджиму та свіжої лляної макухи (родина Тимців, с. Воля-Баранецька, доставка Новою Поштою по Україні).

- **Ключова ідея:** поєднання інтерактивної 8-крокової скролітелінг-історії (`#stage`) із редакційними секціями (`ProductionRibbon`, каталог, доставка, зберігання, FAQ, контакти) та швидким оформленням замовлення через висувний кошик (`OrderDrawer`).
- **Бекенд:** Next.js Route Handlers для прийому замовлень і обробки кнопок підтвердження в Telegram. **Бази даних/ORM наразі немає** (інтеграція з Supabase запланована — у коді є `TODO`).
- **Мова інтерфейсу:** українська (`lang="uk"`), валюта — гривня (`₴`).

---

## 2. Технічний стек

| Шар | Технологія / деталі |
| --- | --- |
| Мова | TypeScript `^5.7.2` (`"strict": true`, аліас `@/*` → `./src/*`) |
| Фреймворк | Next.js `^15.2.0` (App Router, `images: { unoptimized: true }`), React `^19.0.0` |
| Стилі | Tailwind CSS v4 (`@tailwindcss/postcss`) + кастомні CSS-змінні й стилі в `src/app/globals.css` |
| Шрифт | `Forum` (`next/font/google`, subsets: `cyrillic`, `latin`, змінна `--font-forum`) |
| Скрол та анімації | `lenis` `^1.1.13` + власний рушій у `src/lib/scrollytelling/` (`requestAnimationFrame`, GPU `translate3d`/`opacity`) |
| API / інтеграції | Next.js Route Handlers (`POST /api/orders`, `POST /api/telegram/webhook`), Telegram Bot API |
| Обробка медіа | `sharp` `^0.33.5` + `tsx` `^4.19.2` (`scripts/prepare-sprites.ts`) |
| База даних / Auth | Відсутні (планується Supabase для збереження статусів замовлень) |

---

## 3. Структура проєкту

```text
oil/
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Root layout: lang="uk", метадані, шрифт Forum, viewport
│   │   ├── page.tsx                     # Головна сторінка: стан кошика (CartItem[]), OrderDrawer, композиція секцій
│   │   ├── globals.css                  # Tailwind v4, CSS-змінні палітри, стилі #stage, #nav, #scrollCue, стрічки
│   │   └── api/
│   │       ├── orders/route.ts          # POST /api/orders — валідація замовлення й відправка в Telegram
│   │       └── telegram/webhook/route.ts# POST /api/telegram/webhook — обробка inline-кнопок approve/reject
│   ├── components/
│   │   ├── FloatingHeader.tsx           # Фіксований хедер (Виробництво, Каталог, Контакти), кнопка кошика, мобільне меню
│   │   ├── OilScrollStage.tsx           # DOM-шари 8-крокової скрол-сцени (#stage)
│   │   ├── ScrollCue.tsx                # Індикатор прокрутки та кнопка замовлення на старті
│   │   ├── ProductionRibbon.tsx         # Секція #production: нескінченна стрічка (3 копії), етапи 01–06, відео через IntersectionObserver
│   │   ├── EditorialSections.tsx        # Секції #catalog, #delivery, #storage, #faq, #contacts (футер) + картка товару
│   │   └── OrderDrawer.tsx              # Висувний кошик і форма замовлення (відправка на POST /api/orders)
│   ├── data/
│   │   ├── catalog.ts                   # Джерело правди для товарів, варіантів, цін і типів кошика
│   │   └── sprites.manifest.ts          # АВТОГЕНЕРОВАНИЙ маніфест спрайтів (не редагувати вручну)
│   └── lib/
│       ├── order.ts                     # parseOrder() (перерахунок цін із каталогу) та formatOrderMessage()
│       └── scrollytelling/
│           ├── types.ts                 # Типи шарів (LayerId, KeyframeTuple, FrameMetrics, StateTable), NSTATES = 8
│           ├── keyframes.ts             # Метрики desktop (1440×900) / portrait (390×844) і таблиця кадрів buildStates()
│           ├── interpolator.ts          # renderFrame(): інтерполяція позицій, масштабів, opacity та тіней
│           └── useScrollStage.ts        # Lenis, rAF-цикл, snap-доведення, клавіатура, touch, resize
├── scripts/
│   ├── prepare-sprites.ts               # Генерація public/sprites/*.webp і src/data/sprites.manifest.ts
│   └── telegram-chat-id.mjs             # Утиліта отримання TELEGRAM_CHAT_ID через getUpdates
├── public/
│   ├── sprites/                         # 13 .webp спрайтів (field, drop, funnel, bottle, cap, plinth_*, i_*)
│   └── media/clips/                     # Відео (.mp4) і постери (.webp): seeds, mill, heat, press, bottle; фото product-1.webp, product-2.webp, makuha.webp / makuha.jpg
├── assets/                              # Вихідні растрові файли для prepare-sprites.ts
├── source/video.mp4                     # Вихідне відео для нарізки кліпів
├── index.html                           # Legacy HTML-прототип із ранніх етапів (не використовується Next.js)
├── .env.example                         # Шаблон змінних середовища (реальні секрети — лише в .env / .env.local)
├── next.config.ts                       # images.unoptimized = true
├── postcss.config.mjs                   # @tailwindcss/postcss
├── tsconfig.json                        # Strict TS + path alias @/*
└── package.json                         # dev, build, start, lint, prepare-sprites
```

---

## 4. Каталог товарів (`src/data/catalog.ts`)

| `productId` | Назва | `variantId` | Варіант | Ціна | Примітка / бейдж |
| --- | --- | --- | --- | --- | --- |
| `flax-oil` | Лляна олія | `250ml` | 250 мл | 150 ₴ | На пробу · Хіт продажів |
| `flax-oil` | Лляна олія | `500ml` | 500 мл | 280 ₴ | Сімейний формат |
| `flax-oil` | Лляна олія | `1l` | 1 л | 500 ₴ | Вигідний об’єм · Вигідна ціна |
| `flax-cake` | Свіжа лляна макуха | `7-10kg` | 7–10 кг | 100 ₴ | Зображення: `/media/clips/makuha.webp` |

---

## 5. Потік замовлення та API

```text
OrderDrawer.tsx (клієнтська валідація + POST /api/orders)
  → src/app/api/orders/route.ts
      → parseOrder() у src/lib/order.ts (ціни ЗАВЖДИ беруться з catalog.ts, не з клієнта)
      → генерація orderNumber формату LL-XXXXXX (base36 від Date.now())
      → formatOrderMessage() (plain text без parse_mode)
      → Telegram sendMessage з inline_keyboard [Схвалено | Відхилено]
  ← { orderNumber, total }  (або HTTP 400 / 502 / 503)

Telegram Bot callback_query
  → POST /api/telegram/webhook (src/app/api/telegram/webhook/route.ts)
      → перевірка TELEGRAM_WEBHOOK_SECRET (якщо задано) і TELEGRAM_CHAT_ID
      → парсинг /^(approve|reject):(LL-[A-Z0-9]+)$/
      → editMessageText (оновлення рядка "Статус: ..." і прибирання кнопок) + answerCallbackQuery
      → TODO: оновлення статусу в Supabase після підключення БД
```

### Контракт `POST /api/orders`
- **Запит:** `{ name, phone, city, comment, items: [{ productId, variantId, quantity }] }`
- **Валідація (`parseOrder`):** `name` ≥ 2, `city` ≥ 2, `phone` (10–13 цифр), `comment` ≤ 500 символів, `items` (1–20 позицій), кожна `quantity` ціла `1..100`, `productId`/`variantId` існують у `CATALOG_PRODUCTS`.
- **Відповіді:** `200 { orderNumber, total }`, `400 { error: 'invalid' }`, `502 { error: 'delivery_failed' }`, `503 { error: 'not_configured' }`.

### Змінні середовища (`.env.example`)
- `TELEGRAM_BOT_TOKEN` — токен бота Telegram (обов’язково для API).
- `TELEGRAM_CHAT_ID` — ID дозволеного чату отримувача (можна знайти через `node --env-file=.env.local scripts/telegram-chat-id.mjs`).
- `TELEGRAM_WEBHOOK_SECRET` — опціональний секрет заголовка `x-telegram-bot-api-secret-token` для перевірки webhook.

---

## 6. Ключові правила, безпека та інваріанти

1. **Автогенерований файл:** не редагувати `src/data/sprites.manifest.ts` вручну — змінювати `scripts/prepare-sprites.ts` і запускати `npm run prepare-sprites`.
2. **Безпека замовлень і секретів:**
   - Ціни та назви товарів у замовленні беруться **виключно** з `CATALOG_PRODUCTS` на сервері (`parseOrder`).
   - Повідомлення в Telegram надсилаються як plain text **без** `parse_mode`, щоб введення користувача не ламало розмітку.
   - У `catch` не логувати повний об’єкт помилки чи URL запиту до Telegram (там може бути токен бота) — лише `error.name`.
   - Ніколи не читати й не комітити реальний `.env` / `.env.local`; для документації орієнтуватись лише на `.env.example`.
3. **Скрол і продуктивність:**
   - Анімації `#stage` використовують лише композитні властивості (`transform: translate3d(...)`, `opacity`).
   - `OrderDrawer` блокує scroll на `html`/`body` ізольовано від Lenis.
   - Обов’язкова підтримка `prefers-reduced-motion: reduce` (`useScrollStage`, `ProductionRibbon`, CSS).
   - Для спрайтів і медіа в `OilScrollStage`, `ProductionRibbon` та `EditorialSections` використовуються звичайні `<img>` (через `images.unoptimized: true` та ручний контроль розмірів/анімацій).
4. **Візуальна система (`src/app/globals.css`):**
   - Єдиний шрифт: `Forum`.
   - Основні CSS-змінні: `--ink: #421e12`, `--ink-muted: #5c3322`, `--head: #c8653f`, `--oil-gold: #8c520c`, `--oil-gold-bright: #dca044`, `--paper: #f8efe5`, `--paper-warm: #f2e1cf`, `--paper-deep: #ead2ba`, `--espresso: #230e07`, `--white: #fff8f0`.
5. **Клієнтські межі:** інтерактивні компоненти та сторінка `src/app/page.tsx` мають директиву `'use client'`.

---

## 7. Секції сторінки та навігація

1. `#stage` (`OilScrollStage`) — 8-крокова інтерактивна скрол-сцена (`0..7`).
2. `#production` (`ProductionRibbon`) — горизонтальна безшовна стрічка виробництва (`01–06`) із кнопкою паузи/запуску.
3. `#catalog` (`EditorialSections`) — картки товарів, вибір фасування, кількість і додавання в кошик.
4. `#delivery` (`EditorialSections`) — умови доставки.
5. `#storage` (`EditorialSections`) — рекомендації щодо зберігання.
6. `#faq` (`EditorialSections`) — часті запитання.
7. `#contacts` (`EditorialSections`) — футер із контактами (`+38 (098) 673-25-62`, `svtm1234567@gmail.com`).

Пункти навігації у `FloatingHeader`: **Виробництво** (`#production`), **Каталог** (`#catalog`), **Контакти** (`#contacts`) + кнопка **Замовити (N)**. Секція `#oils` була видалена раніше (коміт `1d7eaad`).

---

## 8. Команди

```bash
npm run dev              # локальна розробка (Next.js)
npm run build            # продакшн-збірка
npm run start            # запуск продакшн-сервера
npm run lint             # перевірка ESLint
npm run prepare-sprites  # перегенерація public/sprites/*.webp і sprites.manifest.ts
node --env-file=.env.local scripts/telegram-chat-id.mjs  # пошук TELEGRAM_CHAT_ID
```

---

## 9. Відомі прогалини та найближчі задачі (To-Do)

1. **Посилання на соцмережі:** у `src/components/EditorialSections.tsx` (`#contacts`) замінити загальні URL `https://t.me` та `https://instagram.com` на реальні профілі (телефон і email уже актуальні).
2. **Персистентність кошика:** `src/app/page.tsx` зараз ініціалізує `cart` порожнім масивом `[]` без збереження в `localStorage`.
3. **База даних (Supabase):** у `src/app/api/telegram/webhook/route.ts` є `TODO` для збереження/оновлення статусу замовлення в Supabase (поки що статус змінюється лише в тексті Telegram-повідомлення).
4. **Legacy-файли:** перевірити та за потреби видалити/архівувати кореневий `index.html`, якщо старий статичний прототип більше не потрібен.
5. **SEO та OpenGraph:** додати favicon, `metadata.openGraph` (зображення для прев’ю в соцмережах) у `src/app/layout.tsx`, перевірити `npm run lint` і `npm run build` перед деплоєм.
6. **Незакомічені зміни (на момент оновлення):** у робочій копії змінені медіафайли, `src/app/globals.css`, `src/components/EditorialSections.tsx`, `src/components/ProductionRibbon.tsx`, `src/data/catalog.ts`, і додано `public/media/clips/makuha.webp`.

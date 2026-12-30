# PROJECT_CONTEXT — Llineom Oil

> **Призначення цього файла:** швидка й точна карта проєкту для AI-асистентів і розробників. Описує актуальну архітектуру, потоки даних, API, ключові інваріанти та обмеження, щоб не доводилось вгадувати структуру або читати весь репозиторій.

---

## 1. Короткий огляд (TL;DR)

**Llineom Oil** — український лендінг і вітрина крафтової лляної олії гарячого віджиму та свіжої лляної макухи (родина Тимців, с. Воля-Баранецька, доставка Новою Поштою по Україні).

- **Ключова ідея:** поєднання інтерактивної 8-крокової скролітелінг-історії (`#stage`) із редакційними секціями (`ProductionRibbon` 01–07, каталог, доставка, зберігання, `ReviewsSection`, FAQ, контакти) та швидким оформленням замовлення через висувний кошик (`OrderDrawer`).
- **Бекенд:** Next.js Route Handlers для прийому замовлень (`POST /api/orders`), відгуків (`GET`/`POST /api/reviews`) і обробки кнопок підтвердження в Telegram (`POST /api/telegram/webhook`). Опціональна персистентність через **Supabase** (`@supabase/supabase-js`).
- **Мова інтерфейсу:** українська (`lang="uk"`), валюта — гривня (`₴`).

---

## 2. Технічний стек

| Шар | Технологія / деталі |
| --- | --- |
| Мова | TypeScript `^5.7.2` (`"strict": true`, аліас `@/*` → `./src/*`) |
| Фреймворк | Next.js `^15.2.0` (App Router, `images: { unoptimized: true }`, security headers), React `^19.0.0` |
| Стилі | Tailwind CSS v4 (`@tailwindcss/postcss`) + кастомні CSS-змінні й стилі в `src/app/globals.css` |
| Шрифт | `Forum` (`next/font/google`, subsets: `cyrillic`, `latin`, змінна `--font-forum`) |
| Скрол та анімації | `lenis` `^1.1.13` + власний рушій у `src/lib/scrollytelling/` (`requestAnimationFrame`, GPU `translate3d`/`opacity`) |
| API / інтеграції | Next.js Route Handlers (`POST /api/orders`, `GET`/`POST /api/reviews`, `POST /api/telegram/webhook`), Telegram Bot API |
| База даних | Supabase (`@supabase/supabase-js` `2.121.0`), довідкова міграція у `supabase/migrations/0001_init.sql` |
| Тести | `node --import tsx --test tests/*.test.ts` (`npm test`) |
| Обробка медіа | `sharp` `^0.33.5` + `tsx` `^4.19.2` (`scripts/prepare-sprites.ts`) |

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
│   │       ├── orders/route.ts          # POST /api/orders — валідація, rate limit, Telegram, best-effort Supabase
│   │       ├── reviews/route.ts         # GET/POST /api/reviews — публічне читання, cookie+IP кулдаун, Supabase, Telegram
│   │       └── telegram/webhook/route.ts# POST /api/telegram/webhook — fail-closed секрет, approve/reject у Supabase і Telegram
│   ├── components/
│   │   ├── FloatingHeader.tsx           # Фіксований хедер (Виробництво, Каталог, Відгуки, Контакти), кнопка кошика, мобільне меню
│   │   ├── OilScrollStage.tsx           # DOM-шари 8-крокової скрол-сцени (#stage)
│   │   ├── ScrollCue.tsx                # Індикатор прокрутки та кнопка замовлення на старті
│   │   ├── ProductionRibbon.tsx         # Секція #production: нескінченна стрічка (3 копії), етапи 01–07 (8 кадрів), відео через IntersectionObserver
│   │   ├── ReviewsSection.tsx           # Секція #reviews: список відгуків, форма (1 відгук), pluralization, 409/429 UI
│   │   ├── EditorialSections.tsx        # Секції #catalog, #delivery, #storage, #reviews, #faq, #contacts (футер) + картка товару
│   │   └── OrderDrawer.tsx              # Висувний кошик і форма замовлення (focus trap, Escape reset, POST /api/orders)
│   ├── data/
│   │   ├── catalog.ts                   # Джерело правди для товарів, варіантів, цін і типів кошика
│   │   ├── reviews.ts                   # Типи Review та початкові seed-відгуки INITIAL_REVIEWS
│   │   └── sprites.manifest.ts          # АВТОГЕНЕРОВАНИЙ маніфест спрайтів (не редагувати вручну)
│   └── lib/
│       ├── http.ts                      # readJsonWithLimit(), getClientFingerprint() (HMAC), BoundedRateLimiter
│       ├── order.ts                     # parseOrder() (перерахунок цін із каталогу, санітизація) та formatOrderMessage()
│       ├── review.ts                    # parseReview(), buildReviewRecord(), formatReviewMessage()
│       ├── supabase/
│       │   ├── server.ts                # getSupabasePublicClient() (RLS) і getSupabaseAdminClient() (server-only)
│       │   └── database.types.ts        # Типи таблиць orders, order_items, reviews
│       └── scrollytelling/
│           ├── types.ts                 # Типи шарів (LayerId, KeyframeTuple, FrameMetrics, StateTable), NSTATES = 8
│           ├── keyframes.ts             # Метрики desktop (1440×900) / portrait (390×844) і таблиця кадрів buildStates()
│           ├── interpolator.ts          # renderFrame(): інтерполяція позицій, масштабів, opacity та тіней
│           └── useScrollStage.ts        # Lenis, rAF-цикл, snap-доведення, клавіатура, touch, resize
├── supabase/
│   └── migrations/0001_init.sql         # Довідкова SQL-схема (orders, order_items, reviews, trigger, RLS)
├── tests/
│   ├── order.test.ts                    # Тести parseOrder(), санітизації, formatOrderMessage() і POST /api/orders
│   ├── review.test.ts                   # Тести parseReview() та GET/POST /api/reviews (cookie, IP cooldown, ліміти)
│   └── telegram-webhook.test.ts         # Тести POST /api/telegram/webhook (auth, spoofed line, missing order)
├── scripts/
│   ├── prepare-sprites.ts               # Генерація public/sprites/*.webp і src/data/sprites.manifest.ts
│   ├── telegram-chat-id.mjs             # Утиліта отримання TELEGRAM_CHAT_ID через getUpdates
│   └── harness-check.mjs                # Зарезервований скрипт перевірок
├── public/
│   ├── sprites/                         # 13 .webp спрайтів (field, drop, funnel, bottle, cap, plinth_*, i_*)
│   └── media/clips/                     # Відео/постери: seeds, mill, matting, heat, press, bottle, pouringOil.mp4; фото bottle0.5.jpeg, bottle1.jpeg, bottle2.jpeg, product-1.webp, product-2.webp, makuha.webp / makuha.jpg
├── assets/                              # Вихідні растрові файли для prepare-sprites.ts
├── source/video.mp4                     # Вихідне відео для нарізки кліпів
├── index.html                           # Legacy HTML-прототип із ранніх етапів (не використовується Next.js)
├── .env.example                         # Шаблон змінних середовища (реальні секрети — лише в .env / .env.local)
├── next.config.ts                       # images.unoptimized = true + security headers
├── postcss.config.mjs                   # @tailwindcss/postcss
├── tsconfig.json                        # Strict TS + path alias @/*
└── package.json                         # dev, build, start, lint, test, harness, prepare-sprites
```

---

## 4. Каталог товарів (`src/data/catalog.ts`)

| `productId` | Назва | `variantId` | Варіант | Ціна | Примітка / бейдж / зображення |
| --- | --- | --- | --- | --- | --- |
| `flax-oil` | Лляна олія | `250ml` | 250 мл | 150 ₴ | На пробу · Хіт продажів · `/media/clips/bottle2.jpeg` |
| `flax-oil` | Лляна олія | `500ml` | 500 мл | 280 ₴ | Сімейний формат · `/media/clips/bottle0.5.jpeg` |
| `flax-oil` | Лляна олія | `1l` | 1 л | 500 ₴ | Вигідний об’єм · Вигідна ціна · `/media/clips/bottle1.jpeg` |
| `flax-cake` | Свіжа лляна макуха | `7-10kg` | 7–10 кг | 100 ₴ | `/media/clips/makuha.webp` |

---

## 5. Потоки даних та API

```text
OrderDrawer.tsx (клієнтська валідація + POST /api/orders)
  → src/app/api/orders/route.ts
      → rate limit (5 замовлень / 10 хв на HMAC-хеш IP → 429 + Retry-After)
      → readJsonWithLimit(16_384 байт → 413 / 400)
      → parseOrder() у src/lib/order.ts (ціни ЗАВЖДИ беруться з catalog.ts, не з клієнта)
      → генерація orderNumber формату LL-<base36_6><hex_4>
      → formatOrderMessage() (plain text без parse_mode)
      → Telegram sendMessage з inline_keyboard [Схвалено | Відхилено]
      → best-effort запис у Supabase (orders + order_items із rollback при помилці)
  ← { orderNumber, total }  (або HTTP 400 / 413 / 429 / 502 / 503)

ReviewsSection.tsx (GET /api/reviews, POST /api/reviews)
  → GET /api/reviews: тільки публічний RLS-клієнт (getSupabasePublicClient()), is_published = true, limit 50
  → POST /api/reviews:
      → cookie llineom_reviewed=1 або IP-кулдаун (1 відгук / 24 год → 409 already_submitted)
      → readJsonWithLimit(16_384 байт → 413 / 400)
      → parseReview() у src/lib/review.ts
      → запис у Supabase (502 storage_failed при помилці БД) або buildReviewRecord() якщо Supabase не налаштовано
      → best-effort Telegram сповіщення (plain text)
      → HttpOnly / SameSite=Lax / Secure (у prod) cookie llineom_reviewed=1
  ← 201 { review }  (або HTTP 400 / 409 / 413 / 502)

Telegram Bot callback_query
  → POST /api/telegram/webhook (src/app/api/telegram/webhook/route.ts)
      → fail-closed перевірка TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID та TELEGRAM_WEBHOOK_SECRET (503)
      → timingSafeEqual для x-telegram-bot-api-secret-token (401)
      → readJsonWithLimit(65_536 байт → 413; некоректний JSON → 200 { ok: true })
      → перевірка chat.id і шаблону /^(approve|reject):(LL-[A-Z0-9]+)$/
      → атомарний update status='pending' → 'approved'|'rejected' у Supabase (із перевіркою idempotency та warning при відсутньому order_number)
      → editMessageText (заміна лише фінального рядка /\nСтатус: Очікує підтвердження$/) + answerCallbackQuery
```

> **Примітка щодо rate limit:** in-memory лімітер у `src/lib/http.ts` обмежений 5 000 ключами з TTL і працює в межах одного інстансу (на serverless скидається при холодному старті).

### Змінні середовища (`.env.example`)
- `TELEGRAM_BOT_TOKEN` — токен бота Telegram (обов’язково для замовлень і webhook).
- `TELEGRAM_CHAT_ID` — ID дозволеного чату отримувача (пошук: `node --env-file=.env.local scripts/telegram-chat-id.mjs`).
- `TELEGRAM_WEBHOOK_SECRET` — **обов’язковий** секрет заголовка `x-telegram-bot-api-secret-token` (fail-closed `503`, якщо відсутній).
- `NEXT_PUBLIC_SUPABASE_URL` — URL проєкту Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — публічний ключ (RLS) для `GET /api/reviews`.
- `SUPABASE_SECRET_KEY` — серверний ключ (або legacy `SUPABASE_SERVICE_ROLE_KEY`), лише для Route Handlers.
- `RATE_LIMIT_SECRET` — опціональний HMAC-секрет для хешування IP у лімітері (інакше випадковий ключ на процес).

---

## 6. Ключові правила, безпека та інваріанти

1. **Автогенерований файл:** не редагувати `src/data/sprites.manifest.ts` вручну — змінювати `scripts/prepare-sprites.ts` і запускати `npm run prepare-sprites`.
2. **Доменне правило:** наша лляна олія — **гарячого віджиму** (а не холодного).
3. **Безпека замовлень, відгуків і секретів:**
   - Ціни та назви товарів у замовленні беруться **виключно** з `CATALOG_PRODUCTS` на сервері (`parseOrder`).
   - Повідомлення в Telegram надсилаються як plain text **без** `parse_mode`; керуючі та BiDi-символи вирізаються, а переноси рядків схлопуються.
   - У `catch` не логувати повний об’єкт помилки, URL запиту чи токени — лише `error.name` (або `error.code` для Supabase).
   - `GET /api/reviews` використовує виключно публічний RLS-клієнт (`getSupabasePublicClient()`).
   - Ніколи не читати й не комітити реальний `.env` / `.env.local`; для документації орієнтуватись лише на `.env.example`.
4. **Скрол і продуктивність:**
   - Анімації `#stage` використовують лише композитні властивості (`transform: translate3d(...)`, `opacity`).
   - `OrderDrawer` блокує scroll на `html`/`body` ізольовано від Lenis, тримає focus trap і скидає стан по `Escape`.
   - Обов’язкова підтримка `prefers-reduced-motion: reduce` (`useScrollStage`, `ProductionRibbon`, CSS).
5. **Візуальна система (`src/app/globals.css`):**
   - Єдиний шрифт: `Forum`.
   - Основні CSS-змінні: `--ink: #421e12`, `--ink-muted: #5c3322`, `--head: #c8653f`, `--oil-gold: #8c520c`, `--oil-gold-bright: #dca044`, `--paper: #f8efe5`, `--paper-warm: #f2e1cf`, `--paper-deep: #ead2ba`, `--espresso: #230e07`, `--white: #fff8f0`.
6. **HTTP-заголовки (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

---

## 7. Секції сторінки та навігація

1. `#stage` (`OilScrollStage`) — 8-крокова інтерактивна скрол-сцена (`0..7`).
2. `#production` (`ProductionRibbon`) — горизонтальна безшовна стрічка виробництва (`01–07`, 8 кадрів) із кнопкою паузи/запуску.
3. `#catalog` (`EditorialSections`) — картки товарів, вибір фасування, кількість і додавання в кошик.
4. `#delivery` (`EditorialSections`) — умови доставки.
5. `#storage` (`EditorialSections`) — рекомендації щодо зберігання.
6. `#reviews` (`ReviewsSection`) — відгуки покупців та форма (1 відгук).
7. `#faq` (`EditorialSections`) — часті запитання.
8. `#contacts` (`EditorialSections`) — футер із контактами (`+38 (098) 673-25-62`, `svtm1234567@gmail.com`).

Пункти навігації у `FloatingHeader`: **Виробництво** (`#production`), **Каталог** (`#catalog`), **Відгуки** (`#reviews`), **Контакти** (`#contacts`) + кнопка **Замовити (N)**.

---

## 8. Команди

```bash
npm run dev              # локальна розробка (Next.js)
npm run build            # продакшн-збірка
npm run start            # запуск продакшн-сервера
npm run lint             # перевірка ESLint (потрібне налаштування eslint config)
npm test                 # модульні й route-тести (node --import tsx --test tests/*.test.ts)
npm run harness          # запуск scripts/harness-check.mjs
npm run prepare-sprites  # перегенерація public/sprites/*.webp і sprites.manifest.ts
node --env-file=.env.local scripts/telegram-chat-id.mjs  # пошук TELEGRAM_CHAT_ID
```

---

## 9. Відомі прогалини та найближчі задачі (To-Do)

1. **Міграція Supabase:** файл `supabase/migrations/0001_init.sql` створено як довідковий артефакт — перевірити відповідність і застосувати до реального проєкту Supabase (зокрема RLS та `default false` для `reviews.is_published`).
2. **ESLint:** додати flat-конфіг ESLint і перевести `npm run lint` зі старого `next lint` на неінтерактивний запуск.
3. **Посилання на соцмережі:** у `src/components/EditorialSections.tsx` (`#contacts`) замінити загальні URL `https://t.me` та `https://instagram.com` на реальні профілі.
4. **Персистентність кошика:** `src/app/page.tsx` зараз ініціалізує `cart` порожнім масивом `[]` без збереження в `localStorage`.
5. **Атомарність замовлень і глобальний ліміт:** за потреби перевести подвійний insert (`orders` + `order_items`) у SQL RPC, а rate limit — у Redis або індексовану колонку Supabase.
6. **Legacy-файли та SEO:** перевірити кореневий `index.html`, додати favicon і `metadata.openGraph` у `src/app/layout.tsx`.

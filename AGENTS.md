# AGENTS.md — Llineom Oil

Перед початком будь-якої задачі прочитай [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) — це актуальна карта архітектури, API, каталогу та обмежень проєкту.

## Основні правила

- **Джерело правди:** ціни й варіанти товарів живуть лише в `src/data/catalog.ts`; сервер завжди перераховує суму через `parseOrder()` у `src/lib/order.ts`.
- **Автогенеровані файли:** не редагуй `src/data/sprites.manifest.ts` вручну — оновлюй через `npm run prepare-sprites`.
- **Секрети:** не читай, не виводь і не коміть `.env` / `.env.local`; для орієнтиру використовуй `.env.example`. У помилках Telegram-запитів логуй лише `error.name`.
- **UI та анімації:** зберігай шрифт `Forum` і палітру з `src/app/globals.css`, українську мову інтерфейсу (`lang="uk"`), підтримку `prefers-reduced-motion: reduce` і лише композитні властивості (`transform`, `opacity`) для `#stage`.
- **Доменне правило:** наша лляна олія — **гарячого віджиму** (а не холодного); не змінюй це формулювання в копірайті (`src/data/`, компоненти, метадані).
- **Перевірка змін:** після правок коду запускай `npm run lint` або `npm run build`, коли це доречно.

## Ролі агентів

- **architect**, **security**, **reviewer** (`.agent/architect.md`, `.agent/security.md`, `.agent/reviewer.md`): `READ-ONLY — do not edit files.`
- **frontend** (`.agent/frontend.md`): єдина роль, яка може редагувати файли.

## Harness Rules (No Trust Without Proof)
- Never claim a task is done without pasting actual command outputs (exit code 0) from this session.
- Explicitly report:
  1. Changed files (`git status --short`).
  2. Verification commands run (`npx tsc --noEmit`, `npm run lint`, `npm run build`, tests if present).
  3. Any check NOT executed and why.
- Forbidden shortcuts: deleting tests to make suite pass, adding placeholder stubs/mocks in production paths, disabling lint/TS rules without explicit approval.
- Cross-check rule: implementation agent cannot self-approve security or order/payment/webhook logic.
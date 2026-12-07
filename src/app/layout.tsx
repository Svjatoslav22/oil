import type { Metadata, Viewport } from 'next';
import { Forum } from 'next/font/google';
import './globals.css';

const forum = Forum({
  subsets: ['cyrillic', 'latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-forum',
});

export const metadata: Metadata = {
  title: 'Llineom Oil — Крафтова лляна олія',
  description:
    'Крафтова лляна олія холодного віджиму з насіння золотого та темного льону. Свіжий віджим під замовлення, доставка Новою Поштою по Україні.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" className={forum.variable}>
      <body>{children}</body>
    </html>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';

interface FloatingHeaderProps {
  onNavigateSection: (sectionId: string) => void;
  onNavigateTop: () => void;
  onOpenOrder: () => void;
  cartCount: number;
}

const NAV_LINKS = [
  { id: 'production', label: 'Виробництво' },
  { id: 'catalog', label: 'Каталог' },
  { id: 'reviews', label: 'Відгуки' },
  { id: 'contacts', label: 'Контакти' },
] as const;

export function FloatingHeader({
  onNavigateSection,
  onNavigateTop,
  onOpenOrder,
  cartCount,
}: FloatingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (navRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    };

    const handleScroll = () => {
      setMenuOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('click', handleDocumentClick);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleDocumentClick);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <>
      <nav id="nav" ref={navRef}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
            onNavigateTop();
          }}
        >
          Llineom Oil
        </a>

        <div className="links">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => handleLinkClick(e, link.id)}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="nav-cta"
            onClick={() => {
              setMenuOpen(false);
              onOpenOrder();
            }}
          >
            {cartCount > 0 ? `Замовити (${cartCount})` : 'Замовити'}
          </button>
          <button
            id="menuToggle"
            type="button"
            className={menuOpen ? 'open' : undefined}
            aria-label="Меню"
            aria-expanded={menuOpen}
            aria-controls="mobileMenu"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
          >
            <span />
            <span />
          </button>
        </div>
      </nav>

      <div
        id="mobileMenu"
        ref={menuRef}
        className={menuOpen ? 'open' : undefined}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        {NAV_LINKS.map((link, idx) => (
          <div key={link.id}>
            {idx > 0 && <span className="m-div" />}
            <a
              href={`#${link.id}`}
              tabIndex={menuOpen ? undefined : -1}
              onClick={(e) => handleLinkClick(e, link.id)}
            >
              {link.label}
            </a>
          </div>
        ))}
      </div>
    </>
  );
}

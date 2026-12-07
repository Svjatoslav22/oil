'use client';

import { useCallback, useState } from 'react';
import { EditorialSections } from '@/components/EditorialSections';
import { FloatingHeader } from '@/components/FloatingHeader';
import { OilScrollStage } from '@/components/OilScrollStage';
import { OrderDrawer } from '@/components/OrderDrawer';
import { ScrollCue } from '@/components/ScrollCue';
import {
  CATALOG_PRODUCTS,
  type CartItem,
  type CatalogProduct,
  type ProductVariant,
} from '@/data/catalog';
import { useScrollStage } from '@/lib/scrollytelling/useScrollStage';

export default function HomePage() {
  const controller = useScrollStage();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([
    {
      productId: CATALOG_PRODUCTS[0].id,
      variantId: CATALOG_PRODUCTS[0].variants[0].id,
      name: CATALOG_PRODUCTS[0].name,
      variantLabel: CATALOG_PRODUCTS[0].variants[0].label,
      price: CATALOG_PRODUCTS[0].variants[0].price,
      quantity: 1,
    },
  ]);

  const handleAddToCart = useCallback(
    (product: CatalogProduct, variant: ProductVariant, quantity: number) => {
      setCart((prev) => {
        const existing = prev.find(
          (item) => item.productId === product.id && item.variantId === variant.id,
        );
        if (existing) {
          return prev.map((item) =>
            item.productId === product.id && item.variantId === variant.id
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantId: variant.id,
            name: product.name,
            variantLabel: variant.label,
            price: variant.price,
            quantity,
          },
        ];
      });
      setDrawerOpen(true);
    },
    [],
  );

  const handleUpdateQty = useCallback((productId: string, variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId)),
    );
  }, []);

  const handleQuickAddDefault = useCallback(() => {
    const prod = CATALOG_PRODUCTS[0];
    handleAddToCart(prod, prod.variants[0], 1);
  }, [handleAddToCart]);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <FloatingHeader
        onNavigateSection={controller.scrollToSection}
        onNavigateTop={() => controller.goTo(0)}
        onOpenOrder={() => setDrawerOpen(true)}
        cartCount={cartCount}
      />

      <OilScrollStage controller={controller} onOpenOrder={() => setDrawerOpen(true)} />
      <ScrollCue cueInnerRef={controller.cueInnerRef} />

      <EditorialSections
        onAddToCart={handleAddToCart}
        onOpenOrder={() => setDrawerOpen(true)}
      />

      <OrderDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onQuickAddDefault={handleQuickAddDefault}
        onClearCart={handleClearCart}
      />
    </>
  );
}

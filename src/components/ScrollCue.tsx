'use client';

import { CATALOG_PRODUCTS } from '@/data/catalog';

interface ScrollCueProps {
  cueInnerRef: React.RefObject<HTMLDivElement | null>;
  onOrder: () => void;
}

const MIN_OIL_PRICE = Math.min(...CATALOG_PRODUCTS[0].variants.map((v) => v.price));

export function ScrollCue({ cueInnerRef, onOrder }: ScrollCueProps) {
  return (
    <div id="scrollCue">
      <div id="scrollCueInner" ref={cueInnerRef}>
        <button id="heroOrder" type="button" onClick={onOrder}>
          ЗАМОВИТИ · ВІД {MIN_OIL_PRICE} ₴
        </button>
        <span>ГОРТАЙТЕ ВНИЗ</span>
        <i />
      </div>
    </div>
  );
}

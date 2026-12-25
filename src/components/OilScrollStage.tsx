'use client';

import { SPRITES } from '@/data/sprites.manifest';
import type { ScrollStageController } from '@/lib/scrollytelling/useScrollStage';
import { INGREDIENTS, type IngredientName } from '@/lib/scrollytelling/types';

interface OilScrollStageProps {
  controller: ScrollStageController;
  onOpenOrder: () => void;
}

const INGREDIENT_LABELS: Record<IngredientName, string> = {
  gold: 'Золотий льон',
  dark: 'Темний льон',
  ground: 'Мелений льон',
  flower: 'Квітка льону',
  cake: 'Макуха',
  omega: 'Омега-3',
};

export function OilScrollStage({ controller, onOpenOrder }: OilScrollStageProps) {
  const { trackRef, stageRef, ctaSubRef, ctaLinkRef, glowRef, registerLayer } = controller;

  return (
    <>
      <div id="track" ref={trackRef} />
      <div id="stage" ref={stageRef}>
        <div id="bgSky" className="bg" />
        <div id="bgField" className="bg" ref={registerLayer('bgField')} />
        <div id="bgProd" className="bg" ref={registerLayer('bgProd')} />

        <h1 id="headline" className="tx" ref={registerLayer('headline')}>
          <span>ЛЛЯНА</span>
          <span>ОЛІЯ</span>
        </h1>
        <div id="bigword" className="tx" ref={registerLayer('bigword')}>
          ОЛІЯ
        </div>
        <div id="mark" className="tx" ref={registerLayer('mark')}>
          Llineom Oil
        </div>
        <div id="ctaBlock" ref={registerLayer('ctaBlock')}>
          <span id="ctaSub" ref={ctaSubRef}>
            Крафтова лляна олія · гарячий віджим
          </span>
          <a
            href="#order"
            ref={ctaLinkRef}
            onClick={(e) => {
              e.preventDefault();
              onOpenOrder();
            }}
          >
            Замовити олію
          </a>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="field"
          ref={registerLayer('field')}
          src={SPRITES.field.src}
          width={SPRITES.field.nw}
          height={SPRITES.field.nh}
          alt=""
          draggable={false}
          fetchPriority="high"
        />
        <div id="horizonBand" ref={registerLayer('horizonBand')} />
        <div id="scrim" ref={registerLayer('scrim')} />

        {INGREDIENTS.map((name) => {
          const sprite = SPRITES[`i_${name}`];
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`i_${name}`}
              id={`i_${name}`}
              className="ing"
              ref={registerLayer(`i_${name}`)}
              src={sprite.src}
              width={sprite.nw}
              height={sprite.nh}
              alt=""
              draggable={false}
            />
          );
        })}

        {INGREDIENTS.map((name) => (
          <div key={`t_${name}`} id={`t_${name}`} className="tx lbl" ref={registerLayer(`t_${name}`)}>
            {INGREDIENT_LABELS[name]}
          </div>
        ))}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="drop"
          decoding="async"
          ref={registerLayer('drop')}
          src={SPRITES.drop.src}
          width={SPRITES.drop.nw}
          height={SPRITES.drop.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="funnel"
          decoding="async"
          ref={registerLayer('funnel')}
          src={SPRITES.funnel.src}
          width={SPRITES.funnel.nw}
          height={SPRITES.funnel.nh}
          alt=""
          draggable={false}
        />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="p_l"
          decoding="async"
          ref={registerLayer('p_l')}
          src={SPRITES.plinth_tall.src}
          width={SPRITES.plinth_tall.nw}
          height={SPRITES.plinth_tall.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="p_r"
          decoding="async"
          ref={registerLayer('p_r')}
          src={SPRITES.plinth_tall.src}
          width={SPRITES.plinth_tall.nw}
          height={SPRITES.plinth_tall.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="p_m"
          decoding="async"
          ref={registerLayer('p_m')}
          src={SPRITES.plinth_short.src}
          width={SPRITES.plinth_short.nw}
          height={SPRITES.plinth_short.nh}
          alt=""
          draggable={false}
        />

        <div id="sh_l" className="sh" ref={registerLayer('sh_l')} />
        <div id="sh_r" className="sh" ref={registerLayer('sh_r')} />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="bot_l"
          decoding="async"
          ref={registerLayer('bot_l')}
          src={SPRITES.bottle.src}
          width={SPRITES.bottle.nw}
          height={SPRITES.bottle.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="bot_r"
          decoding="async"
          ref={registerLayer('bot_r')}
          src={SPRITES.bottle.src}
          width={SPRITES.bottle.nw}
          height={SPRITES.bottle.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="cap_l"
          decoding="async"
          ref={registerLayer('cap_l')}
          src={SPRITES.cap.src}
          width={SPRITES.cap.nw}
          height={SPRITES.cap.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="cap_r"
          decoding="async"
          ref={registerLayer('cap_r')}
          src={SPRITES.cap.src}
          width={SPRITES.cap.nw}
          height={SPRITES.cap.nh}
          alt=""
          draggable={false}
        />

        <div id="sh_m" className="sh" ref={registerLayer('sh_m')} />
        <div id="bot_glow" className="bottle-glow" ref={glowRef} />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="bot_m"
          decoding="async"
          ref={registerLayer('bot_m')}
          src={SPRITES.bottle.src}
          width={SPRITES.bottle.nw}
          height={SPRITES.bottle.nh}
          alt=""
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="cap_m"
          decoding="async"
          ref={registerLayer('cap_m')}
          src={SPRITES.cap.src}
          width={SPRITES.cap.nw}
          height={SPRITES.cap.nh}
          alt=""
          draggable={false}
        />
      </div>
    </>
  );
}

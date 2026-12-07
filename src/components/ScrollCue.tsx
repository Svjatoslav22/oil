'use client';

interface ScrollCueProps {
  cueInnerRef: React.RefObject<HTMLDivElement | null>;
}

export function ScrollCue({ cueInnerRef }: ScrollCueProps) {
  return (
    <div id="scrollCue">
      <div id="scrollCueInner" ref={cueInnerRef}>
        <span>ГОРТАЙТЕ ВНИЗ</span>
        <i />
      </div>
    </div>
  );
}

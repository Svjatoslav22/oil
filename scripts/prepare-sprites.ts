import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets');
const OUT_SPRITES_DIR = path.join(ROOT, 'public', 'sprites');
const OUT_MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'sprites.manifest.ts');

const REMOTE_FUNNEL_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261124_025837_8a2d9b71-23b2-4369-b282-6a9fc7da56df.png&w=1440&q=85';
const REMOTE_PLINTH_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261124_030106_c6bd583e-b8e6-415e-97de-f03e46986ba5.png&w=2048&q=85';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface RawImage {
  data: Uint8Array;
  width: number;
  height: number;
}

type ShadowFix = false | true | 'ing';

async function fetchBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function keyWhite(input: Buffer | string, maxW: number, shadowFix: ShadowFix): Promise<RawImage> {
  const { data, info } = await sharp(input)
    .resize({ width: maxW, withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const p = new Uint8Array(data);
  const w = info.width;
  const h = info.height;

  let bMin = 1e9;
  let bMax = -1;
  if (shadowFix === true) {
    const ry = Math.floor(h * 0.75);
    for (let xx = 0; xx < w; xx++) {
      const q = (ry * w + xx) * 4;
      if (p[q] - p[q + 2] > 35) {
        if (xx < bMin) bMin = xx;
        if (xx > bMax) bMax = xx;
      }
    }
  }

  const bottomCut = w * Math.floor(h * 0.85);
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i];
    const g = p[i + 1];
    const b = p[i + 2];
    const m = Math.max(255 - r, 255 - g, 255 - b);
    const a = clamp((m - 14) / 46, 0, 1);
    if (a > 0 && a < 1) {
      p[i] = Math.round(clamp(255 - (255 - r) / a, 0, 255));
      p[i + 1] = Math.round(clamp(255 - (255 - g) / a, 0, 255));
      p[i + 2] = Math.round(clamp(255 - (255 - b) / a, 0, 255));
    }
    p[i + 3] = Math.round(a * 255);

    if (shadowFix === 'ing') {
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if (mx - mn < 18 && (r + g + b) / 3 > 205) {
        p[i + 3] = 0;
      }
    } else if (shadowFix === true && i / 4 >= bottomCut) {
      const xx = (i / 4) % w;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if (bMax < 0 || xx < bMin - 4 || xx > bMax + 4 || (mx - mn < 30 && (r + g + b) / 3 > 150)) {
        p[i + 3] = 0;
      }
    }
  }

  return { data: p, width: w, height: h };
}

async function trimImage(img: RawImage, maxW: number): Promise<RawImage> {
  const { data, width, height } = img;
  let minX = 1e9;
  let minY = 1e9;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const left = maxX >= 0 ? minX : 0;
  const top = maxX >= 0 ? minY : 0;
  const w = maxX >= 0 ? maxX - minX + 1 : width;
  const h = maxX >= 0 ? maxY - minY + 1 : height;

  const { data: outData, info } = await sharp(Buffer.from(data), {
    raw: { width, height, channels: 4 },
  })
    .extract({ left, top, width: w, height: h })
    .resize({ width: maxW, withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return { data: new Uint8Array(outData), width: info.width, height: info.height };
}

function measureNeck(img: RawImage): { neckC: number; neckW: number; bodyC: number } {
  let neckC = 0.62;
  let neckW = 0.22;
  let bodyC = 0.55;

  const { data, width: bw, height: bh } = img;
  const rows = Math.max(1, Math.floor(bh * 0.08));

  let mn = 1e9;
  let mx = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < bw; x++) {
      if (data[(y * bw + x) * 4 + 3] > 25) {
        if (x < mn) mn = x;
        if (x > mx) mx = x;
      }
    }
  }
  if (mx > mn) {
    neckC = (mn + mx) / 2 / bw;
    neckW = (mx - mn) / bw;
  }

  const ry = Math.floor(bh * 0.75);
  let a = 1e9;
  let b = -1;
  for (let x = 0; x < bw; x++) {
    const idx = (ry * bw + x) * 4;
    if (data[idx + 3] > 25 && data[idx] - data[idx + 2] > 35) {
      if (x < a) a = x;
      if (x > b) b = x;
    }
  }
  if (b > a) {
    bodyC = (a + b) / 2 / bw;
  }

  return { neckC, neckW, bodyC };
}

function measurePlinthTop(img: RawImage): number {
  const { data, width, height } = img;
  for (let y = 0; y < height; y++) {
    let n = 0;
    for (let xx = 0; xx < width; xx++) {
      if (data[(y * width + xx) * 4 + 3] > 60) n++;
    }
    if (n > width * 0.15) return y / height;
  }
  return 0;
}

async function saveWebp(name: string, img: RawImage): Promise<{ src: string; nw: number; nh: number }> {
  const filename = `${name}.webp`;
  const outPath = path.join(OUT_SPRITES_DIR, filename);
  await sharp(Buffer.from(img.data), {
    raw: { width: img.width, height: img.height, channels: 4 },
  })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(outPath);

  console.log(`  ✓ ${filename} (${img.width}x${img.height})`);
  return { src: `/sprites/${filename}`, nw: img.width, nh: img.height };
}

async function main() {
  console.log('Preparing Llineom Oil sprites...');
  await fs.mkdir(OUT_SPRITES_DIR, { recursive: true });
  await fs.mkdir(path.dirname(OUT_MANIFEST_PATH), { recursive: true });

  const sprites: Record<string, { src: string; nw: number; nh: number }> = {};

  // 1. Field background (no alpha keying, maxW 1920)
  {
    const fieldPath = path.join(ASSETS_DIR, 'flax_field_16x9.jpg');
    const { data, info } = await sharp(fieldPath)
      .resize({ width: 1920, withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    sprites.field = await saveWebp('field', {
      data: new Uint8Array(data),
      width: info.width,
      height: info.height,
    });
  }

  // 2. Ingredients ('ing' shadow cleanup, 1400 -> trim 700)
  const ingredients: Array<[string, string]> = [
    ['i_gold', 'Gemini_Generated_Image_rivvpvrivvpvrivv.jpg'],
    ['i_dark', 'Gemini_Generated_Image_u7xu8nu7xu8nu7xu.jpg'],
    ['i_ground', 'Gemini_Generated_Image_bqegv0bqegv0bqeg.jpg'],
    ['i_flower', 'Gemini_Generated_Image_4p8taa4p8taa4p8t.jpg'],
    ['i_cake', 'Gemini_Generated_Image_2fycgn2fycgn2fyc.jpg'],
    ['i_omega', 'Gemini_Generated_Image_80tf9a80tf9a80tf.jpg'],
  ];

  for (const [key, filename] of ingredients) {
    const keyed = await keyWhite(path.join(ASSETS_DIR, filename), 1400, 'ing');
    const trimmed = await trimImage(keyed, 700);
    sprites[key] = await saveWebp(key, trimmed);
  }

  // 3. Drop (1400 -> trim 500)
  {
    const keyed = await keyWhite(path.join(ASSETS_DIR, 'Gemini_Generated_Image_z38fbbz38fb.jpg'), 1400, false);
    const trimmed = await trimImage(keyed, 500);
    sprites.drop = await saveWebp('drop', trimmed);
  }

  // 4. Bottle (1400, bottom-15% shadow fix -> trim 700, measureNeck)
  let neckC = 0.62;
  let neckW = 0.22;
  let bodyC = 0.55;
  {
    const keyed = await keyWhite(path.join(ASSETS_DIR, 'Gemini_Generated_Image_92slob92slob92sl.jpg'), 1400, true);
    const trimmed = await trimImage(keyed, 700);
    const metrics = measureNeck(trimmed);
    neckC = metrics.neckC;
    neckW = metrics.neckW;
    bodyC = metrics.bodyC;
    sprites.bottle = await saveWebp('bottle', trimmed);
  }

  // 5. Cap (1200 -> trim 500)
  {
    const keyed = await keyWhite(path.join(ASSETS_DIR, 'Gemini_Generated_Image_zb7f0lzb7f0lzb7f.jpg'), 1200, false);
    const trimmed = await trimImage(keyed, 500);
    sprites.cap = await saveWebp('cap', trimmed);
  }

  // 6. Remote Funnel (2880-scale crop + background-colour chroma key)
  {
    console.log('  ↓ Downloading funnel sprite...');
    const buf = await fetchBuffer(REMOTE_FUNNEL_URL);
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const k = info.width / 2880;
    const cx = Math.round(622 * k);
    const cy = Math.round(184 * k);
    const cw = Math.round(1636 * k);
    const ch = Math.round(2578 * k);

    // Sample 24x24 patch at (4*k, 4*k)
    const sx = Math.round(4 * k);
    const sy = Math.round(4 * k);
    let br = 0;
    let bg = 0;
    let bb = 0;
    let count = 0;
    for (let y = sy; y < Math.min(info.height, sy + 24); y++) {
      for (let x = sx; x < Math.min(info.width, sx + 24); x++) {
        const idx = (y * info.width + x) * 4;
        br += data[idx];
        bg += data[idx + 1];
        bb += data[idx + 2];
        count++;
      }
    }
    br /= count;
    bg /= count;
    bb /= count;

    const out = new Uint8Array(cw * ch * 4);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const srcIdx = ((cy + y) * info.width + (cx + x)) * 4;
        const dstIdx = (y * cw + x) * 4;
        const r = data[srcIdx];
        const g = data[srcIdx + 1];
        const b = data[srcIdx + 2];
        const dist = Math.hypot(r - br, g - bg, b - bb);
        const a = clamp((dist - 5) / 70, 0, 1);
        if (a < 1 && a > 0) {
          out[dstIdx] = Math.round(clamp(br + (r - br) / a, 0, 255));
          out[dstIdx + 1] = Math.round(clamp(bg + (g - bg) / a, 0, 255));
          out[dstIdx + 2] = Math.round(clamp(bb + (b - bb) / a, 0, 255));
        } else if (a === 0) {
          out[dstIdx] = Math.round(br);
          out[dstIdx + 1] = Math.round(bg);
          out[dstIdx + 2] = Math.round(bb);
        } else {
          out[dstIdx] = r;
          out[dstIdx + 1] = g;
          out[dstIdx + 2] = b;
        }
        out[dstIdx + 3] = Math.round(a * 255);
      }
    }

    sprites.funnel = await saveWebp('funnel', { data: out, width: cw, height: ch });
  }

  // 7. Remote Plinths sprite sheet (crop tall & short, measure padTall & padShort)
  let padTall = 0;
  let padShort = 0;
  {
    console.log('  ↓ Downloading plinth sprite sheet...');
    const buf = await fetchBuffer(REMOTE_PLINTH_URL);
    const meta = await sharp(buf).metadata();
    const sheetW = meta.width ?? 2048;
    const k = sheetW / 2048;

    const cropPlinth = async (rx: number, ry: number, rw: number, rh: number): Promise<RawImage> => {
      const { data, info } = await sharp(buf)
        .extract({
          left: Math.round(rx * k),
          top: Math.round(ry * k),
          width: Math.round(rw * k),
          height: Math.round(rh * k),
        })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data: new Uint8Array(data), width: info.width, height: info.height };
    };

    const shortImg = await cropPlinth(87, 1556, 537, 280);
    const tallImg = await cropPlinth(1449, 1355, 502, 480);

    padShort = measurePlinthTop(shortImg);
    padTall = measurePlinthTop(tallImg);

    sprites.plinth_tall = await saveWebp('plinth_tall', tallImg);
    sprites.plinth_short = await saveWebp('plinth_short', shortImg);
  }

  const manifestSource = `// Auto-generated by scripts/prepare-sprites.ts — do not edit manually.

export interface SpriteEntry {
  readonly src: string;
  readonly nw: number;
  readonly nh: number;
}

export const SPRITES = ${JSON.stringify(sprites, null, 2)} as const satisfies Record<string, SpriteEntry>;

export type SpriteKey = keyof typeof SPRITES;

export interface SpriteMetrics {
  readonly neckC: number;
  readonly neckW: number;
  readonly bodyC: number;
  readonly padTall: number;
  readonly padShort: number;
}

export const SPRITE_METRICS: SpriteMetrics = {
  neckC: ${Number(neckC.toFixed(6))},
  neckW: ${Number(neckW.toFixed(6))},
  bodyC: ${Number(bodyC.toFixed(6))},
  padTall: ${Number(padTall.toFixed(6))},
  padShort: ${Number(padShort.toFixed(6))},
};
`;

  await fs.writeFile(OUT_MANIFEST_PATH, manifestSource, 'utf8');
  console.log(`  ✓ Generated ${path.relative(ROOT, OUT_MANIFEST_PATH)}`);
  console.log('Done! Metrics:', { neckC, neckW, bodyC, padTall, padShort });
}

main().catch((err) => {
  console.error('Error preparing sprites:', err);
  process.exit(1);
});

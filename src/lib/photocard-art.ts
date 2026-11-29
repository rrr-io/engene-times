/**
 * Photocard artwork shared by the binder (SVG/HTML) and the 3D viewer (canvas):
 * the MAMA 2026 night-sky back and the photo front, drawn at print size.
 *
 * Card size: 880 × 1360 px (55 × 85 mm at 16 px/mm), the size of the photos.
 */

export const CARD_W = 880;
export const CARD_H = 1360;
export const CARD_RADIUS = 44;

/** Small seeded random generator, so each card gets its own sky but the same one on every visit. */
export function seeded(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export interface Star {
  x: number;
  y: number;
  r: number;
  o: number;
}

/**
 * The stars of one card, in a 100 × 155 box (the card's proportions):
 * many faint dots, a few brighter ones, and the position of the one
 * four-point star. Areas behind the text are kept empty.
 */
export function skyStars(seed: string): { dots: Star[]; spark: { x: number; y: number } } {
  const rand = seeded(seed);
  const dots = Array.from({ length: 80 }, () => {
    const big = rand() < 0.12;
    return {
      x: rand() * 100,
      y: rand() * 155,
      r: big ? 0.45 + rand() * 0.35 : 0.15 + rand() * 0.2,
      o: big ? 0.75 + rand() * 0.25 : 0.25 + rand() * 0.4,
    };
  })
    .filter((d) => !(d.x > 10 && d.x < 90 && d.y > 52 && d.y < 98))
    .filter((d) => !(d.x > 15 && d.x < 85 && d.y > 120 && d.y < 148))
    .filter((d) => !(d.x > 38 && d.x < 62 && d.y < 16));
  // The bright star sits in the empty band above the award, left or right.
  const x = rand() < 0.5 ? 14 + rand() * 18 : 68 + rand() * 18;
  const y = 24 + rand() * 20;
  return { dots, spark: { x, y } };
}

/** SVG path of the four-point star centred on (x, y), arm length `s`. */
export function sparkPath(x: number, y: number, s = 3.2) {
  const k = s * 0.11;
  return `M${x} ${y - s}Q${x + k} ${y - k} ${x + s} ${y}Q${x + k} ${y + k} ${x} ${y + s}Q${x - k} ${y + k} ${x - s} ${y}Q${x - k} ${y - k} ${x} ${y - s}Z`;
}

export interface CardText {
  label: string;
  number: string;
}

const CREAM = '#f2eee6';
const SERIF = "'Instrument Serif', Georgia, serif";
const SANS = 'Inter, system-ui, sans-serif';

function roundRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.arcTo(w, h, 0, h, r);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
}

/** Uppercase, letter-spaced small text, centred on x. */
function caps(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  alpha: number,
) {
  ctx.font = `500 ${size}px ${SANS}`;
  ctx.letterSpacing = `${size * 0.16}px`;
  ctx.globalAlpha = alpha;
  ctx.fillText(text.toUpperCase(), x, y);
  ctx.globalAlpha = 1;
  ctx.letterSpacing = '0px';
}

/**
 * The back's text, centred: number, award, member and issue. Drawn on its own
 * so the viewer can also turn it into a relief map (raised lettering).
 */
export function drawBackText(ctx: CanvasRenderingContext2D, card: CardText, color = CREAM) {
  const W = CARD_W;
  const u = W / 100; // 1 % of the card width (the binder CSS uses cqw)
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  caps(ctx, card.number, W / 2, 11 * u, 3.9 * u, 0.85);
  // Award block, centred a little above the middle.
  caps(ctx, 'Daesang', W / 2, 48 * u, 3.9 * u, 0.55);
  ctx.font = `italic 400 ${15 * u}px ${SERIF}`;
  ctx.fillText('Fans’ Choice', W / 2, 63 * u);
  ctx.fillText('of the Year', W / 2, 77 * u);
  ctx.globalAlpha = 0.5;
  ctx.fillRect(W / 2 - 5 * u, 82 * u, 10 * u, Math.max(1, 0.2 * u));
  ctx.globalAlpha = 1;
  caps(ctx, 'with Visa', W / 2, 89 * u, 3.9 * u, 0.85);
  caps(ctx, '2026 MAMA Awards', W / 2, 95.5 * u, 3.9 * u, 0.55);
  // Member and issue at the bottom.
  ctx.font = `400 ${10 * u}px ${SERIF}`;
  ctx.fillText(card.label, W / 2, 132 * u);
  caps(ctx, 'Engene Times · Issue 01', W / 2, 139.5 * u, 3.9 * u, 0.55);
  caps(ctx, '6th Anniversary Issue', W / 2, 145.5 * u, 3.9 * u, 0.55);
}

/** The MAMA 2026 back: night sky, faint red glow at the bottom, stars, text. */
export function drawMamaBack(ctx: CanvasRenderingContext2D, seed: string, card: CardText) {
  const W = CARD_W;
  const H = CARD_H;
  ctx.save();
  roundRect(ctx, W, H, CARD_RADIUS);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b0c14');
  sky.addColorStop(1, '#121019');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.3, H * 1.1, 0, W * 0.3, H * 1.1, W * 1.2);
  glow.addColorStop(0, 'rgb(163 18 42 / 0.35)');
  glow.addColorStop(0.7, 'rgb(163 18 42 / 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const { dots, spark } = skyStars(seed);
  const k = W / 100;
  ctx.fillStyle = CREAM;
  for (const d of dots) {
    ctx.globalAlpha = d.o;
    ctx.beginPath();
    ctx.arc(d.x * k, d.y * k, d.r * k, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.95;
  ctx.save();
  ctx.scale(k, k);
  ctx.fill(new Path2D(sparkPath(spark.x, spark.y)));
  ctx.restore();
  ctx.globalAlpha = 1;
  drawBackText(ctx, card);
  ctx.restore();
}

/** Black card with the back's text in white: becomes the relief (normal) map. */
export function drawMamaBackRelief(ctx: CanvasRenderingContext2D, card: CardText) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  drawBackText(ctx, card, '#fff');
}

/** The front: the photo, with the member name and number on a dark fade at the bottom. */
export function drawPhotoFront(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  card: CardText,
) {
  const W = CARD_W;
  const H = CARD_H;
  ctx.save();
  roundRect(ctx, W, H, CARD_RADIUS);
  ctx.clip();
  // Cover-fit the photo.
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const iw = img.naturalWidth * s;
  const ih = img.naturalHeight * s;
  ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
  const fade = ctx.createLinearGradient(0, H * 0.78, 0, H);
  fade.addColorStop(0, 'rgb(0 0 0 / 0)');
  fade.addColorStop(1, 'rgb(0 0 0 / 0.65)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = `400 ${W * 0.09}px ${SERIF}`;
  ctx.fillText(card.label, W * 0.055, H * 0.93);
  ctx.font = `500 ${W * 0.035}px ${SANS}`;
  ctx.letterSpacing = `${W * 0.002}px`;
  ctx.globalAlpha = 0.9;
  ctx.fillText(`MAMA 2026 · ${card.number}`, W * 0.055, H * 0.965);
  ctx.restore();
}

/** Turn a grey relief (white = raised) into a normal map, in place. Port of e1-social-race heightFrom(). */
export function reliefToNormal(src: HTMLCanvasElement, dst: HTMLCanvasElement) {
  const ctx = dst.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, dst.width, dst.height);
  ctx.filter = 'blur(1.2px)';
  ctx.drawImage(src, 0, 0, dst.width, dst.height);
  ctx.filter = 'none';
  const w = dst.width;
  const hh = dst.height;
  const h = ctx.getImageData(0, 0, w, hh).data;
  const out = ctx.createImageData(w, hh);
  const o = out.data;
  const k = 3.2;
  const at = (x: number, y: number) =>
    h[(Math.min(hh - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4]! / 255;
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * k;
      const dy = (at(x, y + 1) - at(x, y - 1)) * k;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      o[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      o[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      o[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      o[i + 3] = 255;
    }
  ctx.putImageData(out, 0, 0);
}

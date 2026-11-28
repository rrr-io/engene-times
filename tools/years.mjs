/**
 * "Through the years" photo aligner.
 *
 * Lines up one portrait per year so the eyes sit in exactly the same place,
 * at the same size and level, then exports web-ready WebP files into
 * public/features/<issue>/years/<slug>-<year>.webp. Lined-up faces make the
 * cross-fade on the page look like the face itself changing.
 *
 * Usage:
 *   node tools/years.mjs tools/years.json /path/to/photos
 *
 * The photos folder (outside the repo) holds <slug>-<year>.jpg files, e.g.
 * jungwon-2021.jpg. tools/years.json gives, for each photo, the centre of the
 * left and right pupil in % of the photo's width and height.
 *
 * The year logos in the corners of the official photos are painted over with
 * the nearby background colour first ("hide" boxes in the JSON, per year).
 */
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Output size and where the eyes go (fractions of the output).
const OUT_W = 800;
const OUT_H = 1000;
const EYE_Y = 0.44;
const EYE_LEFT_X = 0.38;
const EYE_RIGHT_X = 0.62;

const [configPath, photosDir] = process.argv.slice(2);
if (!configPath || !photosDir) {
  console.error('Usage: node tools/years.mjs <years.json> <photos folder>');
  process.exit(1);
}
const config = JSON.parse(await readFile(configPath, 'utf8'));
const outDir = path.join('public', 'features', config.issue, 'years');
await mkdir(outDir, { recursive: true });

for (const [slug, years] of Object.entries(config.photos)) {
  for (const [year, eyes] of Object.entries(years)) {
    const file = path.join(photosDir, `${slug}-${year}.jpg`);
    const { width: W, height: H } = await sharp(file).metadata();

    // Paint over the logos with the colour just outside each box.
    const boxes = (config.hide?.[year] ?? []).map(([x0, y0, x1, y1]) => ({
      left: Math.round((x0 / 100) * W),
      top: Math.round((y0 / 100) * H),
      width: Math.round(((x1 - x0) / 100) * W),
      height: Math.round(((y1 - y0) / 100) * H),
    }));
    const covers = [];
    for (const b of boxes) {
      const sx = b.left + b.width < W - 10 ? b.left + b.width + 5 : b.left - 15;
      const sy = Math.min(Math.max(b.top + Math.round(b.height / 2), 0), H - 10);
      const { dominant } = await sharp(file)
        .extract({ left: sx, top: sy, width: 10, height: 10 })
        .stats();
      covers.push({
        input: { create: { width: b.width, height: b.height, channels: 3, background: dominant } },
        left: b.left,
        top: b.top,
      });
    }
    const src = await sharp(file).composite(covers).toBuffer();
    const lx = (eyes.left[0] / 100) * W;
    const ly = (eyes.left[1] / 100) * H;
    const rx = (eyes.right[0] / 100) * W;
    const ry = (eyes.right[1] / 100) * H;

    // Scale so the distance between the pupils matches the target; rotate so
    // they are level.
    const scale = ((EYE_RIGHT_X - EYE_LEFT_X) * OUT_W) / Math.hypot(rx - lx, ry - ly);
    const angle = (Math.atan2(ry - ly, rx - lx) * 180) / Math.PI;

    // Follow the midpoint between the eyes through resize + rotate.
    const sw = Math.round(W * scale);
    const sh = Math.round(H * scale);
    const mx = ((lx + rx) / 2) * scale - sw / 2;
    const my = ((ly + ry) / 2) * scale - sh / 2;
    const t = (-angle * Math.PI) / 180;
    const rw = Math.abs(sw * Math.cos(t)) + Math.abs(sh * Math.sin(t));
    const rh = Math.abs(sw * Math.sin(t)) + Math.abs(sh * Math.cos(t));
    const cx = mx * Math.cos(t) - my * Math.sin(t) + rw / 2;
    const cy = mx * Math.sin(t) + my * Math.cos(t) + rh / 2;

    // Pad with the edge colours, so a crop past the photo's border still works.
    const PAD = 600;
    // (Separate passes: sharp runs extract before extend within one pipeline.)
    // Corners uncovered by the rotation get the photo's background colour
    // (sampled near the top centre, above the hair).
    const { dominant: bg } = await sharp(src)
      .extract({ left: Math.round(W * 0.45), top: 2, width: Math.round(W * 0.1), height: 12 })
      .stats();
    const rotated = await sharp(src).resize(sw, sh).rotate(-angle, { background: bg }).toBuffer();
    const padded = await sharp(rotated)
      .extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, extendWith: 'copy' })
      .toBuffer();
    const left = Math.round(cx - OUT_W / 2 + PAD);
    const top = Math.round(cy - EYE_Y * OUT_H + PAD);
    const out = path.join(outDir, `${slug}-${year}.webp`);
    await sharp(padded)
      .extract({ left, top, width: OUT_W, height: OUT_H })
      .webp({ quality: 80 })
      .toFile(out);
    console.log(`${out}  (scale ${scale.toFixed(3)}, ${angle.toFixed(2)}°)`);
  }
}

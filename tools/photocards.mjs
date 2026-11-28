/**
 * Photocard maker.
 *
 * Crops source photos to the photocard ratio (55 × 85) and exports web-ready
 * WebP files into public/inclusions/<issue>/pc-<slug>.webp.
 *
 * Usage:
 *   node tools/photocards.mjs tools/photocards.<set>.json
 *
 * The JSON file lists the source photos (which stay outside the repo) and,
 * for each one, where the face is (focusX / focusY, 0–1), so the crop keeps
 * it inside the card:
 *
 *   {
 *     "issue": "01-ily-enhypen",
 *     "cards": [{ "slug": "jay", "src": "/path/to/photo.jpg", "focusX": 0.47 }]
 *   }
 */
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const WIDTH = 880; // 2× the largest size the card is shown at
const HEIGHT = Math.round((WIDTH * 85) / 55);

const configPath = process.argv[2];
if (!configPath) {
  console.error('Usage: node tools/photocards.mjs <config.json>');
  process.exit(1);
}
const config = JSON.parse(await readFile(configPath, 'utf8'));
const outDir = path.join('public', 'inclusions', config.issue);
await mkdir(outDir, { recursive: true });

for (const card of config.cards) {
  const img = sharp(card.src).rotate(); // respect EXIF orientation
  const { width, height } = await img.metadata();
  // Largest 55:85 box that fits the photo, centred on the focus point.
  let cropW = Math.min(width, Math.round((height * 55) / 85));
  let cropH = Math.round((cropW * 85) / 55);
  if (cropH > height) {
    cropH = height;
    cropW = Math.round((cropH * 55) / 85);
  }
  const fx = card.focusX ?? 0.5;
  const fy = card.focusY ?? 0.5;
  const left = Math.min(Math.max(0, Math.round(width * fx - cropW / 2)), width - cropW);
  const top = Math.min(Math.max(0, Math.round(height * fy - cropH / 2)), height - cropH);
  const out = path.join(outDir, `pc-${card.slug}.webp`);
  await img
    .extract({ left, top, width: cropW, height: cropH })
    .resize(WIDTH, HEIGHT)
    .webp({ quality: 80 })
    .toFile(out);
  console.log(`✓ ${out}`);
}

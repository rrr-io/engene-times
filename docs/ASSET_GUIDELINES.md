# Asset guidelines (designers and editors)

Deliver assets in these formats so developers can animate them without
recreating anything.

| Asset                      | Deliver                                                                               | Notes                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Illustrations to animate   | **SVG** with named layers/groups (`flap`, `card`, `heart`)                            | Outline all text. No embedded bitmaps, filters or fonts.                             |
| Character / loop animation | **Lottie** (`.json` or `.lottie`) exported from After Effects (Bodymovin)             | Avoid effects Lottie can't play (expressions, blurs, 3D layers). Keep under ~300 KB. |
| Interactive stickers       | **Rive** (`.riv`) with a state machine (`idle`, `hover`, `tap`)                       | Name inputs clearly.                                                                 |
| Parallax scenes            | **Layered PNG/WebP**: background, middle, foreground, all on the **same canvas size** | Export each layer separately with transparency.                                      |
| Photos                     | Full-resolution **JPG/PNG master**                                                    | The build makes web versions. Include photographer credit and permission.            |
| Cut-outs                   | **PNG** with transparency                                                             |                                                                                      |
| Video loops                | **MP4 (H.264) + WebM**, muted, 1080p max, plus a **poster frame** (JPG)               | Keep loops under 10 s and ~4 MB.                                                     |
| Scroll-scrubbed video      | **WebP image sequence** (`frame_0001.webp` …) or MP4 with a keyframe on every frame   | Agree the frame count with the developer first.                                      |
| Audio                      | **MP3 + OGG**, loudness-normalised                                                    | Always optional: the site starts muted.                                              |
| Photocards                 | **PNG 1100 × 1700 px** (55 × 85 ratio), **front and back**                            | Optional extra mask PNG for a holographic effect.                                    |
| Stickers                   | **PNG 1024 × 1024 px**, transparent background                                        |                                                                                      |
| Wallpapers                 | **PNG/JPG 1290 × 2796 px** (phone)                                                    |                                                                                      |
| Fonts                      | **WOFF2** with a web licence                                                          | Prefer Google Fonts.                                                                 |

## Motion specs

Every animation comes with:

- a Figma prototype **or** a short reference video, and
- written trigger points and timing: _what moves, when (scroll position or
  tap), how long, which easing_. Example: "Flap opens when the cover is 30%
  scrolled, 0.4 s, ease-out; card rises 70 px after the flap."

Remember that every animation must also have a still final state: what the
reader sees with reduced motion turned on.

## Naming

```
<issue>_<feature>_<type>_<name>@2x.<ext>
01_creative-corner_art_six-winters@2x.webp
01_spotlight_photocard_jay_front.png
```

Lower case, hyphens, no spaces.

## Where files go

- Artwork referenced from MDX: `public/art/<issue-id>/`
- Inclusions (photocards, stickers): `public/inclusions/<issue-id>/`
- Source files (PSD, AEP, Figma exports) stay in the team's shared drive, not in
  the repository.

## Making photocards from photos

`tools/photocards.mjs` crops photos to the photocard ratio (55 × 85) and exports
WebP files to `public/inclusions/<issue>/pc-<slug>.webp`. Keep the source photos
outside the repository and describe them in a small JSON file:

```json
{
  "issue": "01-ily-enhypen",
  "cards": [{ "slug": "jake", "src": "/path/to/photo.jpg", "focusX": 0.5, "focusY": 0.5 }]
}
```

`focusX` / `focusY` (0–1) say where the face is, so the crop keeps it in the card.
Then run `node tools/photocards.mjs path/to/cards.json`.

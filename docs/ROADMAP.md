# Roadmap and known placeholders

## Placeholder content (Issue 01)

- Quotes, letters, spotlight answers, team names and gallery pieces are
  samples, marked with `<Sample>` notes.
- Photocards, stickers and the wallpaper show text/symbol faces until the
  designers deliver the PNGs (see `ASSET_GUIDELINES.md`); then add an image
  field to `src/data/inclusions.ts` and render it in `Binder.tsx`.
- Gallery artwork uses generated patterns (`pattern:` in the MDX) until real
  pieces exist.

## Needs a backend (not in this static version)

- **Contribute form** — currently shows a message and sends nothing. Options:
  a form service, or a small API on the server (Docker on the `web` network,
  like the other backends).
- **Letters wall** — letters are saved only in the writer's browser. A shared
  wall needs an API where editors approve letters before they appear.
- **Shareable binder image** — export the collection as an image (canvas) once
  downloads are allowed in the target browsers.

## Nice to have

- Lottie/Rive players as blocks (`<LottieLoop src=…>`, `<RiveSticker src=…>`).
- Optional sound toggle for features with audio.
- Archive page listing past issues when Issue 02 ships.
- Scheduled cleanup of previews whose branch was deleted while the workflow
  was disabled.

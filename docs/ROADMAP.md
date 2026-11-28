# Roadmap and known placeholders

## Placeholder content (Issue 01)

- Quotes, letters, spotlight answers, team names and gallery pieces are
  samples, marked with `<Sample>` notes.
- Photocards, stickers and the wallpaper show text/symbol faces until the
  designers deliver the PNGs (see `ASSET_GUIDELINES.md`); then add an image
  field to `src/data/inclusions.ts` and render it in `Binder.tsx`.
- Gallery artwork uses generated patterns (`pattern:` in the MDX) until real
  pieces exist.

## Backend

- **Letters wall** and **Contribute form** now go to the API (`server/`) and
  the admin panel (`/admin`). See `API.md`.
- Next: email the editors when something new arrives; more reader forms
  (quotes, spotlight answers, gallery) — add them in `server/src/kinds.ts`.

## Not started

- **Shareable binder image** — export the collection as an image (canvas) once
  downloads are allowed in the target browsers.

## Nice to have

- Lottie/Rive players as blocks (`<LottieLoop src=…>`, `<RiveSticker src=…>`).
- Optional sound toggle for features with audio.
- Archive page listing past issues when Issue 02 ships.
- Scheduled cleanup of previews whose branch was deleted while the workflow
  was disabled.

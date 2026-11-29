# Roadmap and known placeholders

## Placeholder content (Issue 01)

- Quotes, letters, spotlight answers, team names and gallery pieces are
  samples, marked with `<Sample>` notes.
- Issue 01 inclusions: the six MAMA 2026 photocards and the Developer's Note
  sticker have real artwork. The "6th anniversary" photocard (ILY, ENHYPEN.)
  still shows a placeholder: add `image` in `src/data/inclusions.ts` when the
  artwork is ready (stickers use `art`, a transparent PNG/WebP).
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

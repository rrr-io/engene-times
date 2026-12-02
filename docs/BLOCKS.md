# Blocks

Blocks are ready-made components you can use in any feature MDX file. They are
available automatically — no `import` needed. Source: `src/components/blocks/`.

Inside a feature, `props.feature` contains its frontmatter.

---

### `<Note aside="…">` + `<Lead>` + `<Signature>`

Two-column editorial text with a red rule. `Lead` is a big opening sentence
that lights up word by word on scroll.

```mdx
<Note aside="A message from the team.">
  <Lead>Six years ago a door opened…</Lead>

Regular paragraphs here.

<Signature>— the ENGENE TIMES team</Signature>
</Note>
```

### `<Sample>`

Small italic note marking placeholder content. Delete it when real content arrives.

### `<MemberSpotlight>`

Pinned horizontal reel, one panel per member (line-up from `src/data/members.ts`).
Each panel unlocks that member's photocard. Give it a heading in one of two ways:

- `head={props.feature}` uses the feature's own chapter heading (set `hideHead: true`), or
- put a `<Part>` inside it when the reel is one part of a longer feature.

```mdx
<MemberSpotlight
  note="Optional small note"
  label="member fanbase spotlight"
  panels={[{ member: 'Jay', account: '@account', qa: [{ q: 'How it started', a: '…' }] }]}
>
  <Part number="3.2" title="Member Fanbases">
    Optional intro.
  </Part>
</MemberSpotlight>
```

### `<Part number="3.1" title="…">intro</Part>`

Sub-chapter heading for long features with several parts (e.g. Voice of ENGENEs).

### `<TeamGrid people={[{ role, name, note?, image? }]} />`

Grid of people with portraits (heart placeholder until `image` is set).

### `<PullQuote cite="…">…</PullQuote>`

Huge italic quote, highlighted word by word.

### `<QuoteMarquee quotes={[{ tag, text, who? }]} />`

Two rows of message cards drifting in opposite directions while scrolling.

### `<Gallery items={[…]} label="…" />`

Sideways snapping gallery with Previous/Next buttons and arrow keys.
Each item: `{ type, title, artist, image?, alt?, poem?, pattern? }`.
`image` is a path inside `public/` (e.g. `art/01-ily-enhypen/piece-01.webp`);
`poem` uses `\n` for line breaks.

### `<Terminal lines={['$ command', 'output']} />`

Self-typing terminal. Lines starting with `$ ` get a red prompt.

### `<DevCards devs={[{ name, role, built, link? }]} />`

"whoami" cards for developers.

### `<IlyHero kicker="…" title="…">text</IlyHero>`

Giant title rising letter by letter, floating hearts. Use with
`theme: crimson` and `hideHead: true`.

### `<Letters letters={[{ from, text }]} />`

Envelopes that open on tap + "Write your own" form (React island).

### `<Timeline title="…" entries={[{ year, text }]} />`

Horizontal timeline whose line draws itself on scroll.

### `<ChapterHead number title titleEm? />`

The standard chapter heading. Added automatically unless `hideHead: true`.

## Article blocks

### `<Manifesto>…</Manifesto>`

Opening statement set very large, words lighting up on scroll. Use `<em>` for the red part.

### `<Litany items={['Every vote cast,', '…']} end="…" />`

Pinned dark panel: each phrase appears in turn as you scroll, then the closing line.

### `<Finale lines={['Happy sixth anniversary, ENHYPEN.', '…']} />`

Big centred closing lines rising letter by letter (every other line in italic red).

### `<StoryHero kicker before from between to title standfirst byline />`

Cover-story opening: the `from` phrase is struck through on scroll, `to` is the new idea,
`title` rises letter by letter. Use with `hideHead: true`.

### `<BigStatement kicker="…" after="…">…</BigStatement>`

Full-width closing statement lit word by word; `<em>` words turn red.

### `<VoiceContents />`

The contents page that opens Voice of ENGENEs: a rule down the middle, each interview's
headline on the left, number and account on the right, grouped by part. Data:
`src/data/voice.ts`.

### `<FanbaseRows>intro</FanbaseRows>`, `<StampSheet>intro</StampSheet>`, `<VotingBand headline em? facts? />`

The three parts of Voice of ENGENEs, each with its own look: big typographic rows on a night
band (photocard following the pointer, the member's song), postage stamps in the members'
colours with filters, and a black band for the voting team. Rows, stamps (design, tilt,
postmark, photo) and quotes come from `src/data/voice.ts`. Each is followed by an
`<InterviewShelf>` holding the interviews.

### `<InterviewShelf theme label>…</InterviewShelf>`

Holds the interviews of one part and is their full-screen reader (`theme`: `night` or `paper`). Only the interview being read is shown; Close puts the reader away.

### `<InterviewIndex items={[{ member, handle }]} />`

Numbered cards that jump to each `<Interview>`.

### `<Interview number member handle words={[…]} accent?>…</Interview>`

One interview: name rising letter by letter, handle, the "three words" as chips, then the
body. Inside it use `<Q>` for topic labels and `<Letter>` for messages to the member.
`accent={{ light: '#1f4f9c', dark: '#8fb3ef' }}` recolours that interview only.

### `<Q>How it started</Q>`

Small topic label with a rule, used inside interviews.

### `<Letter to="Jay" from="@handle">…</Letter>`

Handwritten letter card on lined paper that drops in on scroll.

### `<ThroughTheYears />`

"Six years of ENHYPEN": a small interactive break. A member's yearly profile
photo (2021–2026), lined up by the eyes, plays through the years on its own;
moving the mouse or a finger across the photo scrubs through them (left 2021,
right 2026). Member names switch the face. Photos come from
`src/data/years.ts`, made with `node tools/years.mjs tools/years.json <photos
folder>` (eye positions in `tools/years.json`). Optional `title`.

### `<MemberStrips alt="…" />`

The six members' photo, taken apart: each member's block slides in one at a time, then the
outlined lettering appears. Its red is `var(--blood)`: give the block before it the same
background (for Litany, `bg="var(--blood)"`) so the two run on as one.

### `<AdBreak id="shout-out" />`

A full-screen fan-made ad page (data and images in `src/data/ads.ts` and `public/ads/`).
Ads with `before` are placed automatically on the issue page before that feature; the others
go inside a feature body with this block. Phones show the ad whole at its own height; wide
screens show its 2:1 `wide` version. Nothing is ever cropped.

An ad can carry a sticker that peels off (`peel` in `src/data/ads.ts`, drawn by
`PeelSticker.astro`): its edge lifts when the ad is on screen; peeling it opens a recall notice
and unlocks the sticker in the Collection. Blood Pop's Sweet Venom sticker works this way.

An ad can also come alive (`motion`, drawn by `AdMotion.astro`): after a few seconds on screen a
short muted clip, aligned to the photo, fades in under the ad's lettering (Highway 1009).

Familiar hides a third one (`fullMoon`, drawn by `FullMoon.astro`): touch the full moon among
the five phases and the page goes dark, the cat's eyes glow and the ad answers "We told you."

Shout Out (`combo`, `ComboBag.astro`): ten fast hits on the bag in a row make a K.O. Now hiring
(`hire`, `HireNow.astro`): tap RENOW on the newspaper behind; a red HI makes it HIRE NOW, the
smiley grows fangs and the contribute address becomes a link.

### Mentions

Write `<span class="mention">@handle</span>` to highlight an account name in body text.

### Full-width content

Markdown is kept in the reading column. To make your own HTML full-width, add
the class `bleed`:

```mdx
<div class="bleed">…</div>
```

---

## Motion attributes (for developers)

Any element can opt into an animation with `data-motion` — see the header of
`src/scripts/motion.ts` for the full list: `cover`, `reveal`, `scrub`, `chars`,
`up`, `pop`, `hreel`, `marquee`, `draw`.

### `<HugFilm />`

A short silent film that plays once when it scrolls into view, then stays on
its last frame with a line in handwriting and a replay button. A small stamp
in the corner switches between two dates at the crossfade. With reduced motion
it waits for a tap.

```mdx
<HugFilm
  base="/features/01-ily-enhypen/hug/hug"
  from="2020"
  to="2026"
  switchAt={8.4}
  endLine="Dear ENHYPEN,"
  label="Accessible description of the film"
  credit="I-LAND final, 2020 · BLOOD SAGA, 2026"
/>
```

`base` is the path prefix of `-1080.mp4`, `-720.mp4` (phones) and
`-poster.webp`. Encode without audio, with `-movflags +faststart`.

### `<PhotoCover />`

Not used in MDX: the issue page shows it instead of the envelope cover when the
issue yaml has `cover:` (`wide`, `tall`, `alt`, optional `credit`, and `lines`
with `kick` + `text`). Images go in as `<path>-1600.webp`, `-2560.webp` (wide)
and `-860.webp`, `-1290.webp` (tall).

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
Each panel unlocks that member's photocard. Use with `hideHead: true`.

```mdx
<MemberSpotlight
  head={props.feature}
  note="Optional small note"
  panels={[{ member: 'Jay', account: '@account', qa: [{ q: 'How it started', a: '…' }] }]}
/>
```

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

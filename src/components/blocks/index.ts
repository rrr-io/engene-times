/**
 * Every block available inside feature MDX files.
 *
 * FeatureSection passes this map to <Content components={…} />, so authors can
 * write <PullQuote>…</PullQuote> in MDX without importing anything.
 * When you add a new block, export it here and document it in docs/BLOCKS.md.
 */
export { default as Note } from './Note.astro';
export { default as Lead } from './Lead.astro';
export { default as Signature } from './Signature.astro';
export { default as Sample } from './Sample.astro';
export { default as MemberSpotlight } from './MemberSpotlight.astro';
export { default as TeamGrid } from './TeamGrid.astro';
export { default as PullQuote } from './PullQuote.astro';
export { default as QuoteMarquee } from './QuoteMarquee.astro';
export { default as Gallery } from './Gallery.astro';
export { default as Terminal } from './Terminal.astro';
export { default as DevCards } from './DevCards.astro';
export { default as IlyHero } from './IlyHero.astro';
export { default as Letters } from './Letters.astro';
export { default as Timeline } from './Timeline.astro';
export { default as ChapterHead } from './ChapterHead.astro';
export { default as Part } from './Part.astro';

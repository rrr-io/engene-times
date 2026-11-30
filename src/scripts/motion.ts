/**
 * Motion editorial engine.
 *
 * Blocks never import GSAP themselves: they only declare what they want with a
 * `data-motion` attribute, and this file wires everything up once per page.
 * That keeps animations consistent, easy to review, and lets us switch them all
 * off for readers who prefer reduced motion.
 *
 * Supported values of data-motion:
 *
 *   cover     Pinned issue cover: title letters rise, envelope opens, card slides out.
 *             Children: [data-cover-inner] [data-flap] [data-card] [data-cover-sub] [data-cover-hint]
 *   reveal    Children with class .rv slide up from a mask when the block enters.
 *   scrub     Running text and quotes: readable at once; only the words in
 *             <em> get a short accent, once, when the block comes in.
 *   chars     Letters of every [data-split] child rise once, quickly, on enter.
 *   rise      Same letters, played once when the block enters (not tied to scroll).
 *   up        Direct children fade up in sequence.
 *   pop       Direct children drop in with a slight random tilt.
 *   hreel     Pinned horizontal reel: vertical scroll moves [data-track] sideways.
 *             Optional [data-count] shows "n / total"; [data-unlock] panels still unlock.
 *   marquee   [data-row] children drift sideways with scroll; data-dir="-1" reverses.
 *   draw      [data-path] SVG path draws itself; [data-step] children appear along it.
 *   pcover    Photo cover: as it scrolls away the photo slowly zooms in and the
 *             words lift off. Children: [data-pc-photo] [data-pc-text]
 *   litany    List: each [data-item] rises as it comes on screen, then [data-end].
 *             Not pinned: no empty screen while you wait for the words.
 *   strike    A line ([data-strike] > i) is drawn through a phrase as you scroll.
 *
 * Without JavaScript, or with prefers-reduced-motion, every element simply
 * stays in its final, readable state.
 *
 * House rules (keep them when adding motion):
 * - Text you read is never dimmed or hidden waiting for the scroll.
 * - Headings and entrances play once, short, and do not replay backwards.
 * - Scroll-tied motion only where it shows a change (cover, reels, years).
 * - Letters and photocards move when the reader acts on them.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* Text splitting (runs even without motion, it is harmless)           */
/* ------------------------------------------------------------------ */

/**
 * Wrap every letter of an element in <span class="c">, grouped per word in a
 * no-wrap <span class="w"> so words never break mid-way. Spaces stay real text
 * nodes, so lines can still wrap between words.
 */
function splitChars(el: HTMLElement) {
  const text = el.textContent ?? '';
  el.setAttribute('aria-label', text);
  el.textContent = '';
  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) {
      el.appendChild(document.createTextNode(' '));
      return;
    }
    const word = document.createElement('span');
    word.className = 'w';
    word.setAttribute('aria-hidden', 'true');
    for (const ch of part) {
      const s = document.createElement('span');
      s.className = 'c';
      s.textContent = ch;
      word.appendChild(s);
    }
    el.appendChild(word);
  });
}

/** Wrap every word of an element in <span class="wd">, keeping inline markup like <em>. */
function splitWords(el: HTMLElement) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of (node.textContent ?? '').split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const s = document.createElement('span');
        s.className = 'wd';
        s.textContent = part;
        frag.appendChild(s);
      }
    }
    node.replaceWith(frag);
  }
}

document.querySelectorAll<HTMLElement>('[data-split]').forEach(splitChars);
document.querySelectorAll<HTMLElement>('[data-motion~="scrub"]').forEach(splitWords);

/* ------------------------------------------------------------------ */
/* Animations                                                          */
/* ------------------------------------------------------------------ */

const all = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/** Interviews open in a fixed, scrolling reader (InterviewShelf): no scroll-triggered entrances there. */
const outsideReader = (el: Element) => !el.closest('[data-shelf]');

/** Pinned sections stop just below the sticky header instead of hiding under it. */
const pinStart = () =>
  `top ${document.querySelector<HTMLElement>('header.top')?.offsetHeight ?? 0}px`;

function init() {
  gsap.registerPlugin(ScrollTrigger);
  // Phones: the address bar showing and hiding fires resize events; re-measuring
  // every pinned section on each of them made the page jump while scrolling.
  ScrollTrigger.config({ ignoreMobileResize: true });
  document.documentElement.classList.add('motion');

  // The reading bar (#progress) is driven by ui/IssueNav.astro.

  // Photo cover: parallax on the way out (the load animation is CSS).
  all('[data-motion~="pcover"]').forEach((el) => {
    const scrollTrigger = { trigger: el, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to(all('[data-pc-photo]', el), { scale: 1.08, ease: 'none', scrollTrigger });
    // fromTo: some words are still fading in (CSS) when this is set up, and a
    // plain .to() would capture their starting opacity of 0.
    gsap.fromTo(
      all('[data-pc-text]', el),
      { opacity: 1, y: 0 },
      { opacity: 0, y: (i) => -60 - i * 50, ease: 'none', scrollTrigger, immediateRender: false },
    );
  });

  // Cover: one pinned timeline, scrubbed by scroll.
  all('[data-motion~="cover"]').forEach((cover) => {
    gsap
      .timeline({
        scrollTrigger: { trigger: cover, start: pinStart, end: '+=170%', scrub: 1, pin: true },
      })
      .to(all('[data-cover-hint]', cover), { opacity: 0, duration: 0.2 }, 0)
      .from(all('.c', cover), { yPercent: 120, opacity: 0, stagger: 0.035, duration: 0.5 }, 0)
      .to(all('[data-flap]', cover), { scaleY: -1, transformOrigin: '50% 0%', duration: 0.35 })
      .to(all('[data-card]', cover), { y: -70, duration: 0.45 })
      .from(all('[data-cover-sub]', cover), { opacity: 0, y: 30, duration: 0.35 })
      .to(
        all('[data-cover-inner]', cover),
        { scale: 0.92, opacity: 0.35, duration: 0.3 },
        '+=0.15',
      );
  });

  // Mask reveals for chapter headings.
  all('[data-motion~="reveal"]').forEach((el) => {
    gsap.from(all('.rv', el), {
      yPercent: 105,
      duration: 0.9,
      ease: 'power3.out',
      stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
    });
  });

  // Running text stays readable; only the emphasised words get an accent.
  all('[data-motion~="scrub"]')
    .filter(outsideReader)
    .forEach((el) => {
      const accent = all('em .wd, strong .wd', el);
      if (!accent.length) return;
      gsap.from(accent, {
        opacity: 0.35,
        y: '0.18em',
        stagger: 0.05,
        duration: 0.5,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 75%', toggleActions: 'play none none none' },
      });
    });

  // Big letters rising, once (story and ILY headings, finale).
  all('[data-motion~="chars"]').forEach((el) => {
    gsap.from(all('.c', el), {
      yPercent: 100,
      opacity: 0,
      stagger: 0.025,
      duration: 0.55,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
    });
  });

  // Letters rising once on enter (interview names).
  all('[data-motion~="rise"]')
    .filter(outsideReader)
    .forEach((el) => {
      gsap.from(all('.c', el), {
        yPercent: 100,
        opacity: 0,
        stagger: 0.035,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
      });
    });

  // Simple staggered entrances.
  all('[data-motion~="up"]').forEach((el) => {
    gsap.from(el.children, {
      y: 48,
      opacity: 0,
      stagger: 0.08,
      duration: 0.7,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
    });
  });
  all('[data-motion~="pop"]')
    .filter(outsideReader)
    .forEach((el) => {
      gsap.from(el.children, {
        y: 60,
        opacity: 0,
        rotate: () => gsap.utils.random(-6, 6),
        stagger: 0.07,
        duration: 0.7,
        ease: 'back.out(1.6)',
        scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
      });
    });

  // Pinned horizontal reel (Member Fanbases in Voice of ENGENEs).
  all('[data-motion~="hreel"]').forEach((section) => {
    const track = section.querySelector<HTMLElement>('[data-track]');
    if (!track) return;
    const panels = track.children.length;
    const count = section.querySelector<HTMLElement>('[data-count]');
    const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    const reel = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: pinStart,
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.3,
        invalidateOnRefresh: true,
        // A fast flick can leave the section before the last panel is seen:
        // ask scripts/unlocks.ts to unlock every panel that was scrolled past.
        onLeave: () => {
          all('[data-unlock]', track).forEach((panel) =>
            window.dispatchEvent(
              new CustomEvent('engene-times:unlock-request', {
                detail: { id: panel.dataset.unlock },
              }),
            ),
          );
        },
        onUpdate: (self) => {
          if (count)
            count.textContent = `${Math.round(self.progress * (panels - 1)) + 1} / ${panels}`;
        },
      },
    });
    // Each member name drifts in as its panel arrives.
    all('[data-drift]', track).forEach((name) => {
      gsap.from(name, {
        xPercent: 20,
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: name.closest('[data-panel]') ?? name,
          containerAnimation: reel,
          start: 'left 90%',
          end: 'left 30%',
          scrub: true,
        },
      });
    });
  });

  // Marquee rows.
  all('[data-motion~="marquee"]').forEach((section) => {
    all('[data-row]', section).forEach((row) => {
      const reverse = row.dataset.dir === '-1';
      gsap.fromTo(
        row,
        { xPercent: reverse ? -30 : 0 },
        {
          xPercent: reverse ? 0 : -30,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    });
  });

  // Self-drawing line (timeline).
  all('[data-motion~="draw"]').forEach((el) => {
    const st = { trigger: el, start: 'top 80%', end: 'bottom 55%', scrub: true };
    const path = el.querySelector<SVGPathElement>('[data-path]');
    if (path) {
      gsap.fromTo(
        path,
        { strokeDasharray: 1000, strokeDashoffset: 1000 },
        { strokeDashoffset: 0, ease: 'none', scrollTrigger: st },
      );
    }
    gsap.from(all('[data-step]', el), {
      opacity: 0,
      y: 24,
      stagger: 0.12,
      ease: 'none',
      scrollTrigger: { ...st },
    });
  });

  // One phrase at a time (Editor-in-Chief's Note): each line rises as it
  // comes on screen, so the red spread is never empty.
  all('[data-motion~="litany"]').forEach((el) => {
    [...all('[data-item]', el), ...all('[data-end]', el)].forEach((line) => {
      gsap.from(line, {
        opacity: 0,
        y: 32,
        duration: 0.6,
        ease: 'power2.out',
        scrollTrigger: { trigger: line, start: 'top 92%', toggleActions: 'play none none none' },
      });
    });
  });

  // Strike-through drawn across a phrase (cover story headline).
  all('[data-motion~="strike"]').forEach((el) => {
    gsap.fromTo(
      all('[data-strike] > i', el),
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 60%', end: 'center 30%', scrub: true },
      },
    );
  });

  // Triggers were created per animation type, not in page order. Pinned
  // sections add scroll space for everything below them, so sort the triggers
  // by their position on the page before measuring, or later pins would be
  // measured without the space added by earlier ones.
  const remeasure = () => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  };
  remeasure();

  // Blocks that change the page height (e.g. interview tabs) ask for a re-measure.
  window.addEventListener('engene-times:layout', remeasure);

  // Fonts and images change heights after load: re-measure pinned sections.
  window.addEventListener('load', remeasure);
  document.fonts?.ready.then(remeasure);
}

if (!reduce) init();

/**
 * Counts how far readers get in an issue (see src/lib/stats.ts): the issue
 * opened, each feature reached and read to its end, each ad really on screen,
 * and the last page.
 */
import { count } from '../lib/stats';

const issue = document.querySelector<HTMLElement>('[data-stats-issue]')?.dataset.statsIssue;
if (issue) count('open', issue);

const once = (
  selector: string,
  options: IntersectionObserverInit,
  hit: (el: HTMLElement) => void,
) => {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      hit(e.target as HTMLElement);
      io.unobserve(e.target);
    }
  }, options);
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => io.observe(el));
};

// A feature counts as started when its top reaches the upper 40% of the screen.
once('section.feature[id]', { rootMargin: '0px 0px -60% 0px' }, (el) => count('start', el.id));
once('[data-stats-read]', {}, (el) => count('read', el.dataset.statsRead!));
once('aside.adb[id^="ad-"]', { threshold: 0.5 }, (el) => count('ad', el.id.slice(3)));
once('[data-stats-finish]', {}, (el) => count('finish', el.dataset.statsFinish!));

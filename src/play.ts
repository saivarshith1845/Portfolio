import { goTo, pauseScroll } from './scroll';
import { getUi, setUi, story } from './story';

/** The kite fight: starting, stopping and remembering the best score. */

const KEY = 'kite-fight-best';

export function best() {
  try {
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0; // storage can be switched off
  }
}

const root = document.documentElement;
const steer: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const held = new Set<string>();

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') return stopFight();
  if (!(e.key in steer)) return;
  e.preventDefault();
  if (e.type === 'keydown') held.add(e.key);
  else held.delete(e.key);
  story.keys.x = story.keys.y = 0;
  for (const k of held) {
    story.keys.x += steer[k][0];
    story.keys.y += steer[k][1];
  }
}

export function startFight() {
  if (getUi().game === 'off') {
    goTo(0, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
  }
  pauseScroll(true);
  root.classList.add('gaming');
  setUi({ game: 'on', cut: 0, time: 40, shout: '' });
}

export function endFight(cut: number) {
  const before = best();
  if (cut > before) {
    try {
      localStorage.setItem(KEY, String(cut));
    } catch {
      // nothing to do: the score still shows
    }
  }
  setUi({ game: 'done', cut, best: Math.max(cut, before), record: cut > before && before > 0 });
}

export function stopFight() {
  window.removeEventListener('keydown', onKey);
  window.removeEventListener('keyup', onKey);
  held.clear();
  story.keys.x = story.keys.y = 0;
  root.classList.remove('gaming');
  pauseScroll(false);
  setUi({ game: 'off' });
  requestAnimationFrame(() => document.querySelector<HTMLElement>('.btn.fight')?.focus({ preventScroll: true }));
}

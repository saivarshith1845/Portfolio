/**
 * Copies the words on the page onto a canvas, so the sheet that folds itself
 * into a kite is the real page and not a blank one. Kept free of three.js, as
 * it loads with the words.
 */
export const printed = { canvas: null as HTMLCanvasElement | null, version: 0 };

/** Draws every word under an element exactly where the browser has put it. */
export function drawWords(c: CanvasRenderingContext2D, root: Element, color?: string) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    const node = walk.currentNode as Text, el = node.parentElement!, css = getComputedStyle(el);
    if (css.display === 'none') continue;
    for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      c.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      if ('letterSpacing' in c) c.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
      c.fillStyle = color ?? css.color;
      c.textBaseline = 'alphabetic';
      const size = c.measureText(m[0]);
      c.save();
      // the headline is a wider cut of the typeface, so fit each word to its own box
      c.translate(r.left, r.top + (r.height - size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2 + size.fontBoundingBoxAscent);
      c.scale(r.width / size.width, 1);
      c.fillText(m[0], 0, 0);
      c.restore();
      if (el.closest('.link')) c.fillRect(r.left, r.bottom - r.height * 0.1, r.width, 1.5);
    }
  }
}

export function printPage() {
  const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio, 2, 2800 / W);
  const el = (printed.canvas ??= document.createElement('canvas'));
  el.width = Math.round(W * k);
  el.height = Math.round(H * k);
  const c = el.getContext('2d')!;
  c.scale(k, k);
  c.fillStyle = '#fff6e6';
  c.fillRect(0, 0, W, H);
  for (const root of document.querySelectorAll('.top, .beat.on')) {
    for (const b of root.querySelectorAll('.btn')) {
      const r = b.getBoundingClientRect();
      c.fillStyle = getComputedStyle(b).backgroundColor;
      c.beginPath();
      c.roundRect(r.left, r.top, r.width, r.height, 3);
      c.fill();
    }
    drawWords(c, root);
  }
  printed.version++;
}

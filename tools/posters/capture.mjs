// Photographs the live scene for the illustrated version of the page.
//   npx vite --port 3111   then   node tools/posters/capture.mjs <folder for pngs>
// Needs playwright-core and an installed copy of Edge.
import { chromium } from 'playwright-core';

const out = process.argv[2];
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const scenes = { home: 0, education: 2.86, skills: 3.5, achievements: 5.42, contact: 6.4 };
const kites = { studyflow: 4.27, 'time-pilot-aid': 4.55, averra: 4.83 };

async function open(width, height, hide) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 2 : 1 });
  await p.goto('http://localhost:3111/');
  await p.waitForSelector('.world.ready', { timeout: 45000 });
  await p.addStyleTag({ content: hide });
  await p.waitForTimeout(4500);
  return p;
}
async function at(p, s) {
  await p.evaluate((s) => {
    const i = Math.min(6, Math.floor(s)), r = document.querySelectorAll('.part')[i].getBoundingClientRect();
    window.scrollTo(0, r.top + scrollY + (s - i) * r.height);
  }, s);
  await p.waitForTimeout(2600);
}
const bare = '.top, main, .thread { visibility: hidden !important }';
for (const [tag, w, h] of [['', 1600, 1000], ['-tall', 480, 960]]) {
  const p = await open(w, h, bare);
  for (const [name, s] of Object.entries(scenes)) {
    await at(p, s);
    await p.screenshot({ path: `${out}/${name}${tag}.png` });
  }
  await p.close();
}
const k = await open(1600, 1000, bare + '.wash { display: none }');
for (const [name, s] of Object.entries(kites)) {
  await at(k, s);
  await k.screenshot({ path: `${out}/kite-${name}.png`, clip: { x: 736, y: 110, width: 720, height: 780 } });
}
await k.close();
const og = await open(1200, 630, '.links, .glance-btn, .thread, .hint, .actions { display: none !important }');
await og.screenshot({ path: `${out}/og.png` });
await b.close();

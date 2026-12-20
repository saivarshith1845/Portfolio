# Sai Varshith's portfolio

One day on a Hyderabad rooftop. The page folds itself into a paper kite, the kites of the city write the headline across the sky, and scrolling follows the string: across the roofs of a four-year degree, along a line of skill kites, to a flock that builds each project at sunset, through 36 hours of lanterns, stars and banners, to the contact details at night. There is also a kite fight to play, from the button on the first screen.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm run build      # type-check with `npm run lint` first
npm run preview
```

There is no server code and there are no keys.

## Change the content

Everything the page says about Sai lives in `src/content.ts`. Change it there and the whole site follows.

## How it is built

React, Three.js (through React Three Fiber and drei), GSAP and Lenis, bundled by Vite.

| Where | What |
| --- | --- |
| `src/story.ts` | The scroll position as one number: 0 is Home, 1 is About, up to 6 for Contact |
| `src/scroll.ts` | Turns scrolling into that number, and shows each block of words at its moment |
| `src/scene/timeline.ts` | Camera positions (wide and phone) and the light for each time of day |
| `src/scene/page.ts`, `Herald.tsx`, `src/print.ts` | The launch: the folding page, then the kites that write the name |
| `src/scene/Flock.tsx`, `shapes.ts` | The flock, and what it builds for each project |
| `src/scene/Lanterns.tsx`, `Fireworks.tsx`, `Stars.tsx`, `Banners.tsx` | 3rd place, the other hackathons and the certificates |
| `src/scene/Fight.tsx`, `src/play.ts`, `src/ui/Play.tsx` | The kite fight |
| `src/scene/` | Everything else in the scene: the character, rooftops, city, sky and photo |
| `src/ui/` | The words, navigation and panels |
| `tools/character/` | The script that sculpts the character, and the one that shrinks it for the web |
| `tools/posters/` | Takes the pictures used by the illustrated version |

### The illustrated version

Visitors get an ordinary scrolling page with pictures of the scene, and the same content, when their device has no WebGL 2, when they ask for reduced motion, or when they are saving data. Add `?still` to the address to see it. If you change the scene, take the pictures again with `tools/posters/capture.mjs`.

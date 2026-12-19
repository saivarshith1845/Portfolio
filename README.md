# Sai Varshith's portfolio

One day on a Hyderabad rooftop. A 3D version of Sai launches a paper kite at dawn, and scrolling follows its string: across the roofs of a four-year degree, along a line of skill kites, up to three projects at sunset, and down a string of lanterns at night to the contact details.

## Run it

```
npm install
npm run dev        # http://localhost:3000
npm run build      # type-check with `npm run lint` first
npm run preview
```

There is no server code and there are no keys.

## Change the content

Everything the page says about Sai lives in two files:

- `src/content.ts` holds every fact and word about me. Change it there and the whole site follows.
- `src/content.ts` is what the page shows.

## How it is built

React, Three.js (through React Three Fiber and drei), GSAP and Lenis, bundled by Vite.

| Where | What |
| --- | --- |
| `src/story.ts` | The scroll position as one number: 0 is Home, 1 is About, up to 6 for Contact |
| `src/scroll.ts` | Turns scrolling into that number, and shows each block of words at its moment |
| `src/scene/timeline.ts` | Camera positions (wide and phone) and the light for each time of day |
| `src/scene/` | The character, kites, rooftops, city, lanterns and photo |
| `src/ui/` | The words, navigation and panels |
| `tools/character/` | The script that sculpts the character, and the one that shrinks it for the web |
| `tools/posters/` | Takes the pictures used by the illustrated version |

### The illustrated version

Visitors get an ordinary scrolling page with pictures of the scene, and the same content, when their device has no WebGL 2, when they ask for reduced motion, or when they are saving data. Add `?still` to the address to see it. If you change the scene, take the pictures again with `tools/posters/capture.mjs`.

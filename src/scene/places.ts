import { CatmullRomCurve3, Vector3 } from 'three';

/** Where everything stands. X runs along the row of rooftops, in story order. */

export const SUN_DIR = new Vector3(-0.3, 0.42, -1).normalize();

export const years = [
  { x: 10, y: 0.2, built: 1, color: '#e9d3b4' },
  { x: 14.2, y: 1.2, built: 1, color: '#a9c7bf' },
  { x: 18.4, y: 2.2, built: 0.45, color: '#b9b4aa' },
  { x: 22.6, y: 3.2, built: 0.12, color: '#b9b4aa' },
];
export const YEAR_HALF = 1.65;

/** Height of the walkable surface through the Education scene. */
export function walkHeight(x: number) {
  const a = years[0], b = years[1];
  const from = a.x + YEAR_HALF, to = b.x - YEAR_HALF;
  if (x <= from) return a.y;
  if (x >= to) return b.y;
  const steps = 5;
  const i = Math.floor(((x - from) / (to - from)) * steps) + 1;
  return a.y + ((b.y - a.y) * i) / steps;
}

export const skillRoof = { x: 33, y: 1.6, halfX: 4.6, halfZ: 2.4 };
export const SKILL_GAP = 1.22;
export const skillX = (i: number) => skillRoof.x + (i - 2.5) * SKILL_GAP;
export const LINE_Y = skillRoof.y + 3.05;

export const projectSpots = [new Vector3(47, 13, -5), new Vector3(57, 16.5, -9), new Vector3(71, 15, -5)];

export const homeEnd = { x: 104, y: 0.2 };

/** Where the lanterns write the 3, and the direction that runs across it. */
export const PRIZE = new Vector3(87, 12.9, -9.5);
export const PRIZE_RIGHT = new Vector3(0.86, 0, 0.51).normalize();
/** Where the stars join up for the other hackathons. */
export const STARS = new Vector3(97.2, 12.5, -5);
/** The middle of the two banners that follow. */
export const HONOURS = new Vector3(97.2, 9.0, -5);

/** The lit string: down out of the sky to the last rooftop. */
export const lanternCurve = new CatmullRomCurve3([
  new Vector3(76, 21, -13),
  new Vector3(84, 15.6, -11),
  new Vector3(92, 13, -9),
  new Vector3(99, 10, -6),
  new Vector3(103.4, 5.6, -2.2),
  new Vector3(homeEnd.x + 0.45, homeEnd.y + 1.9, 0.15),
]);

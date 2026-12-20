import { Color, Vector3 } from 'three';
import { track } from '../story';
import { SUN_DIR, homeEnd, projectSpots, skillRoof, years } from './places';

/**
 * Camera keys: story position, camera x y z, look-at x y z, field of view,
 * then how far to slide the subject across the frame (fractions of the width
 * and height) so the words have room.
 */
type Cam = [s: number, pos: [number, number, number], look: [number, number, number], fov: number, shift: [number, number]];

const p = projectSpots;

const wide: Cam[] = [
  [0.0, [-1.5, 0.95, 5.6], [0.1, 1.62, 0], 36, [0.2, 0.02]],
  [0.55, [-0.9, 1.15, 5.0], [0.05, 1.6, 0], 35, [0.2, 0]],
  [0.95, [-0.1, 1.5, 3.2], [0, 1.47, 0.2], 34, [0.2, 0]],
  [1.2, [0, 1.55, 3.0], [0, 1.47, 0.35], 33, [0.21, -0.035]],
  [1.72, [0.02, 1.55, 2.82], [0, 1.48, 0.4], 33, [0.21, -0.035]],
  [1.98, [3.4, 2.1, 5.4], [5.4, 1.5, -1], 38, [0.05, 0]],
  [2.2, [8.6, 2.5, 10.4], [10.6, 1.6, -0.5], 38, [0.12, -0.1]],
  [2.55, [12.0, 3.1, 11.8], [14.4, 2.1, -0.5], 38, [0.07, -0.12]],
  [2.85, [13.8, 3.6, 13.2], [16.6, 2.5, -0.5], 38, [0.06, -0.12]],
  [3.12, [skillRoof.x - 1.2, 3.7, 9.4], [skillRoof.x - 0.1, 3.25, 0], 36, [0, 0.1]],
  [3.8, [skillRoof.x + 0.9, 3.7, 9.2], [skillRoof.x + 0.1, 3.25, 0], 36, [0, 0.1]],
  [4.02, [skillRoof.x + 6.5, 2.7, 5.2], [skillRoof.x + 9, 8.2, -4], 44, [0, 0]],
  [4.2, [p[0].x - 1.5, p[0].y - 1.5, p[0].z + 10.2], [p[0].x, p[0].y + 0.25, p[0].z], 38, [0.2, 0]],
  [4.34, [p[0].x - 0.2, p[0].y - 1.1, p[0].z + 9.5], [p[0].x, p[0].y + 0.25, p[0].z], 38, [0.2, 0]],
  [4.48, [p[1].x - 1.5, p[1].y - 1.5, p[1].z + 10.2], [p[1].x, p[1].y + 0.25, p[1].z], 38, [0.2, 0]],
  [4.62, [p[1].x - 0.2, p[1].y - 1.1, p[1].z + 9.5], [p[1].x, p[1].y + 0.25, p[1].z], 38, [0.2, 0]],
  [4.76, [p[2].x - 1.5, p[2].y - 1.5, p[2].z + 10.2], [p[2].x, p[2].y + 0.25, p[2].z], 38, [0.2, 0]],
  [4.92, [p[2].x - 0.2, p[2].y - 1.1, p[2].z + 9.5], [p[2].x, p[2].y + 0.25, p[2].z], 38, [0.2, 0]],
  [5.1, [79, 11.5, 0], [86.2, 12.6, -10], 42, [0.16, 0]],
  [5.26, [80.1, 11.6, 1.7], [87, 12.75, -9.5], 42, [0.2, 0]],
  [5.5, [80.9, 11.6, 0.4], [87, 12.75, -9.5], 42, [0.2, 0]],
  [5.58, [91.2, 8.8, 3.8], [97.2, 12.5, -5], 42, [0.2, 0]],
  [5.74, [91.6, 8.8, 3.4], [97.2, 12.5, -5], 42, [0.2, 0]],
  [5.83, [91.4, 8.2, 3.5], [97.2, 9.6, -5], 42, [0.2, 0]],
  [5.93, [91.8, 8.2, 3.2], [97.3, 9.6, -5], 42, [0.2, 0]],
  [6.02, [homeEnd.x - 0.7, 1.85, 5.2], [homeEnd.x + 0.1, 1.6, 0], 36, [0.18, 0]],
  [7.0, [homeEnd.x - 0.3, 1.7, 4.3], [homeEnd.x + 0.1, 1.56, 0], 35, [0.18, 0]],
];

/** Phones stand further back, and stack the words under the subject. */
const tall: Cam[] = [
  [0.0, [-1.2, 0.9, 6.6], [0.1, 1.62, 0], 40, [0.06, 0.14]],
  [0.55, [-0.8, 1.1, 6.0], [0.05, 1.6, 0], 40, [0.06, 0.14]],
  [0.95, [0, 1.5, 3.9], [0, 1.47, 0.2], 40, [0, 0.19]],
  [1.2, [0, 1.54, 3.75], [0, 1.47, 0.35], 40, [0, 0.155]],
  [1.72, [0, 1.55, 3.6], [0, 1.48, 0.4], 40, [0, 0.155]],
  [1.98, [3.4, 2.1, 6.4], [5.4, 1.5, -1], 46, [0, 0.1]],
  [2.2, [9.2, 2.6, 10.5], [10.2, 1.9, -0.5], 44, [0, 0.14]],
  [2.55, [12.2, 3.2, 12.5], [13.5, 2.5, -0.5], 44, [0, 0.14]],
  [2.85, [15.4, 4.0, 15.5], [16.4, 3.2, -0.5], 46, [0, 0.14]],
  [3.12, [skillRoof.x - 3, 3.6, 7.2], [skillRoof.x - 2.6, 3.3, 0], 46, [0, 0.16]],
  [3.8, [skillRoof.x + 3, 3.6, 7.2], [skillRoof.x + 2.6, 3.3, 0], 46, [0, 0.16]],
  [4.02, [skillRoof.x + 6.5, 2.7, 6.2], [skillRoof.x + 9, 8.2, -4], 52, [0, 0]],
  [4.2, [p[0].x - 0.8, p[0].y - 1.6, p[0].z + 15], [p[0].x, p[0].y + 0.3, p[0].z], 44, [0, 0.2]],
  [4.34, [p[0].x - 0.1, p[0].y - 1.2, p[0].z + 14.4], [p[0].x, p[0].y + 0.3, p[0].z], 44, [0, 0.2]],
  [4.48, [p[1].x - 0.8, p[1].y - 1.6, p[1].z + 15], [p[1].x, p[1].y + 0.3, p[1].z], 44, [0, 0.2]],
  [4.62, [p[1].x - 0.1, p[1].y - 1.2, p[1].z + 14.4], [p[1].x, p[1].y + 0.3, p[1].z], 44, [0, 0.2]],
  [4.76, [p[2].x - 0.8, p[2].y - 1.6, p[2].z + 15], [p[2].x, p[2].y + 0.3, p[2].z], 44, [0, 0.2]],
  [4.92, [p[2].x - 0.1, p[2].y - 1.2, p[2].z + 14.4], [p[2].x, p[2].y + 0.3, p[2].z], 44, [0, 0.2]],
  [5.1, [79, 11.5, 2], [84.5, 13.4, -10], 50, [0, 0.16]],
  [5.26, [80.4, 11.6, 3.4], [87, 12.8, -9.5], 50, [0, 0.19]],
  [5.5, [80.9, 11.6, 2.4], [87, 12.8, -9.5], 50, [0, 0.19]],
  [5.58, [91.0, 8.9, 5.4], [97.2, 12.9, -5], 50, [0, 0.2]],
  [5.74, [91.4, 8.9, 5.0], [97.2, 12.9, -5], 50, [0, 0.2]],
  [5.83, [91.0, 8.6, 5.4], [97.2, 10.9, -5], 50, [0, 0.2]],
  [5.93, [91.4, 8.6, 5.0], [97.2, 10.9, -5], 50, [0, 0.2]],
  [6.02, [homeEnd.x - 0.4, 1.8, 6.4], [homeEnd.x + 0.1, 1.5, 0], 42, [0.02, 0.17]],
  [7.0, [homeEnd.x - 0.2, 1.65, 5.6], [homeEnd.x + 0.1, 1.5, 0], 42, [0.02, 0.17]],
];

const flat = (keys: Cam[]) => track(keys.map(([s, a, b, f, o]) => [s, [...a, ...b, f, ...o]]));
export const cameraWide = flat(wide);
export const cameraTall = flat(tall);

// ------------------------------------------------------------ time of day

type Hour = {
  s: number;
  top: string; mid: string; low: string;
  sun: string; sunPower: number; sunDir: Vector3;
  sky: string; ground: string; ambient: number;
  fill: string; fillPower: number;
  fog: [number, number];
  night: number; disc: number; cloud: string; cloudiness: number;
};

const high = new Vector3(-0.45, 0.85, 0.62).normalize();
const late = new Vector3(0.62, 0.62, 0.66).normalize();
const set = new Vector3(0.3, 0.13, -1).normalize();
const moon = new Vector3(-0.5, 0.62, 0.55).normalize();

const hours: Hour[] = [
  { s: 0, top: '#6f9cbc', mid: '#b9cdd2', low: '#f6dcb8', sun: '#ffd19a', sunPower: 3.1, sunDir: SUN_DIR, sky: '#d5e4ee', ground: '#b79f86', ambient: 1.55, fill: '#ffe7cf', fillPower: 1.5, fog: [5, 62], night: 0, disc: 1, cloud: '#fff1dc', cloudiness: 0.5 },
  { s: 1.1, top: '#7fabc8', mid: '#c9d9da', low: '#fbe6c4', sun: '#ffd9a6', sunPower: 3.4, sunDir: SUN_DIR, sky: '#e2ecf0', ground: '#c4ab90', ambient: 1.7, fill: '#fff0de', fillPower: 1.7, fog: [5, 66], night: 0, disc: 1, cloud: '#fff6e6', cloudiness: 0.5 },
  { s: 2.1, top: '#5c9cc6', mid: '#a5cbdc', low: '#e6ecdf', sun: '#fff0d4', sunPower: 3.3, sunDir: high, sky: '#d4e8f5', ground: '#c0ad94', ambient: 1.35, fill: '#e9f1ff', fillPower: 0.35, fog: [22, 150], night: 0, disc: 0, cloud: '#ffffff', cloudiness: 0.75 },
  { s: 3.3, top: '#5f9fca', mid: '#b4d2da', low: '#f3e6c6', sun: '#ffe2b0', sunPower: 3.3, sunDir: late, sky: '#d8e8f0', ground: '#c9b08e', ambient: 1.3, fill: '#fff0dc', fillPower: 0.4, fog: [22, 150], night: 0, disc: 0, cloud: '#fff7e8', cloudiness: 0.7 },
  { s: 4.1, top: '#2f4474', mid: '#a3647a', low: '#e8925c', sun: '#ffab62', sunPower: 2.6, sunDir: set, sky: '#e2c3bd', ground: '#a87d70', ambient: 1.5, fill: '#ffdcb8', fillPower: 1.7, fog: [24, 160], night: 0.12, disc: 1, cloud: '#ffd9a8', cloudiness: 1 },
  { s: 4.75, top: '#1f2a55', mid: '#7a4668', low: '#cf6e4c', sun: '#ff8a55', sunPower: 1.8, sunDir: set, sky: '#b394a8', ground: '#7c5f6c', ambient: 1.45, fill: '#ffd2b0', fillPower: 1.7, fog: [24, 150], night: 0.55, disc: 1, cloud: '#ffae80', cloudiness: 1 },
  { s: 5.15, top: '#0d1430', mid: '#26305a', low: '#5b4a68', sun: '#9fb4ea', sunPower: 0.7, sunDir: moon, sky: '#48568c', ground: '#2c2a40', ambient: 1.2, fill: '#ffc98a', fillPower: 0.5, fog: [20, 130], night: 1, disc: 0, cloud: '#4b4a72', cloudiness: 0.5 },
  { s: 7, top: '#0a1029', mid: '#1d274f', low: '#46405f', sun: '#a5b8ea', sunPower: 0.9, sunDir: moon, sky: '#48568c', ground: '#37304a', ambient: 1.25, fill: '#ffc07a', fillPower: 1.7, fog: [20, 130], night: 1, disc: 0, cloud: '#3d4068', cloudiness: 0.4 },
];

const rgb = (h: string) => new Color(h).toArray();
const hourTrack = track(
  hours.map((h) => [
    h.s,
    [...rgb(h.top), ...rgb(h.mid), ...rgb(h.low), ...rgb(h.sun), ...rgb(h.sky), ...rgb(h.ground), ...rgb(h.fill), ...rgb(h.cloud),
      ...h.sunDir.toArray(), h.sunPower, h.ambient, h.fillPower, ...h.fog, h.night, h.disc, h.cloudiness],
  ]),
);

export const light = {
  top: new Color(), mid: new Color(), low: new Color(), sun: new Color(), sky: new Color(), ground: new Color(), fill: new Color(), cloud: new Color(),
  dir: new Vector3(), sunPower: 0, ambient: 0, fillPower: 0, fogNear: 0, fogFar: 0, night: 0, disc: 0, cloudiness: 0,
};

/** Finathon ran for 36 hours, so here one short scroll takes the city from night, through a whole day, to the next night. */
const clock = track([[4.98, [4.98]], [5.03, [5.15]], [5.06, [5.15]], [5.085, [4.1]], [5.105, [2.1]], [5.14, [2.1]], [5.165, [3.9]], [5.185, [4.3]], [5.215, [5.15]]]);
const hand: number[] = [];
export const hourAt = (s: number) => (s > 4.98 && s < 5.215 ? clock(s, hand)[0] : s);

const buf: number[] = [];
export function updateLight(s: number) {
  hourTrack(hourAt(s), buf);
  [light.top, light.mid, light.low, light.sun, light.sky, light.ground, light.fill, light.cloud].forEach((c, i) => c.fromArray(buf, i * 3));
  light.dir.fromArray(buf, 24).normalize();
  [light.sunPower, light.ambient, light.fillPower, light.fogNear, light.fogFar, light.night, light.disc, light.cloudiness] = buf.slice(27);
}
updateLight(0);

export { years };

/**
 * The project marks, drawn once as paths in a 100 by 100 box. The kites paint
 * them on canvas and the page draws them as SVG, so the two always match.
 */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
}
export interface Mark {
  /** The paper behind the mark. */
  base: string;
  /** Lettering on the kite. */
  text: string;
  accent: string;
  shapes: Shape[];
}

const PAPER = '#fff6e4', GOLD = '#f6b21b', RED = '#cf2233', INK = '#1b1d27';
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

export const marks: Record<string, Mark> = {
  // a student reading: the open book is also a pair of raised arms
  studyflow: {
    base: '#2848a0', text: PAPER, accent: GOLD,
    shapes: [
      { d: dot(50, 20, 13), fill: GOLD },
      { d: 'M50 88C38 77 22 73 6 76V40C22 37 39 41 50 53C61 41 78 37 94 40V76C78 73 62 77 50 88Z', fill: PAPER },
      { d: 'M50 54V86', stroke: '#2848a0', width: 4 },
      { d: 'M16 52C25 51 33 53 40 58M16 63C25 62 33 64 40 69', stroke: '#2848a0', width: 4 },
      { d: 'M60 66L68 73L84 54', stroke: GOLD, width: 6.5 },
    ],
  },
  // a stopwatch with a heartbeat for its hands
  'time-pilot-aid': {
    base: '#fbeedb', text: PAPER, accent: RED,
    shapes: [
      { d: 'M41 3H59V12H41Z', fill: INK },
      { d: 'M50 12V20', stroke: INK, width: 8 },
      { d: 'M79 22L86 29', stroke: INK, width: 8 },
      { d: dot(50, 57, 37), fill: RED },
      { d: dot(50, 57, 28.5), fill: '#fff8ec' },
      { d: 'M12 58H33L41 41L52 75L60 58H88', stroke: INK, width: 6.5 },
    ],
  },
  // an A that is a mountain, with the route going round it
  averra: {
    base: '#0f4a3c', text: PAPER, accent: GOLD,
    shapes: [
      { d: 'M50 8L92 90H72L50 45L28 90H8Z', fill: PAPER },
      { d: 'M5 60C22 84 66 80 88 41', stroke: '#0f4a3c', width: 15 },
      { d: 'M5 60C22 84 66 80 88 41', stroke: GOLD, width: 7 },
      { d: dot(89, 36, 9), fill: GOLD },
      { d: dot(89, 36, 3.4), fill: '#0f4a3c' },
    ],
  },
};

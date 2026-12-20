import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import { Color, Vector3 } from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

interface Props {
  /** Fill in both ends each frame. Return false to hide the thread. */
  ends: (a: Vector3, b: Vector3) => boolean | void;
  sag?: number;
  width?: number;
  color?: string;
  points?: number;
  /** Bow sideways and shimmer, as a string does in wind. */
  wind?: number;
  /** 0 to 1, for threads that come and go. */
  fade?: () => number;
}

/** Kite string between two moving points. */
export function Thread({ ends, sag = 0.1, width = 1.6, color = '#fff8ea', points = 28, wind = 0, fade }: Props) {
  const size = useThree((s) => s.size);
  const { line, flat, a, b } = useMemo(() => {
    const g = new LineGeometry();
    const flat = new Float32Array(points * 3);
    g.setPositions(flat);
    const m = new LineMaterial({ color: new Color(color).getHex(), linewidth: width, transparent: true, opacity: 0.92, fog: true });
    const line = new Line2(g, m);
    line.frustumCulled = false;
    line.layers.set(1); // left out of reflections
    return { line, flat, a: new Vector3(), b: new Vector3() };
  }, [color, width, points]);

  useFrame(({ clock }) => {
    line.visible = ends(a, b) !== false;
    if (fade) {
      line.material.opacity = 0.92 * fade();
      if (line.material.opacity < 0.01) line.visible = false;
    }
    if (!line.visible) return;
    const len = a.distanceTo(b), t = clock.elapsedTime;
    for (let i = 0; i < points; i++) {
      const u = i / (points - 1), k = 4 * u * (1 - u);
      flat[i * 3] = a.x + (b.x - a.x) * u + k * wind * len * (0.5 + 0.2 * Math.sin(t * 0.7 + u * 3));
      flat[i * 3 + 1] = a.y + (b.y - a.y) * u - k * sag * len + k * wind * 0.05 * Math.sin(t * 5 + u * 14);
      flat[i * 3 + 2] = a.z + (b.z - a.z) * u;
    }
    // write straight into the instanced buffer: no allocation per frame
    const arr = (line.geometry.attributes.instanceStart as unknown as { data: { array: Float32Array; needsUpdate: boolean } }).data;
    for (let i = 0; i < points - 1; i++) arr.array.set(flat.subarray(i * 3, i * 3 + 6), i * 6);
    arr.needsUpdate = true;
    line.material.resolution.set(size.width, size.height);
  });
  return <primitive object={line} />;
}

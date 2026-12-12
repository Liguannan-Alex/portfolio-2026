import { trees, lampPosts, props } from "./layout.ts";
import { locations, worldObstacles } from "./driving.ts";
import { ipObstacles, exhibits } from "./merchandise.ts";
import { paths, outline } from "./guide.ts";
import { isCareerGround } from "./career.ts";

export const beds = [
  ...trees.map(([x, z]) => [x, z] as const),
  [-5.8, 4],
  [-4.3, 2.08],
  [3.54, 2.33],
  [5.48, 4.22],
  [-5.5, -1.49],
  [5.46, -1.4],
  [-6.75, 11.25],
  [0.94, 13.8],
  [-7.67, 4.06],
  [9.42, 18.77],
  [18.23, 20.35],
  [17.41, 22.38],
  [17.7, 28.5],
  [11.3, 29.22],
  [21.67, -1.45],
  [32.91, -2.65],
  [-10.3, -12.23],
  [-23.78, -14.92],
  [-18.64, 18.7],
  [-5.38, 17.46],
  [-20.25, 2.45],
  [-29.75, 4.76],
  [0.18, -16.11],
  [31.58, -17.19],
  [10.43, -21.3],
  [-8.02, 1.9],
] as const;
export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const segments = paths.flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const [a, b] = line[i],
      dx = x - a,
      dz = z - b;
    return { a, b, dx, dz, inv: 1 / (dx * dx + dz * dz) };
  }),
);
const boxes = [
  ...worldObstacles,
  ...props,
  ...ipObstacles,
  { x: 5, z: 16, w: 3.4, d: 5.5 },
  { x: -26, z: 1, w: 8.6, d: 3.2 },
  { x: 14, z: 20, w: 7.9, d: 2.5 },
];
const pads = [...locations, ...exhibits].map((p) => (p.id === "about" ? [0, 7] : [p.x, p.z]));
export function verge(x: number, z: number) {
  let min = Infinity;
  for (const { a, b, dx, dz, inv } of segments) {
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) * inv));
    const u = x - a - t * dx,
      v = z - b - t * dz;
    min = Math.min(min, u * u + v * v);
  }
  let d = Math.sqrt(min) - 2.25;
  for (const [a, b] of pads) d = Math.min(d, Math.sqrt((x - a) ** 2 + (z - b) ** 2) - 4.05);
  return d;
}
function inland(x: number, z: number) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [a, b] = outline[j],
      [c, d] = outline[i];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}
export function canPlant(x: number, z: number, margin: number) {
  if (!inland(x, z) || isCareerGround(x, z) || verge(x, z) < margin) return false;
  for (const box of boxes)
    if (Math.abs(x - box.x) < box.w * 0.5 + margin && Math.abs(z - box.z) < box.d * 0.5 + margin)
      return false;
  for (const [a, b] of lampPosts)
    if ((a - x) ** 2 + (b - z) ** 2 < (0.36 + margin) ** 2) return false;
  for (const [a, b] of trees) if ((a - x) ** 2 + (b - z) ** 2 < (0.23 + margin) ** 2) return false;
  return true;
}
export function moisture(x: number, z: number) {
  return Math.min(
    1,
    Math.max(
      0,
      0.46 +
        0.18 * Math.sin(1.28 * x + z * 0.32) +
        0.19 * Math.sin(0.67 * z - 0.72 * x) +
        0.11 * Math.cos(2.69 * x - 1.31 * z) +
        0.085 * Math.cos(3.7 * z + 3.54 * x),
    ),
  );
}
export type Plant = {
  x: number;
  z: number;
  kind: number;
  size: number;
  shade: number;
  angle: number;
  margin: number;
};
export function groundPlan() {
  const rnd = seeded(2588),
    plants: Plant[] = [];
  const add = (kind: number, x: number, z: number, size: number, shade: number, margin: number) => {
    if (canPlant(x, z, margin))
      plants.push({
        kind,
        x,
        z,
        size:
          size *
          ((x > -5.86 && x < -2.16 && z > 2.68 && z < 5.42) ||
          (x > 1.98 && x < 5.13 && z > 4.05 && z < 6.65)
            ? 0.52
            : 1),
        shade,
        margin,
        angle: rnd() * 6.28318,
      });
  };
  // Wild drifts, not a uniform carpet. Lower blades along the pavement.
  for (let i = 0; i < 75000; i++) {
    const x = rnd() * 76 - 39,
      z = rnd() * 74 - 37,
      m = moisture(x, z);
    if (rnd() > 0.22 + m * 0.92) continue;
    const d = verge(x, z);
    if (d < 0.038) continue;
    add(
      0,
      x,
      z,
      (0.48 + m * 0.86) * (0.57 + rnd() * 0.8) * Math.min(1, 0.43 + d * 1.03),
      0.71 + 0.42 * m + rnd() * 0.18,
      0.038,
    );
  }
  for (let i = 0; i < 495; i++) {
    const x = rnd() * 69 - 34.5,
      z = rnd() * 66 - 33;
    if (!canPlant(x, z, 0.19)) continue;
    const near = verge(x, z) < 1.8;
    const type = i % 13 === 0 ? 6 : i % 4 === 1 ? 4 : i % 9 === 0 ? 5 : i % 2 === 0 ? 3 : 2;
    for (let j = 0; j < 4 + Math.floor(rnd() * 4); j++) {
      const r = rnd() * (near ? 0.86 : 1.6),
        a = rnd() * 6.283;
      add(
        type,
        x + Math.cos(a) * r,
        z + Math.sin(a) * r,
        (0.38 + rnd() * 0.43) * (near ? 1.18 : 1),
        0.66 + rnd() * 0.45,
        0.22,
      );
    }
  }
  for (let i = 0; i < beds.length; i++) {
    const [x, z] = beds[i];
    const underTree = i < trees.length;
    const baseColor = underTree ? i % 3 : (i + 1) % 3;
    const tilt = rnd() * 6.28,
      ar = rnd() * 0.75 + 0.93;
    // A central shrub surrounded by sword ferns, broad leaves, seed heads and flowers.
    for (let k = 0; k < 9; k++) {
      const a = tilt + k * 2.4,
        r = rnd() * 0.8 + 0.18;
      add(
        7,
        x + Math.cos(a) * r,
        z + Math.sin(a) * r * 0.79,
        (0.48 + 0.5 * rnd()) * (underTree ? 1.05 : 0.83),
        0.59 + rnd() * 0.45,
        0.54,
      );
    }
    for (let k = 0; k < 46; k++) {
      const a = tilt + 2.4 * k,
        r = Math.sqrt(rnd()) * ar;
      const x1 = x + Math.cos(a) * r * 1.49,
        z1 = z + Math.sin(a) * r * 0.92;
      const kind = k % 8 === 0 ? 1 : k % 6 === 0 ? 3 : 2;
      add(kind, x1, z1, (0.44 + rnd() * 0.87) * (kind === 3 ? 0.84 : 1), 0.66 + 0.48 * rnd(), 0.35);
    }
    for (let group = 0; group < 4; group++) {
      const a = tilt + 1.65 * group;
      const ox = x + Math.cos(a) * ar * 0.85,
        oz = z + Math.sin(a) * ar * 0.72;
      const species = group === 0 ? 4 : group === 1 ? 4 + baseColor : group === 2 ? 5 : 4 + (i % 3);
      for (let j = 0; j < (underTree ? 4 : 6); j++) {
        const b = 2.4 * j,
          r = 0.52 * Math.sqrt(rnd());
        add(
          species,
          ox + Math.cos(b) * r,
          oz + Math.sin(b) * r,
          0.63 + rnd() * 0.57,
          0.79 + 0.32 * rnd(),
          0.25,
        );
      }
    }
  }
  for (let i = 0; i < 11300; i++) {
    const x = rnd() * 48 - 25,
      z = -36 - rnd() * 18;
    const d = verge(x, z);
    if (d < 0.05 || rnd() > 0.31 + 0.76 * moisture(x, z)) continue;
    add(
      i % 42 === 0 ? 4 : i % 31 === 0 ? 3 : 0,
      x,
      z,
      (0.65 + 0.51 * rnd()) * Math.min(1, d + 0.4),
      0.79 + 0.31 * rnd(),
      0.08,
    );
  }
  return plants;
}

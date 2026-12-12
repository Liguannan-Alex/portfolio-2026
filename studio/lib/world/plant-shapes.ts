import * as T from "three";
import { seedRandom } from "./scenery";
const { Vector3: V, Color: C } = T;
type V3 = T.Vector3;
const tau = 2 * Math.PI;
const up = new V(0, 1, 0);
export function radial(angle: number, radius: number, y: number) {
  return new V(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
}

// Small indexed botanical meshes, each reused across a stand. The ridge and the edge
// of a leaf have separate light values so its form survives at oblique camera angles.
export class Surface {
  xyz: number[] = [];
  shade: number[] = [];
  indices: number[] = [];
  vertex(p: V3, color: T.Color, k = 1) {
    this.xyz.push(p.x, p.y, p.z);
    this.shade.push(color.r * k, color.g * k, color.b * k);
    return this.xyz.length / 3 - 1;
  }
  triangle(i: number, j: number, k: number) {
    this.indices.push(i, j, k);
  }
  quad(i: number, j: number, k: number, l: number) {
    this.indices.push(i, j, k, i, k, l);
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.shade, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.boundingSphere!.radius += 0.22;
    return g;
  }
  // Tapered tubes with parallel-transport frames and an irregular bark profile.
  limb(points: V3[], radii: number[], c: T.Color, sides = 7, grain = 0.2) {
    let tangent = up.clone(),
      u = new V(1, 0, 0);
    let row = 0;
    for (let j = 0; j < points.length; j++) {
      tangent
        .subVectors(points[Math.min(j + 1, points.length - 1)], points[Math.max(j - 1, 0)])
        .normalize();
      if (Math.abs(u.dot(tangent)) > 0.97) u.set(0, 0, 1);
      u.addScaledVector(tangent, -tangent.dot(u)).normalize();
      const v = new V().crossVectors(tangent, u).normalize();
      row = this.xyz.length / 3;
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides + 0.13 * j;
        const d =
          grain *
          (0.51 * Math.cos(3 * a + 0.1 * j) +
            0.32 * Math.sin(7 * a + 3) +
            0.2 * Math.sin(11 * a + 0.08 * j));
        const r = radii[j] * (1 + d * 0.36);
        const pos = points[j]
          .clone()
          .addScaledVector(u, r * Math.cos(a))
          .addScaledVector(v, r * Math.sin(a));
        this.vertex(pos, c, Math.max(0.15, 1 + d) * (0.67 + (0.33 * j) / (points.length - 1)));
      }
      if (j > 0)
        for (let i = 0; i < sides; i++) {
          const a = row + i,
            b = row + ((i + 1) % sides);
          this.quad(a - sides, b - sides, b, a);
        }
    }
    for (let i = 1; i < sides - 1; i++) this.triangle(row, row + i, row + i + 1);
  }
  // Curved and folded lamina, anchored by the narrow end. Unit is metres.
  leaf(root: V3, delta: V3, halfWidth: number, bow: number, twist: number, c: T.Color) {
    const side = new V(-delta.z, 0, delta.x)
      .normalize()
      .applyAxisAngle(delta.clone().normalize(), twist);
    const at = (t: number) => root.clone().addScaledVector(delta, t);
    const b = at(0.36);
    b.y += bow * 0.91;
    const m = at(0.66);
    m.y += bow;
    const fold = halfWidth * 0.31;
    const w = (p: V3, n: number) =>
      p
        .clone()
        .addScaledVector(side, halfWidth * n)
        .addScaledVector(up, -fold);
    const j = this.vertex(root, c, 0.46);
    this.vertex(w(b, -1), c, 0.8);
    this.vertex(w(b, 1), c, 0.7);
    this.vertex(m, c, 1.11);
    this.vertex(w(m, -0.87), c, 0.96);
    this.vertex(w(m, 0.87), c, 0.85);
    this.vertex(at(1), c, 1.18);
    this.triangle(j, j + 1, j + 3);
    this.triangle(j, j + 3, j + 2);
    this.triangle(j + 1, j + 4, j + 3);
    this.triangle(j + 2, j + 3, j + 5);
    this.triangle(j + 4, j + 6, j + 3);
    this.triangle(j + 3, j + 6, j + 5);
  }
  // Curved blade or narrow stem with a fixed base, a half-lit middle and bright tip.
  blade(p: V3, d: V3, angle: number, w: number, arc: number, c: T.Color) {
    const width = radial(angle + Math.PI / 2, w, 0);
    const m = p.clone().addScaledVector(d, 0.44);
    m.y += arc;
    const j = this.vertex(p.clone().sub(width), c, 0.32);
    this.vertex(p.clone().add(width), c, 0.45);
    this.vertex(m.clone().addScaledVector(width, -0.74), c, 0.84);
    this.vertex(m.clone().addScaledVector(width, 0.74), c, 0.95);
    this.vertex(p.clone().add(d), c, 1.28);
    this.quad(j, j + 1, j + 3, j + 2);
    this.triangle(j + 2, j + 3, j + 4);
  }
  flower(
    center: V3,
    normal: V3,
    size: number,
    count: number,
    color: T.Color,
    disc: T.Color,
    rng: () => number,
  ) {
    const u = new V(1, 0, 0).cross(normal).normalize(),
      v = new V().crossVectors(normal, u);
    const axis = (a: number) =>
      u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    const phase = rng() * tau;
    for (let i = 0; i < count; i++) {
      const a = phase + (i * tau) / count,
        dir = axis(a),
        side = axis(a + Math.PI / 2);
      const radius = size * (0.86 + 0.25 * rng());
      const width = radius * (count < 7 ? 0.43 : 0.28);
      const tint = color.clone().multiplyScalar(0.8 + 0.36 * rng());
      const inner = center.clone().addScaledVector(dir, radius * 0.1);
      const shoulder = center
        .clone()
        .addScaledVector(dir, radius * 0.64)
        .addScaledVector(normal, radius * (0.08 + rng() * 0.18));
      const tip = center
        .clone()
        .addScaledVector(dir, radius)
        .addScaledVector(normal, radius * (0.01 + rng() * 0.33));
      const j = this.vertex(inner, tint, 0.58);
      this.vertex(shoulder.clone().addScaledVector(side, -width), tint, 0.97);
      this.vertex(shoulder.clone().addScaledVector(normal, -width * 0.26), tint, 0.81);
      this.vertex(shoulder.clone().addScaledVector(side, width), tint, 1.06);
      this.vertex(tip.clone().addScaledVector(side, -width * 0.48), tint, 1.12);
      this.vertex(tip.clone().addScaledVector(side, width * 0.48), tint, 1.13);
      this.triangle(j, j + 1, j + 2);
      this.triangle(j, j + 2, j + 3);
      this.triangle(j + 1, j + 4, j + 2);
      this.triangle(j + 2, j + 4, j + 5);
      this.triangle(j + 2, j + 5, j + 3);
    }
    const j = this.vertex(center.clone().addScaledVector(normal, size * 0.29), disc, 1.45);
    for (let i = 0; i < 8; i++)
      this.vertex(
        center
          .clone()
          .addScaledVector(axis((i * tau) / 8), size * 0.295)
          .addScaledVector(normal, 0.065 * size),
        disc,
        i % 2 ? 0.82 : 1.11,
      );
    for (let i = 0; i < 8; i++) this.triangle(j, j + 1 + i, j + 1 + ((i + 1) % 8));
  }
}

// The geometry has an actual central shoot, secondary stems and asymmetrical leaves.
// Different tree species share the wind field but not the shape or color palette.
export function twig(kind: number, seed: number) {
  const s = new Surface(),
    rng = seedRandom(seed),
    stem = new C("#5b4230"),
    green = kind === 0 || kind === 3;
  const spine = (t: number) => new V(0.08 * Math.sin(3 * t), 0.99 * t, 0.12 * t * t);
  s.limb([spine(0), spine(0.47), spine(1)], [0.017, 0.009, 0.002], stem, 4);
  const n = kind === 3 ? 7 : 6;
  for (let i = 0; i < n; i++) {
    const t = 0.09 + (0.79 * i) / n,
      angle = i * 2.397 + seed * 0.9;
    const base = spine(t),
      len = (0.24 + 0.21 * rng()) * (1 - 0.39 * t);
    const end = radial(angle, len, 0.12 + rng() * 0.17);
    s.limb([base, base.clone().add(end)], [0.007, 0.001], stem, 3);
    for (let j = 0; j < 4; j++) {
      const root = base.clone().addScaledVector(end, 0.24 + j * 0.25);
      const a = angle + (j === 3 ? 0.1 : (j % 2 ? -1 : 1) * (0.67 + rng() * 0.58));
      const size = (kind === 3 ? 0.22 : 0.191) * (0.82 + 0.59 * rng());
      const d = radial(a, size, 0.14 * rng() - 0.035);
      const tint = green
        ? new C().setHSL(
            0.205 + 0.075 * rng(),
            0.48 + 0.25 * rng(),
            0.281 + 0.185 * t + 0.068 * rng(),
          )
        : kind === 1
          ? new C(["#df8a78", "#fbaba3", "#ffcfbb", "#cb6e77"][Math.floor(4 * rng())])
          : new C().setHSL(0.041 + 0.06 * rng(), 0.83, 0.396 + 0.125 * t + 0.064 * rng());
      s.leaf(root, d, size * (kind === 2 ? 0.21 : 0.288), size * 0.21, (rng() - 0.5) * 1.2, tint);
    }
  }
  if (kind === 1) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        pt = spine(0.57 + i * 0.06).add(radial(a, 0.16 + rng() * 0.15, 0.06));
      s.flower(
        pt,
        radial(a, 0.64, 0.8).normalize(),
        0.082 + rng() * 0.028,
        5,
        new C(i % 2 ? "#ffdfdb" : "#ffc9c4"),
        new C("#c86057"),
        rng,
      );
    }
  }
  return s.finish();
}

export function groundPlant(species: number, seed: number) {
  const s = new Surface(),
    rng = seedRandom(seed);
  if (species === 0) {
    // Perennial meadow grass in uneven tussocks.
    for (let i = 0; i < 8; i++) {
      const a = 2.4 * i + rng() * 0.55,
        h = 0.12 + rng() * 0.26;
      const col = new C().setHSL(0.221 + 0.073 * rng(), 0.51 + 0.17 * rng(), 0.316 + 0.09 * rng());
      s.blade(
        radial(a, rng() * 0.068, 0.0),
        radial(a, 0.038 + 0.45 * h, h * (0.7 + rng() * 0.34)),
        a,
        0.008 + rng() * 0.011,
        h * 0.16,
        col,
      );
    }
  } else if (species === 1) {
    // A fern rosette with staggered pairs of pinnae.
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        r = 0.39 + 0.24 * rng(),
        h = 0.22 + 0.18 * rng();
      const at = (t: number) => radial(a, r * t, h * t + 0.21 * Math.sin(t * 2.6));
      s.limb([at(0), at(0.33), at(0.67), at(1)], [0.009, 0.007, 0.005, 0.002], new C("#758645"), 3);
      for (let k = 0; k < 6; k++)
        for (const side of [-1, 1]) {
          const t = 0.19 + 0.125 * k + 0.019 * side;
          const l = (0.085 + 0.095 * Math.sin(t * 3.61)) * (1 - 0.31 * t);
          s.leaf(
            at(t),
            radial(a + side * 1.13, l, 0.012),
            l * 0.221,
            l * 0.21,
            side * 0.31,
            new C().setHSL(0.206 + 0.062 * rng(), 0.53, 0.245 + t * 0.165),
          );
        }
    }
  } else if (species === 2) {
    // Broad, waxy understory foliage.
    for (let i = 0; i < 12; i++) {
      const a = 2.4 * i,
        h = 0.085 + 0.32 * rng(),
        r = 0.18 + 0.25 * rng();
      s.leaf(
        new V(),
        radial(a, r, h),
        r * 0.215,
        0.09 + rng() * 0.09,
        rng() - 0.5,
        new C().setHSL(0.258 + 0.11 * rng(), 0.5 + 0.24 * rng(), 0.24 + 0.18 * rng()),
      );
    }
  } else if (species === 3) {
    for (let i = 0; i < 12; i++) {
      const a = 2.4 * i;
      s.blade(
        new V(),
        radial(a, 0.06 + rng() * 0.29, 0.28 + rng() * 0.32),
        a,
        0.011,
        0.086,
        new C("#839841"),
      );
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 2.39,
        h = 0.55 + 0.34 * rng(),
        dir = radial(a, 0.13 + rng() * 0.09, h);
      const p = dir.clone().multiplyScalar(0.65);
      p.x -= 0.023;
      s.limb([new V(), p, dir], [0.006, 0.005, 0.0025], new C("#ad994d"), 3);
      for (let i = 0; i < 9; i++) {
        const base = p.clone().lerp(dir, 0.1 * i);
        s.blade(base, radial(i * 2.4, 0.024, 0.074), i * 2.4, 0.012, 0.007, new C("#dcc279"));
      }
    }
  } else {
    // Daisy, cosmos and a slender upright raceme.
    const lupine = species === 6;
    const stems = lupine ? 2 : 3;
    for (let i = 0; i < stems; i++) {
      const a = i * 2.39 + seed * 0.26,
        stemColor = new C("#4b762d"),
        size = lupine ? 0.051 : 0.092 + rng() * 0.048;
      const height = 0.5 + 0.38 * rng() + (lupine ? 0.12 : 0);
      const base = radial(a, 0.027, 0),
        mid = radial(a + 0.27, 0.081, height * 0.55),
        top = radial(a, 0.155 + 0.181 * rng(), height);
      s.limb([base, mid, top], [0.01, 0.007, 0.004], stemColor, 4);
      for (let j = 0; j < 6; j++) {
        const side = a + j * 2.4,
          t = 0.11 + j * 0.127;
        const from =
          t < 0.55 ? base.clone().lerp(mid, t / 0.55) : mid.clone().lerp(top, (t - 0.55) / 0.45);
        s.leaf(
          from,
          radial(side, 0.095 + 0.07 * rng(), 0.047 + rng() * 0.085),
          0.03,
          0.044,
          0.18,
          new C("#609335"),
        );
      }
      if (lupine) {
        for (let j = 0; j < 7; j++) {
          const t = 0.28 + j * 0.115;
          s.flower(
            mid.clone().lerp(top, t),
            radial(j * 2.4, 0.76, 0.63).normalize(),
            size * (1.22 - 0.58 * t),
            5,
            new C().setHSL(0.684 + 0.04 * rng(), 0.58, 0.59 + t * 0.18),
            new C("#fff0dc"),
            rng,
          );
        }
      } else {
        const color = species === 4 ? "#fff8e6" : i === 2 ? "#ffc347" : "#ff7950";
        s.flower(
          top,
          radial(a + 0.33, 0.22 + rng() * 0.65, 0.96).normalize(),
          size,
          species === 4 ? 11 : 7,
          new C(color),
          new C("#ffab12"),
          rng,
        );
      }
    }
  }
  return s.finish();
}

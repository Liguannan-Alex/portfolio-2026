import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type XYZ = [number, number, number];
export const sides = [-1, 1] as const;
export const tau = Math.PI * 2;
const vec = ([x, y, z]: XYZ) => new T.Vector3(x, y, z);

// Rows are longitudinal stations, with the nose of the car pointing down -Z.
// Shape-preserving cubic interpolation avoids overshooting wheel arches and panel edges.
export function section(rows: number[][], z: number) {
  const i = Math.max(
    0,
    Math.min(
      rows.length - 2,
      rows.findLastIndex((r) => z >= r[0]),
    ),
  );
  const a = rows[i],
    b = rows[i + 1],
    d = b[0] - a[0],
    t = T.MathUtils.clamp((z - a[0]) / d, 0, 1);
  const slope = (i: number, k: number) =>
    (rows[i + 1][k] - rows[i][k]) / (rows[i + 1][0] - rows[i][0]);
  const tangent = (i: number, k: number) => {
    if (!i || i === rows.length - 1) return slope(i ? i - 1 : 0, k);
    const f = slope(i - 1, k),
      g = slope(i, k);
    return f * g <= 0 ? 0 : (2 * f * g) / (f + g);
  };
  return a.slice(1).map((v, j) => {
    const k = j + 1;
    return (
      v +
      (b[k] - v) * t * t * (3 - 2 * t) +
      d * t * (1 - t) * ((1 - t) * tangent(i, k) - t * tangent(i + 1, k))
    );
  });
}

// A single draw per finish for each rigid part. Shared geometries on the other
// three wheels inherit the same material without flattening their articulation.
export function bodywork() {
  const sets = new Map<T.Material, T.BufferGeometry[]>();
  const add = (m: T.Material, g: T.BufferGeometry) => {
    const list = sets.get(m) ?? [];
    list.push(g);
    sets.set(m, list);
  };
  function surface(m: T.Material, rows: XYZ[][]) {
    const geometry = new T.BufferGeometry(),
      faces: number[] = [];
    const n = rows[0].length;
    for (let r = 1; r < rows.length; r++)
      for (let c = 1; c < n; c++) {
        const i = r * n + c;
        faces.push(i - n - 1, i - n, i, i - n - 1, i, i - 1);
      }
    geometry.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
    geometry.setIndex(faces);
    // Average slopes, not triangle areas. A dense wheel arch next to a long
    // panel should not imprint triangular streaks in the clear-coat reflections.
    const normals: number[] = [];
    const along = (a: XYZ, p: XYZ, b: XYZ) =>
      vec(b)
        .sub(vec(p))
        .normalize()
        .add(vec(p).sub(vec(a)).normalize());
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < n; c++) {
        const line = rows[r],
          q = line[c];
        const u = along(line[c - 1] ?? q, q, line[c + 1] ?? q);
        const v = along(rows[r - 1]?.[c] ?? q, q, rows[r + 1]?.[c] ?? q);
        normals.push(...u.cross(v).normalize().toArray());
      }
    }
    geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    add(m, geometry);
  }
  function panel(m: T.Material, points: XYZ[]) {
    const p = new T.BufferGeometry(),
      idx: number[] = [];
    for (let i = 2; i < points.length; i++) idx.push(0, i - 1, i);
    p.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    p.setIndex(idx);
    p.computeVertexNormals();
    add(m, p);
  }
  function block(m: T.Material, p: XYZ, size: XYZ, round = 0, rot: XYZ = [0, 0, 0]) {
    const g = round ? new RoundedBoxGeometry(...size, 2, round) : new T.BoxGeometry(...size);
    g.rotateX(rot[0])
      .rotateY(rot[1])
      .rotateZ(rot[2])
      .translate(...p);
    add(m, g);
  }
  function oval(m: T.Material, p: XYZ, r: XYZ, angle = 0) {
    add(
      m,
      new T.SphereGeometry(1, 20, 10)
        .scale(...r)
        .rotateY(angle)
        .translate(...p),
    );
  }
  function pipe(m: T.Material, path: XYZ[], r: number, curve = false, closed = false) {
    if (curve) {
      const spline = new T.CatmullRomCurve3(path.map(vec), closed);
      add(m, new T.TubeGeometry(spline, Math.max(12, path.length), r, 6, closed));
      return;
    }
    for (let i = 1; i < path.length; i++) {
      const a = vec(path[i - 1]),
        b = vec(path[i]),
        dir = b.clone().sub(a);
      if (dir.length() < 1e-5) continue;
      const g = new T.CylinderGeometry(r, r, dir.length() + 0.001, 7);
      const mid = a.lerp(b, 0.5);
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()),
      );
      add(m, g.translate(mid.x, mid.y, mid.z));
    }
  }
  function ring(m: T.Material, p: XYZ, r: number, thick: number, axis: "x" | "z" = "x") {
    const g = new T.TorusGeometry(r, thick, 8, 52);
    if (axis === "x") g.rotateY(Math.PI / 2);
    add(m, g.translate(...p));
  }
  function cylinder(m: T.Material, p: XYZ, r: number, h: number, axis: "x" | "z" = "x") {
    const g = new T.CylinderGeometry(r, r, h, 48, 1);
    if (axis === "x") g.rotateZ(Math.PI / 2);
    else g.rotateX(Math.PI / 2);
    add(m, g.translate(...p));
  }
  function bake(name: string) {
    const root = new T.Group();
    root.name = name;
    for (const [m, parts] of sets) {
      const packed = parts.map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute("uv"));
      const geo = mergeGeometries(packed, false);
      const mesh = new T.Mesh(geo, m);
      mesh.name = name + " / " + m.name;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
      new Set([...packed, ...parts]).forEach((g) => g.dispose());
    }
    sets.clear();
    return root;
  }
  return { surface, panel, block, oval, pipe, ring, cylinder, bake };
}
export type Coachwork = ReturnType<typeof bodywork>;
export function finishes(sky: T.Texture, color: string, future: boolean) {
  const metal = (
    name: string,
    c: string,
    metalness: number,
    roughness: number,
    envMapIntensity = 0.57,
  ) => {
    const mat = new T.MeshStandardMaterial({
      color: c,
      roughness,
      metalness,
      envMap: sky,
      envMapIntensity,
      side: T.DoubleSide,
    });
    mat.name = name;
    return mat;
  };
  const led = (name: string, c: string) => {
    const mat = new T.MeshBasicMaterial({ color: c, toneMapped: false, side: T.DoubleSide });
    mat.name = name;
    return mat;
  };
  const paint = new T.MeshPhysicalMaterial({
    color,
    metalness: future ? 0.62 : 0.46,
    roughness: 0.255,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    envMap: sky,
    envMapIntensity: 0.69,
    side: T.DoubleSide,
  });
  paint.name = "lacquer";
  return {
    paint,
    glass: metal("panoramic glass", future ? "#1c1239" : "#0c2231", 0.57, 0.128, 0.41),
    black: metal("carbon", "#111b24", 0.39, 0.31, 0.26),
    trim: metal("black chrome", "#273546", 0.74, 0.23, 0.44),
    rubber: metal("tyres", "#101218", 0.04, 0.74, 0.12),
    chrome: metal("alloy", "#e5e9f1", 0.84, 0.235, 0.82),
    dark: metal("intake", "#04060a", 0.03, 0.68, 0.06),
    gold: metal("bronze", "#ffb648", 0.72, 0.21, 0.8),
    caliper: metal("calipers", "#f32c16", 0.27, 0.32),
    white: led("DRL", future ? "#baffff" : "#f1feff"),
    accent: led("light line", future ? "#50ffe7" : "#bde6ff"),
    stop: led("tail light", "#fe2035"),
    amber: led("indicator", "#ff9f1f"),
  };
}
export type Trim = ReturnType<typeof finishes>;

import * as THREE from "three";
import { paths } from "./guide";
import { destinations as locations } from "./guide";
import { trees, lampPosts } from "./layout";
import { isCareerGround } from "./career";
import { type Plant, seeded, verge } from "./planting";

// Paving is drawn once in world coordinates. The vehicle, the guide and the visible road share a centerline.
export function courtyard(geo: THREE.BufferGeometry, plants: Plant[]) {
  let seed = 39065;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const canvas = document.createElement("canvas");
  canvas.width = 3072;
  canvas.height = 3584;
  const c = canvas.getContext("2d")!;
  const ratio = canvas.width / 84;
  c.scale(ratio, ratio);
  c.translate(42, 57);
  const disc = (x: number, y: number, r: number, t: string) => {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = t;
    c.fill();
  };
  const pool = (x: number, y: number, rx: number, ry: number, t: string, alpha = 1) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    c.globalAlpha = alpha;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, t);
    g.addColorStop(0.42, t + "91");
    g.addColorStop(1, t + "00");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  c.fillStyle = "#659661";
  c.fillRect(-42, -57, 84, 98);
  for (let i = 0; i < 500; i++)
    pool(
      random() * 84 - 42,
      random() * 84 - 42,
      random() * 6 + 2,
      random() * 5 + 1,
      i % 2 ? "#c6cb58" : "#115b54",
      0.42,
    );
  // Mossy variations below the grass. Kept in the ground texture to avoid extra draw calls.
  const scatter = seeded(12531);
  for (let i = 0; i < 17500; i++) {
    const x = scatter() * 80 - 40,
      z = scatter() * 80 - 40;
    c.fillStyle = i % 3 ? "#204c3820" : "#dfec8f38";
    c.beginPath();
    c.ellipse(
      x,
      z,
      0.029 + 0.09 * scatter(),
      0.016 + 0.036 * scatter(),
      scatter() * Math.PI,
      0,
      2 * Math.PI,
    );
    c.fill();
  }
  for (let i = 0; i < 78; i++)
    pool(
      scatter() * 52 - 26,
      -36 - scatter() * 19,
      scatter() * 6 + 1,
      scatter() * 4 + 1,
      i % 3 ? "#c6cb58" : "#115b54",
      0.39,
    );
  const stroke = (width: number, t: string) => {
    c.lineWidth = width;
    c.strokeStyle = t;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();
    for (const points of paths) {
      c.moveTo(points[0][0], points[0][1]);
      for (const p of points.slice(1)) c.lineTo(p[0], p[1]);
    }
    c.stroke();
  };
  stroke(4.52, "#345e47");
  stroke(4.39, "#96724e");
  stroke(4.28, "#f1c996");
  stroke(3.94, "#a36b43");
  stroke(3.84, "#d9995e");
  stroke(3.52, "#e2a569");
  for (const line of paths)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        dx = line[i][0] - x,
        dz = line[i][1] - z;
      const d = Math.hypot(dx, dz);
      c.save();
      c.translate(x, z);
      c.rotate(Math.atan2(dz, dx));
      for (const s of [-1, 1]) {
        for (let j = 0.4; j < d - 0.5; j += 0.72) {
          c.fillStyle = "#7f563cb8";
          c.fillRect(j, s * 2.065 - 0.085, 0.038, 0.17);
        }
        for (let j = 0; j < d * 6; j++)
          pool(random() * d, (1.77 + random() * 0.26) * s, 0.24, 0.07, "#9d623d", 0.22);
      }
      c.restore();
    }
  for (const place of locations) {
    const x = place.id === "about" ? 0 : place.x,
      y = place.id === "about" ? 7 : place.z;
    disc(x, y, 4.05, "#775240");
    disc(x, y, 3.96, "#f0c391");
    disc(x, y, 3.86, "#8d624b");
    c.save();
    c.translate(x, y);
    const colors = ["#e8ac78", "#d99c69", "#f1c08c", "#e3a571", "#dfa16f", "#daa376", "#d39666"];
    for (let band = 0; band < 8; band++) {
      const r = 3.84 - band * 0.45,
        count = Math.round(((r - 0.19) * 2 * Math.PI) / 0.91);
      for (let j = 0; j < count; j++) {
        const start = ((j + band * 0.42) * 2 * Math.PI) / count + 0.014 / r,
          stop = ((j + 1 + band * 0.42) * 2 * Math.PI) / count - 0.014 / r;
        c.beginPath();
        c.arc(0, 0, r, start, stop);
        c.arc(0, 0, r - 0.414, stop, start, true);
        c.closePath();
        c.fillStyle = colors[Math.floor(random() * colors.length)];
        c.fill();
        c.strokeStyle = "#ffe1aeae";
        c.lineWidth = 0.018;
        c.stroke();
      }
    }
    disc(0, 0, 0.35, "#b57e4b");
    for (const r of [2.9, 3.77]) {
      c.strokeStyle = "#ffe4ad";
      c.lineWidth = 0.053;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    for (let j = 0; j < 36; j++) {
      c.rotate(Math.PI / 18);
      c.fillStyle = "#fff0c2";
      c.fillRect(-0.025, 3.47, 0.05, j % 3 === 0 ? 0.23 : 0.12);
    }
    c.restore();
  }
  // Paint contact only where a plant took root. Limit the radius at the curb.
  for (const { x, z, size, kind } of plants) {
    if (kind === 0) continue;
    const spread = Math.min(
      (kind === 7 ? 0.99 : kind === 1 ? 0.54 : 0.39) * size,
      verge(x, z) + 0.07,
    );
    pool(x, z, spread, spread * 0.88, "#193630", kind === 7 ? 0.62 : kind === 1 ? 0.53 : 0.4);
  }
  // Irregular mottling and wear at the edge rather than repeated flat ribbons.
  for (let i = 0; i < 54500; i++) {
    const x = random() * 84 - 42,
      z = random() * 84 - 42;
    c.fillStyle = i % 3 ? "#ffe9ba39" : "#74443825";
    c.fillRect(x, z, 0.025 + random() * 0.09, 0.026 + random() * 0.03);
  }
  for (const [x, y] of trees) {
    pool(x, y, 4.2, 3.8, "#194347", 0.79);
    pool(x, y, 1.25, 1, "#103c35", 0.74);
  }
  for (const [x, y] of lampPosts) {
    pool(x, y, 1.27, 1.23, "#4f2f28", 0.63);
    pool(x, y, 0.7, 0.7, "#172f35", 0.78);
  }
  for (const [x, y, w, h] of [
    [-4, 3.55, 2.8, 1.8],
    [3.42, 4, 1.66, 1.3],
    [3.45, 5.56, 1.77, 0.56],
    [-4.5, -1, 1.51, 1.45],
    [4.5, -1, 1.51, 1.45],
    [14, 19, 6, 4],
    [-26, 1, 6, 4],
    [28, -2, 6, 4],
    [-17, -14, 10, 5],
    [-12, 21, 10, 4],
  ]) {
    pool(x, y, w, h, "#402b2e", 0.78);
    pool(x, y, w * 0.65, h * 0.56, "#1c1f2f", 0.7);
  }
  // Ground litter originates at the same trees as the windblown leaves.
  for (const [x, z, kind] of trees) {
    const tones =
      kind === 1
        ? ["#ffe7dc", "#f7a39b", "#e29791"]
        : kind === 2
          ? ["#bb7338", "#ce883c", "#f6b950"]
          : ["#8d9848", "#85904f", "#678349"];
    for (let i = 0; i < 155; i++) {
      const angle = scatter() * Math.PI * 2,
        r = 0.63 + 3.04 * Math.sqrt(scatter());
      const x1 = x + 0.48 + r * Math.cos(angle),
        z1 = z + r * Math.sin(angle) * 0.85;
      if (verge(x1, z1) < -1.1 || isCareerGround(x1, z1)) continue;
      c.save();
      c.translate(x1, z1);
      c.rotate(scatter() * Math.PI);
      const len = (0.041 + scatter() * 0.067) * (kind === 1 ? 0.76 : 1);
      c.globalAlpha = 0.67;
      c.fillStyle = "#37322477";
      c.beginPath();
      c.ellipse(0.018, 0.017, len, len * 0.53, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = tones[i % 3];
      c.beginPath();
      c.ellipse(0, 0, len, len * (kind === 1 ? 0.65 : 0.41), 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
  const p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 84 + 0.5, 0.5 - (p.getZ(i) + 8) / 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Build a softbox reflection field in memory from a sky, horizon and three broad lights.
// Only satin paint, glass and metal use this. Everything else stays matte.
export function studioSky() {
  const w = 128,
    h = 64,
    pixels = new Uint16Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const fill = (a: number, b: number, width: number, height: number) =>
        Math.exp(-Math.pow((a - u) / width, 4) - Math.pow((b - v) / height, 4));
      const white =
        5 * fill(0.62, 0.62, 0.085, 0.14) +
        2.3 * fill(0.2, 0.63, 0.13, 0.025) +
        4 * fill(0.83, 0.82, 0.035, 0.18);
      const tint = v > 0.5 ? [0.42, 0.64, 0.89] : [0.22, 0.16, 0.095];
      const warm = 3.2 * fill(0.36, 0.57, 0.05, 0.11);
      const i = (y * w + x) * 4;
      for (let k = 0; k < 3; k++)
        pixels[i + k] = THREE.DataUtils.toHalfFloat(white + tint[k] + warm * [1, 0.69, 0.35][k]);
      pixels[i + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  const env = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  env.mapping = THREE.EquirectangularReflectionMapping;
  env.needsUpdate = true;
  return env;
}
export function makeWood() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e3be94";
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 95; i++) {
    ctx.beginPath();
    const base = i * 2.75;
    for (let x = 0; x <= 512; x += 4) {
      const t = (x / 512) * 2 * Math.PI;
      const yy =
        base +
        Math.sin(t * 2 + i * 0.11) * 2.7 +
        Math.cos(5 * t + 0.19 * i) * 0.6 +
        Math.cos(0.7 * i + t) * 2;
      ctx.lineTo(x, yy);
    }
    ctx.lineWidth = 0.45 + (i % 7) * 0.21;
    ctx.strokeStyle = i % 3 ? "#c0835236" : "#fff1c93f";
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

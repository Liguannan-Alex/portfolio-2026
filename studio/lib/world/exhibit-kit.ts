import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const colors = {
  ink: "#143640",
  blue: "#24737a",
  mint: "#79c9b3",
  dark: "#182d36",
  red: "#ca563d",
  warm: "#f18e47",
  paper: "#fff0c8",
  gold: "#e7b967",
  wood: "#844530",
};
export const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
export function exhibitKit(anisotropy: number) {
  const materials = new Map<string, T.Material>(),
    texSet = new Set<T.Texture>(),
    geos = new Set<T.BufferGeometry>();
  const { ink, gold, paper, blue, red } = colors;
  function paint(code: string) {
    if (!materials.has(code)) {
      const metal = code === gold;
      materials.set(
        code,
        code[0] === "!"
          ? new T.MeshBasicMaterial({ color: code.slice(1), toneMapped: false })
          : new T.MeshStandardMaterial({
              color: code,
              roughness: metal ? 0.29 : 0.67,
              metalness: metal ? 0.31 : 0.025,
            }),
      );
    }
    return materials.get(code)!;
  }
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    m: string | T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    geos.add(geo);
    const node = new T.Mesh(geo, typeof m === "string" ? paint(m) : m);
    node.position.set(x, y, z);
    parent.add(node);
    node.castShadow = node.receiveShadow = !(node.material instanceof T.MeshBasicMaterial);
    return node;
  }
  function box(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    r = 0,
  ) {
    return mesh(
      p,
      r
        ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w / 2, h / 2, d / 2, r))
        : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  function bar(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: string,
    axis: "x" | "y" | "z" = "y",
  ) {
    const b = mesh(p, new T.CylinderGeometry(r, r, h, 32), c, x, y, z);
    if (axis === "z") b.rotation.x = Math.PI / 2;
    if (axis === "x") b.rotation.z = Math.PI / 2;
    return b;
  }
  function ball(p: T.Object3D, x: number, y: number, z: number, r: number, c: string) {
    return mesh(p, new T.SphereGeometry(r, 14, 10), c, x, y, z);
  }
  function ring(p: T.Object3D, x: number, y: number, z: number, r: number, t: number, c: string) {
    return mesh(p, new T.TorusGeometry(r, t, 8, 40), c, x, y, z);
  }
  function print(
    p: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    key: string,
    draw: (c: CanvasRenderingContext2D, W: number, H: number) => void,
    res = 512,
  ) {
    const id = "print-" + key;
    if (!materials.has(id)) {
      const canvas = document.createElement("canvas");
      canvas.width = res;
      canvas.height = Math.max(40, Math.round((res * h) / w));
      const ctx = canvas.getContext("2d")!;
      draw(ctx, canvas.width, canvas.height);
      const t = new T.CanvasTexture(canvas);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = anisotropy;
      texSet.add(t);
      materials.set(
        id,
        new T.MeshBasicMaterial({ map: t, toneMapped: false, alphaTest: 0.5, side: T.DoubleSide }),
      );
    }
    return mesh(p, new T.PlaneGeometry(w, h), materials.get(id)!, x, y, z);
  }
  function sign(
    p: T.Object3D,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = ink,
    fg = paper,
  ) {
    return print(p, x, y, z, w, h, text + "-" + bg + "-" + fg + w + h, (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      c.fillStyle = fg;
      c.font = "bold " + H * 0.68 + 'px "PingFang SC",Arial,sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, W / 2, H * 0.53, W * 0.93);
    });
  }
  // Each card uses an original piece of cinematic iconography.
  function cardArt(
    p: T.Object3D,
    n: number,
    x: number,
    y: number,
    z: number,
    w: number,
    angle = 0,
  ) {
    const g = group(p, x, y, z);
    g.rotation.z = angle;
    box(g, 0, 0, 0, w, w * 1.42, w * 0.064, gold, 0.033 * w);
    print(
      g,
      0,
      0,
      w * 0.033,
      w * 0.96,
      w * 1.38,
      "collect-" + n,
      (c, W, H) => {
        c.scale(W / 480, H / 690);
        const base = [blue, red, "#263954", "#673e54"][n],
          light = ["#94cbb5", "#f3a668", "#84abc6", "#d49aa2"][n];
        const grad = c.createLinearGradient(0, 0, 400, 690);
        grad.addColorStop(0, light);
        grad.addColorStop(0.55, base);
        grad.addColorStop(1, "#132936");
        c.fillStyle = grad;
        c.fillRect(0, 0, 480, 690);
        c.save();
        c.translate(240, 305);
        for (let i = 0; i < 36; i++) {
          c.rotate(Math.PI / 18);
          c.fillStyle = "#ffefb829";
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(-10, -530);
          c.lineTo(28, -530);
          c.fill();
        }
        c.restore();
        c.fillStyle = "#ffdd93";
        c.beginPath();
        c.arc(240, 295, 152, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#fff1bf";
        c.lineWidth = 6;
        c.strokeRect(16, 16, 448, 658);
        c.lineWidth = 2;
        c.strokeRect(27, 27, 426, 636);
        c.fillStyle = "#183944";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.save();
        c.translate(240, 295);
        c.rotate((n - 1.5) * 0.1);
        if (n === 0) {
          c.beginPath();
          c.arc(0, 0, 96, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "#ffdd93";
          for (let j = 0; j < 5; j++) {
            c.rotate((2 * Math.PI) / 5);
            c.beginPath();
            c.arc(0, -55, 26, 0, Math.PI * 2);
            c.fill();
          }
        } else if (n === 1) {
          c.fillRect(-91, -39, 182, 118);
          c.save();
          c.translate(-91, -48);
          c.rotate(-0.26);
          c.fillRect(0, -30, 182, 30);
          c.fillStyle = "#fff1c9";
          for (let j = 0; j < 5; j++) c.fillRect(20 + 32 * j, -28, 14, 26);
          c.restore();
          c.fillStyle = "#ffdd93";
          c.beginPath();
          c.moveTo(-12, -11);
          c.lineTo(29, 20);
          c.lineTo(-12, 52);
          c.fill();
        } else if (n === 2) {
          c.fillRect(-88, -8, 117, 84);
          for (const x of [-60, 2]) {
            c.beginPath();
            c.arc(x, -44, 32, 0, Math.PI * 2);
            c.fill();
          }
          c.beginPath();
          c.moveTo(26, 29);
          c.lineTo(92, -5);
          c.lineTo(92, 76);
          c.lineTo(26, 46);
          c.fill();
        } else {
          c.font = "bold 208px Georgia";
          c.fillText("π", 0, -5);
        }
        c.restore();
        c.fillStyle = paper;
        c.font = "bold 25px Arial";
        c.fillText("P I   /   C I N E M A", 240, 76);
        c.font = 'bold 57px "PingFang SC",sans-serif';
        c.fillText(["版 权", "设 计", "量 产", "上 架"][n], 240, 540);
        c.font = "bold 24px monospace";
        c.fillText("NO. 0" + (n + 1) + "   ·   04", 240, 617);
      },
      320,
    );
    return g;
  }
  function robot(p: T.Object3D, x: number, y: number, z: number, h: number, c = blue) {
    const g = group(p, x, y, z);
    g.scale.setScalar(h);
    for (const k of [-1, 1]) {
      box(g, k * 0.145, 0.1, 0.035, 0.21, 0.18, 0.28, ink, 0.04);
      box(g, k * 0.306, 0.38, 0, 0.105, 0.265, 0.18, c, 0.034).rotation.z = 0.22 * k;
      ball(g, k * 0.33, 0.24, 0, 0.07, gold);
      bar(g, k * 0.33, 0.69, 0, 0.096, 0.075, gold, "x");
    }
    box(g, 0, 0.34, 0, 0.45, 0.37, 0.28, c, 0.07);
    box(g, 0, 0.357, 0.145, 0.28, 0.175, 0.036, paper, 0.023);
    for (let i = -1; i <= 1; i++) box(g, i * 0.066, 0.36, 0.167, 0.032, 0.1, 0.012, red);
    box(g, 0, 0.688, 0, 0.59, 0.345, 0.37, c, 0.065);
    box(g, 0, 0.7, 0.174, 0.48, 0.215, 0.073, ink, 0.05);
    for (const k of [-1, 1]) bar(g, k * 0.134, 0.704, 0.214, 0.054, 0.024, "!#ffdf93", "z");
    bar(g, 0, 0.902, 0, 0.018, 0.12, gold);
    ball(g, 0, 0.977, 0, 0.058, red);
    return g;
  }
  function train(p: T.Object3D, x: number, y: number, z: number, size: number) {
    const g = group(p, x, y, z);
    g.scale.setScalar(size);
    box(g, 0, 0.19, 0, 1.43, 0.17, 0.49, ink, 0.04);
    bar(g, -0.245, 0.413, 0, 0.187, 0.72, red, "x");
    bar(g, -0.5, 0.7, 0, 0.098, 0.31, ink);
    bar(g, -0.5, 0.852, 0, 0.145, 0.074, gold);
    box(g, 0.36, 0.534, 0, 0.51, 0.581, 0.44, colors.warm, 0.04);
    box(g, 0.36, 0.843, 0, 0.64, 0.094, 0.58, blue, 0.03);
    box(g, 0.366, 0.595, 0.224, 0.31, 0.25, 0.032, ink, 0.045);
    for (const side of [-1, 1])
      for (let i = -1; i <= 1; i++) {
        bar(g, i * 0.47, 0.167, side * 0.25, 0.161, 0.082, blue, "z");
        bar(g, i * 0.47, 0.167, side * 0.298, 0.078, 0.028, paper, "z");
      }
    return g;
  }
  // Merge fixed parts within their own parent; moving exhibits stay independent.
  function bake(p: T.Group) {
    const clusters = new Map<T.Material, T.Mesh[]>();
    p.traverse((node) => {
      if (node instanceof T.Mesh) {
        const rows = clusters.get(node.material) ?? [];
        rows.push(node);
        clusters.set(node.material, rows);
      }
    });
    p.updateWorldMatrix(true, true);
    const inv = p.matrixWorld.clone().invert();
    for (const [m, objects] of clusters) {
      if (objects.length < 2) continue;
      const parts = objects.map((o) =>
        (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
          new T.Matrix4().multiplyMatrices(inv, o.matrixWorld),
        ),
      );
      const combined = mergeGeometries(parts, false);
      parts.forEach((g) => g.dispose());
      if (!combined) continue;
      objects.forEach((o) => o.removeFromParent());
      mesh(p, combined, m, 0, 0, 0);
    }
  }
  return {
    box,
    bar,
    ball,
    ring,
    sign,
    mesh,
    print,
    cardArt,
    robot,
    train,
    bake,
    dispose() {
      geos.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      texSet.forEach((t) => t.dispose());
    },
  };
}

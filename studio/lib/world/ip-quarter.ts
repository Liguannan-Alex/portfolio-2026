import * as T from "three";
import { colors, group, exhibitKit } from "./exhibit-kit";
import { exhibits, ipRoute, displays, type Booth } from "./merchandise";

export function makeIPQuarter(scene: T.Scene, anisotropy: number) {
  const kit = exhibitKit(anisotropy);
  const { ink, gold, paper, blue, red, wood } = colors;
  const { box, bar, ball, ring, sign, robot, train, cardArt } = kit;
  const root = group(scene),
    hot: T.Object3D[] = [];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const focusById = new Map<string, { focus: T.Vector3; camera: T.Vector3 }>();
  const spots: {
    object: T.Group;
    tag: T.Mesh;
    x: number;
    y: number;
    angle: number;
    id: Booth;
    index: number;
    value: number;
  }[] = [];
  function tag<TNode extends T.Object3D>(node: TNode, id: Booth) {
    node.userData.station = ipRoute(id);
    hot.push(node);
    return node;
  }

  for (const booth of exhibits) {
    const { id, x, z } = booth;
    const cards = id === "cards",
      color = cards ? "#974329" : "#24635d";
    const facade = group(root, x, 0, z - 6);
    const fixed = group(facade);
    tag(facade, id);
    focusById.set(id, {
      focus: new T.Vector3(x, 3.02, z - 5.4),
      camera: new T.Vector3(x + 0.8, 4.48, z + 7.7),
    });
    // A deep window lined with timber, lit from above. Keep the front open to the camera.
    box(fixed, 0, 0.19, 0, 10.55, 0.37, 4.9, ink, 0.09);
    box(fixed, 0, 0.445, 0, 10.2, 0.15, 4.78, gold, 0.045);
    box(fixed, 0, 0.59, 0.1, 9.97, 0.14, 4.56, wood, 0.03);
    box(fixed, 0, 3, -1.86, 10.26, 5.13, 0.57, color, 0.12);
    box(fixed, 0, 2.93, -1.53, 9.64, 4.48, 0.13, cards ? "#4e302e" : "#26504b", 0.12);
    for (let j = -13; j <= 13; j++)
      box(fixed, j * 0.35, 2.83, -1.431, 0.034, 4.31, 0.054, cards ? "#935539" : "#327570");
    for (const k of [-1, 1]) {
      box(fixed, k * 4.88, 2.86, 0, 0.49, 4.74, 4.03, color, 0.074);
      box(fixed, k * 4.78, 2.82, 2, 0.61, 4.8, 0.52, ink, 0.072);
      box(fixed, k * 4.78, 2.7, 2.286, 0.34, 3.94, 0.053, color);
      for (const y of [0.88, 4.53]) {
        box(fixed, k * 4.78, y, 2.05, 0.74, 0.24, 0.75, gold, 0.044);
      }
      ball(fixed, k * 4.78, 3.27, 2.45, 0.21, "!#ffdf91");
      bar(fixed, k * 4.78, 3.06, 2.45, 0.137, 0.14, gold);
    }
    box(fixed, 0, 5.05, 0, 10.95, 0.4, 4.87, ink, 0.07);
    box(fixed, 0, 5.29, 0, 11.21, 0.15, 4.96, gold, 0.036);
    box(fixed, 0, 5.41, 0, 10.8, 0.12, 4.84, color);
    for (let j = 0; j < 20; j++)
      box(fixed, (j - 9.5) * 0.536, 5.515, 0, 0.086, 0.113, 4.73, cards ? wood : blue);
    box(fixed, 0, 5.68, 2.71, 7.68, 1.26, 0.28, ink, 0.1);
    sign(
      fixed,
      cards ? "卡 牌 工 坊    /    CARDS" : "玩 具 门 店    /    TOYS",
      0,
      5.69,
      2.86,
      7.35,
      0.966,
      ink,
      paper,
    );
    for (const y of [5.13, 6.22]) box(fixed, 0, y, 2.862, 7.52, 0.054, 0.05, gold);
    if (cards) {
      for (const k of [-1, 1]) {
        ring(fixed, k * 4.43, 5.74, 2.74, 0.49, 0.072, gold);
        bar(fixed, k * 4.43, 5.74, 2.71, 0.447, 0.13, red, "z");
        sign(fixed, "π", k * 4.43, 5.74, 2.79, 0.53, 0.593, red, paper);
      }
      for (let j = 0; j < 24; j++) ball(fixed, (j - 11.5) * 0.374, 4.82, 2.337, 0.089, "!#ffda93");
    } else {
      for (let j = 0; j < 16; j++) {
        const col = j % 2 ? paper : "#cf543c",
          u = (j - 7.5) * 0.579;
        box(fixed, u, 4.7, 2.13, 0.581, 0.166, 1.28, col).rotation.x = 0.21;
        bar(fixed, u, 4.55, 2.78, 0.274, 0.086, col, "z");
      }
    }
    sign(
      fixed,
      cards ? "影 城 上 架   ·   400+" : "玩 具 门 店   ·   6 家",
      0,
      0.376,
      2.47,
      4.25,
      0.54,
      ink,
      gold,
    );
    const chapters = displays[id].chapters;
    for (const [index, [text]] of chapters.entries()) {
      const cx = (index - (chapters.length - 1) / 2) * (cards ? 2.105 : 2.83);
      const base = group(facade, cx, 0.704, 0.37);
      base.userData.ipStep = "step/" + id + "/" + index;
      bar(base, 0, 0.162, 0.125, cards ? 0.96 : 1.166, 0.32, ink);
      bar(base, 0, 0.356, 0.125, cards ? 0.926 : 1.115, 0.089, gold);
      const model = group(base, 0, 0.415, 0.23);
      if (cards) {
        const main = cardArt(model, index, 0, 1.37, 0, 1.71);
        main.rotation.y = 0.03;
        if (index === 2)
          for (let n = 1; n < 4; n++)
            cardArt(model, index, -0.055 * n, 1.37 + 0.06 * n, -0.135 * n, 1.62, -n * 0.041);
      } else {
        if (index === 0) {
          train(model, 0, 0.08, 0.1, 1.46);
          const t = group(model, 0.29, 1.52, -0.42);
          box(t, 0, 0, 0, 1.53, 0.89, 0.17, ink, 0.1);
          sign(t, "TOYS", 0, 0, 0.09, 1.42, 0.64, ink, paper);
          bar(model, 0.29, 0.777, -0.42, 0.049, 1.6, gold);
        }
        if (index === 1) robot(model, 0, 0.016, 0, 2.47, blue);
        if (index === 2) {
          // A wooden camera on a tripod, used as a cue for in-store video.
          for (const side of [-1, 1])
            box(model, side * 0.36, 0.67, 0, 0.123, 1.55, 0.119, wood).rotation.z = side * 0.5;
          box(model, 0, 1.59, 0, 1.79, 1, 0.81, red, 0.145);
          box(model, -0.45, 2.17, 0, 0.63, 0.32, 0.66, ink, 0.04);
          bar(model, 0, 1.59, 0.51, 0.52, 0.34, gold, "z");
          bar(model, 0, 1.59, 0.71, 0.396, 0.18, ink, "z");
          bar(model, 0, 1.59, 0.815, 0.24, 0.069, blue, "z");
          ball(model, 0.068, 1.7, 0.865, 0.06, "!#f7edd1");
          ball(model, 0.64, 1.87, 0.433, 0.062, "!#ffe699");
        }
      }
      const plaque = sign(
        base,
        "0" + (index + 1) + "  " + text,
        0,
        0.211,
        1.365,
        cards ? 1.82 : 2.34,
        0.434,
        ink,
        paper,
      );
      for (let j = 0; j < 3; j++) box(base, (j - 1) * 0.28, 3.43, -1.71, 0.067, 0.37, 0.12, gold);
      kit.bake(model);
      spots.push({
        object: model,
        tag: plaque,
        x: cx,
        y: 0.415,
        angle: cx * -0.055,
        id,
        index,
        value: 0,
      });
    }
    kit.bake(fixed);
  }
  const district = group(root, -2, 0, -44);
  for (const x of [-3.3, 3.3]) {
    box(district, x, 2.45, 0, 0.24, 4.9, 0.21, wood);
    bar(district, x, 5.21, 0, 0.116, 0.84, gold);
  }
  box(district, 0, 4.01, 0, 7.83, 1.53, 0.29, ink, 0.086);
  sign(district, "影视 IP 衍生展区", 0, 4.03, 0.152, 7.44, 1.18, ink, paper);
  for (let j = 0; j < 16; j++) ball(district, -3.51 + j * 0.468, 4.86, 0, 0.093, "!#ffda93");
  // Two simple direction boards occupy the planted median, clear of the drive.
  const post = group(root, -5.43, 0, -19.95);
  bar(post, 0, 1.2, 0, 0.075, 2.42, wood);
  box(post, 0, 2, 0, 3.36, 0.84, 0.18, ink, 0.057);
  sign(post, "↑  影视 IP 衍生展区", 0, 2, 0.109, 3.26, 0.66, ink, paper);
  post.rotation.y = 0.21;
  tag(post, "cards");
  kit.bake(district);
  let current: Booth | null = null,
    step = 0,
    last = 0;
  function focus(id: string | null) {
    return id ? focusById.get(id) : undefined;
  }
  function select(id: string | null, item?: string) {
    current = id === "cards" || id === "toys" ? id : null;
    step = Number(item) || 0;
  }
  function update(time: number) {
    const dt = Math.max(0.001, Math.min(0.1, time - last));
    last = time;
    for (const o of spots) {
      const active = o.id === current && o.index === step;
      o.value = reduced ? Number(active) : T.MathUtils.damp(o.value, Number(active), 7, dt);
      o.object.rotation.y =
        (1 - o.value) * o.angle + (!reduced ? o.value * 0.15 * Math.sin(time * 1.43) : 0);
      o.object.position.z = 0.23 + 0.69 * o.value;
      o.object.position.y = o.y + 0.19 * o.value;
      o.object.scale.setScalar(1 + o.value * 0.095);
      o.tag.position.y = 0.211 + 0.068 * o.value;
      o.tag.scale.setScalar(1 + o.value * 0.061);
      (o.tag.material as T.MeshBasicMaterial).color.set(
        o.id === current && !active ? "#b7a795" : "#ffffff",
      );
    }
  }
  return {
    targets: hot,
    focus,
    select,
    update,
    dispose() {
      kit.dispose();
      scene.remove(root);
    },
  };
}

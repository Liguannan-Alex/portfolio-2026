import * as T from "three";
import { careerEntries, careerObstacles, normalizeCareerIndex } from "./career";
import { exhibitKit, colors, group } from "./exhibit-kit";
const titles = [
  "工程与机器人",
  "产品迭代",
  "内容与增长",
  "走进横店",
  "影院合作",
  "文旅平台",
  "影院直播",
  "数字化调研",
  "卡牌与玩具",
  "影视与 AI",
];

export function makeCareerExhibit(scene: T.Scene, anisotropy: number) {
  const root = group(scene);
  const kit = exhibitKit(anisotropy);
  const { box, bar, ball, ring, sign, print, robot, cardArt } = kit;
  const { ink, blue, red, mint, paper, gold, wood } = colors;
  const targets: T.Object3D[] = [];
  const stripe = print(
    root,
    15.6,
    0.069,
    -17.31,
    29.4,
    5.75,
    "film-road",
    (c, W, H) => {
      c.fillStyle = "#263d43";
      c.fillRect(0, 0, W, H);
      const band = W / 10;
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? "#426669" : "#385a60";
        c.fillRect(i * band + 6, 55, band - 12, H - 110);
        c.fillStyle = "#d8b37d";
        c.font = "bold 33px monospace";
        c.textAlign = "center";
        c.fillText(
          ("0" + (i + 1)).slice(-2) + "   /   " + careerEntries[i].year.replace(/\s/g, ""),
          band * (i + 0.5),
          H - 79,
          band * 0.85,
        );
      }
      c.fillStyle = "#f4dba5";
      for (let i = 0; i < 70; i++)
        for (const y of [11, H - 38]) c.fillRect((i * W) / 70 + 8, y, 27, 22);
    },
    3072,
  );
  stripe.rotation.x = -Math.PI / 2;
  const displays = careerEntries.map((e) => {
    const i = e.index;
    const g = group(root, e.x, 0, e.z),
      set = group(g);
    const tint = [
      blue,
      "#434f79",
      "#af523a",
      "#874947",
      "#2b626d",
      "#446454",
      "#a23b39",
      "#476178",
      "#853949",
      "#2b595e",
    ][i];
    // A row of separate film premieres. The date, scene and caption stay visible from the road.
    box(set, 0, 1.72, -0.68, 2.52, 3.39, 0.19, ink, 0.115);
    print(set, 0, 1.78, -0.577, 2.38, 3.17, "reel-" + i, (c, W, H) => {
      c.scale(W / 480, H / 640);
      const grd = c.createLinearGradient(0, 0, 0, 600);
      grd.addColorStop(0, tint);
      grd.addColorStop(1, "#122d38");
      c.fillStyle = grd;
      c.fillRect(0, 0, 480, 640);
      c.save();
      c.translate(240, 323);
      c.fillStyle = "#ffe3af12";
      for (let j = 0; j < 28; j++) {
        c.rotate(Math.PI / 14);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(-17, -350);
        c.lineTo(18, -350);
        c.fill();
      }
      c.restore();
      c.strokeStyle = "#f0cc88";
      c.lineWidth = 5;
      c.strokeRect(13, 13, 454, 614);
      c.beginPath();
      c.arc(240, 340, 186, Math.PI, 0);
      c.stroke();
      c.fillStyle = "#ffedc5";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 26px monospace";
      c.fillText("R E E L    /    " + ("0" + (i + 1)).slice(-2), 240, 55);
      c.font = 'bold 54px "PingFang SC",sans-serif';
      c.fillText(e.year.replace(/\s/g, ""), 240, 116, 404);
      for (let k = 0; k < 10; k++) for (const x of [27, 438]) c.fillRect(x, 164 + k * 39, 15, 18);
    });
    box(set, 0, 0.22, 0, 2.51, 0.32, 1.52, ink, 0.095);
    box(set, 0, 0.424, 0, 2.36, 0.105, 1.37, gold, 0.04);
    sign(set, titles[i], 0, 0.245, 0.775, 2.21, 0.294, ink, paper);
    for (const side of [-1, 1]) {
      bar(set, side * 1.205, 1.89, -0.542, 0.042, 3.1, gold);
      ball(set, side * 1.205, 3.47, -0.542, 0.079, "!#fff3bc");
    }
    bar(set, 0, 0.526, 0, 0.75, 0.11, tint);
    bar(set, 0, 0.59, 0, 0.676, 0.044, gold);
    const light = box(g, 0, 3.49, -0.61, 2.12, 0.062, 0.14, "!#ffcc75");
    const model = group(g, 0, 0.61, 0.045);
    const icon = group(model, 0, 0.095, 0);
    switch (e.id) {
      case "engineering-foundations":
        robot(icon, 0, 0, 0, 1.57);
        break;
      case "product-iterations":
        box(icon, 0, 0.82, 0, 0.82, 1.6, 0.22, ink, 0.105);
        box(icon, 0, 0.86, 0.116, 0.717, 1.31, 0.044, paper, 0.08);
        sign(icon, "APP", 0, 1.29, 0.148, 0.62, 0.28, blue);
        for (let n = 0; n < 3; n++) {
          box(
            icon,
            0,
            1.015 - n * 0.3,
            0.154,
            0.563,
            0.2,
            0.036,
            n === 0 ? mint : "#dcb477",
            0.025,
          );
        }
        bar(icon, 0, 0.11, 0.125, 0.046, 0.024, gold, "z");
        break;
      case "content-and-growth":
        for (let j = 0; j < 5; j++) {
          const h = 0.4 + j * 0.206;
          box(icon, (j - 2) * 0.28, h / 2, 0, 0.22, h, 0.27, j === 4 ? red : mint, 0.04);
        }
        for (let j = 0; j < 4; j++) {
          const node = box(
            icon,
            -0.42 + j * 0.28,
            0.645 + j * 0.206,
            0.19,
            0.37,
            0.055,
            0.07,
            gold,
          );
          node.rotation.z = 0.63;
        }
        ball(icon, 0.62, 1.43, 0.2, 0.115, "!#ffdb89");
        break;
      case "enter-hengdian":
        for (const x of [-0.58, 0.58]) {
          box(icon, x, 0.48, 0, 0.14, 0.95, 0.26, wood);
          box(icon, x, 0.1, 0, 0.25, 0.2, 0.4, ink);
        }
        box(icon, 0, 1, 0, 1.6, 0.37, 0.31, red);
        sign(icon, "横　店", 0, 1, 0.16, 1, 0.295, red);
        for (let k = -5; k <= 5; k++) {
          box(
            icon,
            k * 0.17,
            1.25 + 0.085 * Math.abs(k / 5) ** 2,
            0,
            0.156,
            0.138,
            0.65,
            blue,
            0.045,
          );
        }
        break;
      case "cinema-partnerships":
        for (let j = 0; j < 2; j++) {
          const t = group(icon, (j - 0.5) * 0.52, 0.81, j * 0.15);
          t.rotation.z = j ? -0.27 : 0.24;
          box(t, 0, 0, 0, 0.777, 1.31, 0.1, gold, 0.07);
          sign(t, "TICKET", 0, 0.442, 0.054, 0.71, 0.26, j ? red : blue);
          sign(t, "π", 0, 0.013, 0.057, 0.7, 0.596, ink);
          sign(t, "横店影城", 0, -0.433, 0.057, 0.7, 0.216, paper, ink);
        }
        break;
      case "tourism-platform-launch":
        box(icon, 0, 0.95, 0, 1.66, 1.09, 0.19, ink, 0.077);
        box(icon, 0, 0.323, 0, 0.21, 0.416, 0.28, gold);
        box(icon, 0, 0.098, 0, 0.95, 0.11, 0.41, ink);
        box(icon, 0, 0.94, 0.097, 1.47, 0.93, 0.04, mint);
        ball(icon, -0.33, 1.04, 0.144, 0.17, red);
        sign(icon, "0 → 1", 0.23, 0.796, 0.131, 0.791, 0.414, ink);
        break;
      case "cinema-live-broadcast":
        bar(icon, 0, 0.5, -0.02, 0.053, 1.01, gold);
        for (const k of [-1, 1])
          box(icon, 0.22 * k, 0.244, 0, 0.068, 0.66, 0.078, ink).rotation.z = 0.76 * k;
        ring(icon, 0, 1.02, 0, 0.696, 0.066, "!#ffe0a1");
        box(icon, 0, 1, 0.11, 0.59, 0.98, 0.169, ink, 0.06);
        sign(icon, "LIVE", 0, 1.13, 0.2, 0.53, 0.26, red);
        sign(icon, "400+", 0, 0.85, 0.2, 0.526, 0.26, ink);
        break;
      case "digital-transformation-research":
        for (let j = 0; j < 3; j++)
          box(
            icon,
            0,
            0.1 + j * 0.14,
            0,
            1.25,
            0.114,
            0.74,
            [gold, paper, blue][j],
            0.024,
          ).rotation.y = j * 0.18;
        ring(icon, -0.11, 1.13, 0.075, 0.402, 0.079, gold);
        box(icon, 0.375, 0.66, 0.079, 0.159, 0.715, 0.158, red, 0.045).rotation.z = 0.804;
        break;
      case "monkey-king-cards":
        for (let j = 0; j < 3; j++)
          cardArt(
            icon,
            j,
            (j - 1) * 0.397,
            0.736 + (j === 1 ? 0.12 : 0),
            j === 1 ? 0.18 : 0,
            0.89,
            (1 - j) * 0.277,
          );
        break;
      default:
        box(icon, 0, 0.795, 0, 1.223, 1.223, 0.262, blue, 0.13);
        sign(icon, "AI", 0, 0.795, 0.149, 1.03, 0.894, ink);
        for (const k of [-1, 1])
          for (let j = -2; j <= 2; j++) {
            box(icon, k * 0.68, 0.8 + j * 0.2, 0, 0.22, 0.079, 0.112, gold);
            box(icon, j * 0.2, 0.8 + k * 0.68, 0, 0.079, 0.222, 0.112, gold);
          }
    }
    kit.bake(set);
    kit.bake(icon);
    g.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.userData.careerIndex = i;
        targets.push(o);
      }
    });
    return { g, model, light, sway: 0, front: 0 };
  });
  let current: number | null = null,
    active: number | null = null,
    last = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    targets,
    obstacles: careerObstacles,
    anchors: careerEntries.map((e) => ({
      index: e.index,
      position: new T.Vector3(e.x, 3.76, e.z),
    })),
    setReading: (i: number | null) => {
      current = i === null ? null : normalizeCareerIndex(i);
    },
    focus: (i: number) => {
      const e = careerEntries[normalizeCareerIndex(i)];
      return {
        focus: new T.Vector3(e.x, 1.8, e.z + 0.12),
        camera: new T.Vector3(e.x + 0.56, 3.23, e.z + 10),
      };
    },
    update: (t: number, near: number | null) => {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      active = near;
      for (const [i, d] of displays.entries()) {
        const focused = i === current;
        const live = focused || (current === null && near === i);
        d.front = reduced ? Number(focused) : T.MathUtils.damp(d.front, Number(focused), 7, dt);
        d.sway = reduced ? Number(live) : T.MathUtils.damp(d.sway, Number(live), 7, dt);
        d.light.scale.x = 0.26 + 0.74 * d.sway;
        d.model.position.y = 0.61 + 0.075 * d.sway;
        d.model.rotation.y = reduced ? 0 : 0.045 + 0.19 * Math.sin(t * 1.05) * d.sway;
        d.g.visible = current === null || Math.abs(i - current) <= 1;
      }
    },
    state: () => ({
      active,
      reading: current,
      open: displays.map((d) => +d.front.toFixed(3)),
      style: "film-walk",
    }),
    dispose() {
      kit.dispose();
      scene.remove(root);
    },
  };
}

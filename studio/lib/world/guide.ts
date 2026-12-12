import { locations, type Point } from "./driving.ts";
import { content } from "./content.ts";
import { careerEntries } from "./career.ts";

import { exhibits, boothAt, ipRoute, type Booth } from "./merchandise.ts";
export const destinations = [...locations, ...exhibits] as const;
export type MainStation = (typeof locations)[number]["id"];
export type Station = (typeof destinations)[number]["id"];
export type Project = (typeof content.projects)[number];
export type Route =
  | "garage"
  | "map"
  | "timeline"
  | `ip/${Booth}`
  | MainStation
  | `project/${Project["id"]}`
  | `career/${string}`;
export type Memory = Partial<Record<Station, Route>>;

export const outline = [
  [-36, -31],
  [-26, -37],
  [-23, -48],
  [-15, -54],
  [0, -53],
  [12, -54],
  [20, -47],
  [21, -38],
  [35, -23],
  [37, -1],
  [34, 22],
  [20, 36],
  [-3, 37],
  [-28, 32],
  [-37, 13],
  [-39, -10],
];
export const paths = [
  [
    [0, 10],
    [0, 7],
    [0, 4],
    [-0.5, -1.2],
    [-4.4, -4.9],
    [-10.5, -6.4],
    [-17, -10],
  ],
  [
    [-17, -10],
    [-9, -12.5],
    [-2, -13.6666667],
    [3, -14.5],
    [16, -13],
  ],
  [
    [0, 7],
    [-13, 8],
    [-25, 7],
  ],
  [
    [0, 7],
    [-4, 16],
    [-4.25, 21.95],
    [-7.1, 24.4],
    [-12, 25],
  ],
  [
    [0, 7],
    [7, 17],
    [7.55, 21.5],
    [10, 24],
    [14, 25],
  ],
  [
    [0, 7],
    [8, 10],
    [15, 9],
    [28, 4],
  ],
  [
    [16, -13],
    [21, -9],
    [23.5, -5],
    [23.5, 0.72],
    [28, 4],
  ],
  [
    [14, 25],
    [27, 19],
    [28, 4],
  ],
  [
    [-9, -12.5],
    [-9, -20.5],
    [-12.6, -24.2],
    [-13, -36],
  ],
  [
    [-13, -36],
    [-2, -36],
    [10, -36],
  ],
  [
    [-2, -36],
    [-2, -22],
    [-2, -13.6666667],
  ],
  [
    [10, -36],
    [13.5, -29.6],
    [10, -23.5],
    [-2, -22],
  ],
];
export const gates: Record<
  Station,
  { short: string; hint: string; title: string; summary: string }
> = {
  about: {
    short: "认识我",
    hint: "关于我 · 邮箱与公众号",
    title: "认识我 · 联系",
    summary: content.identity.roles[0] + " · 浙江横店",
  },
  works: {
    short: "作品",
    hint: "影视 AI 工作台 · 6 件作品",
    title: "影视 AI 工作台",
    summary: "从剧组任务出发，试用交互原型",
  },
  career: {
    short: "履历",
    hint: "10 段经历 · 影视与 AI",
    title: "履历长廊",
    summary: "沿着胶片，看十段经历",
  },
  lab: {
    short: "游戏厅",
    hint: "群演游戏 · 17 个仓库",
    title: "开源游戏厅",
    summary: "体验一次群演人生，或看看游戏背后的代码",
  },
  learn: {
    short: "课堂",
    hint: "AI 公开课 · 学习资料",
    title: "开放课堂",
    summary: "从会问 AI，到能对结果负责",
  },
  cards: {
    short: "卡牌",
    hint: "《大圣归来》 · 400+ 影城",
    title: "卡牌工坊",
    summary: "从版权沟通、设计和量产到影城上架",
  },
  toys: {
    short: "玩具",
    hint: "6 家店 · 选址与陈列",
    title: "玩具门店",
    summary: "选址、陈列和视频宣传",
  },
  coffee: {
    short: "咖啡",
    hint: "暖豆咖啡 · 共享排班工具",
    title: "生活咖啡站",
    summary: "一张月历，把大家的班次排清楚",
  },
  radar: {
    short: "雷达",
    hint: "剧组线索 · 公开只读演示",
    title: "影视雷达台",
    summary: "从一条剧组线索找到原始依据",
  },
};
export const place = (id: Station) => destinations.find((p) => p.id === id)!;
export function parking(id: Station): Point {
  if (id === "about") return { x: 0, z: 7 };
  const p = place(id);
  return id === "career" ? { x: careerEntries[0].x, z: -14.5 } : { x: p.x, z: p.z + 1.4 };
}
export function closestStation(pos: Point, previous: string | null): Station | null {
  return (
    destinations.find(
      (p) =>
        Math.hypot(p.x - pos.x, p.z - pos.z) <
        (p.id === "about" ? 5.1 : 3.6) + (p.id === previous ? 0.6 : 0),
    )?.id ?? null
  );
}
export const featureStories: Partial<Record<Project["id"], (typeof careerEntries)[number]["id"]>> =
  {
    "card-ip": "monkey-king-cards",
    "cinema-live": "cinema-live-broadcast",
    "tourism-platform": "tourism-platform-launch",
    "digital-research": "digital-transformation-research",
  };
export const projectRoute = (p: Project): Route => ("project/" + p.id) as Route;
export const storyRoute = (n: number): Route => ("career/" + careerEntries[n].id) as Route;
export const projectAt = (r?: string) => content.projects.find((p) => projectRoute(p) === r);
export const storyAt = (r?: string) => careerEntries.find((e) => storyRoute(e.index) === r);
export const stationAt = (r?: string): MainStation | undefined =>
  boothAt(r)
    ? "works"
    : r === "timeline"
      ? "career"
      : (projectAt(r)?.category ?? (storyAt(r) ? "career" : locations.find((p) => p.id === r)?.id));
export const routeFromHash = (hash: string): Route | undefined => {
  const raw = hash.replace(/^#\//, "");
  return raw === "map" || raw === "garage" || stationAt(raw) ? (raw as Route) : undefined;
};
export function destination(id: Station, recent: Memory = {}): Route {
  if (id === "cards" || id === "toys") return ipRoute(id);
  const r = recent[id];
  if (r && stationAt(r) === id && (storyAt(r) || projectAt(r)) && id !== "lab") return r;
  if (id === "career") return storyRoute(0);
  if (id === "about" || id === "lab") return id;
  return projectRoute(content.projects.find((p) => p.category === id)!);
}
export const webImage = (url: string) => url.replace(/\.png$/, ".webp");
export const resumeTitle = (r?: Route) => projectAt(r)?.title ?? storyAt(r)?.headline;
// The same sparse paths drive the ground texture, the map and optional road markers.
// The driver remains in control. When off road we join the nearest segment first.
const vertices: Point[] = [];
const edges: [number, number][] = [];
function add([x, z]: number[]) {
  const found = vertices.findIndex((p) => p.x === x && p.z === z);
  return found >= 0 ? found : vertices.push({ x, z }) - 1;
}
for (const line of paths) {
  for (let i = 1; i < line.length; i++) edges.push([add(line[i - 1]), add(line[i])]);
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function roadTo(pos: Point, id: Station) {
  const end = id === "about" ? { x: 0, z: 7 } : id === "career" ? parking(id) : place(id);
  const target = vertices.findIndex((p) => distance(p, end) < 0.01);
  if (target < 0 || distance(pos, end) < 3.5) return [pos, end];
  const cost = vertices.map(() => Infinity);
  const next = vertices.map(() => -1);
  const visited = new Set<number>();
  cost[target] = 0;
  while (visited.size < vertices.length) {
    let v = -1;
    for (let i = 0; i < cost.length; i++)
      if (!visited.has(i) && (v === -1 || cost[i] < cost[v])) v = i;
    if (v === -1 || !Number.isFinite(cost[v])) break;
    visited.add(v);
    for (const [a, b] of edges) {
      if (v !== a && v !== b) continue;
      const w = v === a ? b : a,
        alt = cost[v] + distance(vertices[v], vertices[w]);
      if (alt < cost[w]) {
        cost[w] = alt;
        next[w] = v;
      }
    }
  }
  let best = Infinity,
    join = pos,
    via = -1;
  for (const [a, b] of edges) {
    const u = vertices[a],
      v = vertices[b],
      dx = v.x - u.x,
      dz = v.z - u.z;
    const t = Math.min(
      1,
      Math.max(0, ((pos.x - u.x) * dx + (pos.z - u.z) * dz) / (dx * dx + dz * dz)),
    );
    const p = { x: u.x + t * dx, z: u.z + t * dz };
    const d = distance(pos, p);
    if (d < best) {
      best = d;
      join = p;
      via = cost[a] + distance(p, u) < cost[b] + distance(p, v) ? a : b;
    }
  }
  const route = [pos];
  if (distance(pos, join) > 1.2) route.push(join);
  while (via !== -1) {
    if (distance(route[route.length - 1], vertices[via]) > 1 || via === target)
      route.push(vertices[via]);
    via = next[via];
  }
  return route;
}
export function direction(route: Point[]) {
  const from = route[0],
    to = route.slice(1).find((p) => distance(from, p) > 2.4) ?? route[route.length - 1];
  const x = to.x - from.x,
    z = to.z - from.z;
  return {
    degrees: (Math.atan2(x - z, -(x + z) * 0.56) * 180) / Math.PI,
    distance: Math.round(route.slice(1).reduce((sum, p, i) => sum + distance(p, route[i]), 0)),
  };
}

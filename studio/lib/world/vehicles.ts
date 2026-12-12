export const fleet = [
  {
    id: "huracan",
    brand: "兰博基尼",
    name: "Huracán",
    type: "燃油",
    finish: "熔岩橙",
    paint: "#ff6709",
    accent: "#ff9c55",
    description: "楔形车身 · 双 Y 灯组 · 固定尾翼",
    voice: [48, 9.6],
  },
  {
    id: "taycan",
    brand: "保时捷",
    name: "Taycan",
    type: "纯电",
    finish: "冰川蓝",
    paint: "#91cdeb",
    accent: "#b1dcfa",
    description: "四门溜背 · 四点日行灯 · 贯穿尾灯",
    voice: [106, 6.8],
  },
  {
    id: "pi01",
    brand: "片场概念车",
    name: "π·01",
    type: "未来",
    finish: "星云紫",
    paint: "#7760eb",
    accent: "#89ffef",
    description: "全景座舱 · 环形光轨 · 封闭式轮毂",
    voice: [143, 8.4],
  },
] as const;
export type VehicleId = (typeof fleet)[number]["id"];
export const carKey = "pi-garage-v1";
export function carSpec(id: unknown) {
  return fleet.find((item) => item.id === id) ?? fleet[0];
}
export function nextCar(id: VehicleId, offset: number) {
  const index = fleet.findIndex((m) => m.id === id);
  return fleet[(((index + offset) % fleet.length) + fleet.length) % fleet.length].id;
}
export const wheelRadius = 0.293;
export const halfTrack = 0.681;
export const axle = 0.945;
export const wheelOffsets = [-axle, axle].flatMap((z) =>
  [-halfTrack, halfTrack].map((x) => ({ x, y: 0, z })),
);
export const rideHeight = 0.748;
export const suspension = 0.81 - wheelRadius;

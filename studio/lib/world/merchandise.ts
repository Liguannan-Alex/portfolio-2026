// Public portfolio accounts of two separate assignments. Models are illustrative.
export const exhibits = [
  { id: "cards", name: "卡牌工坊", label: "CARD STUDIO", x: -13, z: -36, color: "#b5553b" },
  { id: "toys", name: "玩具门店", label: "TOY SHOP", x: 10, z: -36, color: "#387575" },
] as const;
export type Booth = (typeof exhibits)[number]["id"];
export const ipStory = "monkey-king-cards" as const;
export const displays = {
  cards: {
    metric: "400+ 影城",
    period: "2025 年初上架",
    title: "《大圣归来》卡牌",
    summary: "从版权沟通到影城上架，我主导了这套电影衍生卡牌的落地。",
    chapters: [
      ["版权沟通", "从电影 IP 出发", "我负责对接 IP 版权事宜，为后续卡牌设计做准备。"],
      [
        "卡牌设计",
        "把银幕故事做成卡牌",
        "我推进卡牌设计，把电影 IP 转化为观众能拿在手里的衍生品。",
      ],
      ["量产", "从设计走到生产", "我跟进卡牌量产，衔接设计、生产和上架准备。"],
      [
        "影城上架",
        "走进 400+ 影城",
        "我协调各影城的上架工作。2025 年初，这套卡牌走进了 400 多家影城。",
      ],
    ],
  },
  toys: {
    metric: "6 家门店",
    period: "春节前完成",
    title: "玩具门店的筹备",
    summary: "同期，我负责 6 家玩具门店的选址、陈列和视频宣传，三项工作都在春节前完成。",
    chapters: [
      ["选址", "6 家店的起点", "筹备从选址开始，我为 6 家玩具门店确定了位置。"],
      ["陈列", "把玩具摆上货架", "选址之后，我负责这 6 家门店的玩具陈列。"],
      ["视频宣传", "把门店带到镜头前", "我也完成了这 6 家门店春节前的视频宣传。"],
    ],
  },
} as const;
export const ipRoute = (id: Booth) => ("ip/" + id) as `ip/${Booth}`;
export const boothAt = (route?: string) => exhibits.find((p) => ipRoute(p.id) === route);
export const ipObstacles = [
  ...exhibits.map((p) => ({ x: p.x, z: p.z - 6, w: 10.6, d: 5.2 })),
  { x: -5.43, z: -19.95, w: 0.32, d: 0.32 },
  { x: -2, z: -44, w: 7.7, d: 0.37 },
];

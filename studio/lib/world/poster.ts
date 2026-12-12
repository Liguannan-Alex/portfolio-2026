import * as THREE from "three";
import type { Project } from "./guide";

const artwork: Record<string, [string, string, string]> = {
  "card-ip": ["400+", "家影城上架", "IP 版权　 /　设计　 /　量产　 /　上架"],
  "cinema-live": ["200 万元+", "单场 GMV 峰值", "400+ 直营影院　 /　直播项目"],
  openclaw: ["30+", "位个人与团队客户", "环境部署　 /　跑通工具　 /　一对一安装"],
  "tourism-platform": ["0 → 1", "横店文旅线上平台", "产品搭建　 /　上线推进"],
  "digital-research": ["走访与调研", "数字化转型方案", "业务走访　 /　方案整理　 /　文旅卡"],
  quiz: ["离线刷题", "单文件学习工具", "本地进度　 /　错题复习　 /　收藏"],
  "workbuddy-book": ["27 章", "WorkBuddy 实战蓝皮书", "开源定制　 /　WorkBuddy Guide Contributors"],
};
export function resultPoster(project: Project) {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext("2d")!;
  const [figure, label, note] = artwork[project.id] ?? [project.title, project.status, ""];
  const ink = project.category === "works" ? "#173440" : "#20524f";
  const bg = ctx.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, ink);
  bg.addColorStop(1, "#081d27");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.strokeStyle = "#ebcd9588";
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 52, 1164, 696);
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = "#e7cf9a99";
    ctx.fillRect(77 + 41 * i, 26, 22, 9);
    ctx.fillRect(77 + 41 * i, 765, 22, 9);
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  function line(text: string, y: number, size: number, color: string) {
    ctx.font = "700 " + size + 'px "PingFang SC", Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, 640, y, 1050);
  }
  line("π   /   " + project.status, 131, 33, "#a7c9c5");
  line(figure, 318, 148, "#ffdda0");
  line(label, 468, 57, "#f5ecdb");
  ctx.fillStyle = "#edb373";
  ctx.fillRect(583, 559, 114, 4);
  line(note, 650, 34, "#b7d0c8");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

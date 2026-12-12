"use client";
import { AtlasViewport } from "./atlas-viewport";
import { exhibits } from "@/lib/world/merchandise";
import { Island, onAtlas } from "./lot-illustration";
import { useRef, useState, type RefObject } from "react";
import {
  Navigation,
  ArrowUpRight,
  CarFront,
  X,
  Check,
  Clapperboard,
  BookOpen,
  Radio,
  Coffee,
  BriefcaseBusiness,
  Gamepad2,
  UserRound,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { locations, type Point } from "@/lib/world/driving";
import {
  gates,
  destinations,
  destination,
  resumeTitle,
  place,
  type Station,
  type Route,
  type Memory,
} from "@/lib/world/guide";
const icons = {
  about: UserRound,
  works: Clapperboard,
  career: BriefcaseBusiness,
  lab: Gamepad2,
  learn: BookOpen,
  coffee: Coffee,
  radar: Radio,
};
type Props = {
  container: HTMLElement | null;
  position: Point;
  visited: Station[];
  recent: Memory;
  ready: boolean;
  read: (route: Route) => void;
  go: (id: Station, guide?: boolean) => void;
  close: () => void;
  bookmark: RefObject<{ id: Station; scroll: number }>;
};
export function StudioMap({
  container,
  position,
  visited,
  recent,
  ready,
  read,
  go,
  close,
  bookmark,
}: Props) {
  const [graphic, toggle] = useState(false);
  const [wide, expand] = useState(false);
  const [active, pick] = useState(bookmark.current.id);
  const list = useRef<HTMLDivElement>(null);
  const station = place(active);

  function select(id: Station, scroll = false) {
    pick(id);
    bookmark.current.id = id;
    if (scroll)
      list.current
        ?.querySelector('[data-place="' + id + '"]')
        ?.scrollIntoView({ block: "nearest" });
  }
  function direct(id: Station) {
    select(id);
    read(destination(id, recent));
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        container={container}
        className={"world-dialog studio-map-dialog new-map " + (wide ? "wide-atlas" : "")}
        showCloseButton={false}
      >
        <div className="world-dialog-top">
          <span>PI GUANNAN　 /　 EXPLORE</span>
          <button className="wide-switch" aria-pressed={wide} onClick={() => expand(!wide)}>
            {wide ? "显示列表" : "展开地图"}
          </button>
          <button className="view-switch" aria-pressed={graphic} onClick={() => toggle(!graphic)}>
            {graphic ? "看列表" : "看地图"}
          </button>
          <button aria-label="关闭地图" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <DialogTitle className="world-dialog-title">片场地图</DialogTitle>
        <DialogDescription className="world-dialog-description">
          {graphic
            ? "点地标直读，双指缩放，拖动查看。"
            : ready
              ? "点站名直接读，滚轮缩放，拖动查看。"
              : "场景加载期间也可以直接阅读。"}
        </DialogDescription>
        <div className={graphic ? "studio-map-grid show-graphic" : "studio-map-grid"}>
          <div className="studio-map-art">
            <AtlasViewport expanded={wide} position={ready ? onAtlas(position) : undefined}>
              <Island
                active={active}
                position={position}
                ready={ready}
                select={select}
                read={direct}
              />
              {destinations.map((p, i) => (
                <button
                  className="map-pin"
                  key={p.id}
                  style={{ left: onAtlas(p).x + "%", top: onAtlas(p).y + "%" }}
                  aria-label={"地图直读" + p.name}
                  aria-pressed={active === p.id}
                  onFocus={() => select(p.id, true)}
                  onPointerEnter={() => select(p.id, true)}
                  onClick={() => direct(p.id)}
                >
                  <strong>{i < 7 ? i + 1 : i === 7 ? "A" : "B"}</strong>
                  <span>{gates[p.id].short}</span>
                </button>
              ))}
              {ready && (
                <span
                  className="map-current"
                  title="小车位置"
                  style={{
                    left: onAtlas(position).x + "%",
                    top: onAtlas(position).y + "%",
                  }}
                />
              )}
            </AtlasViewport>
            <div className="map-legend">
              <span>
                {ready && <i />}
                {ready ? "车在这里" : "内容地图"}
              </span>
              <span>已打开　{visited.length} / 7</span>
            </div>
            {ready && (
              <button className="route-action" onClick={() => go(active, true)}>
                <Navigation size={16} /> 自己开往{station.name}
              </button>
            )}
          </div>
          <div
            ref={(el) => {
              list.current = el;
              if (el) el.scrollTop = bookmark.current.scroll;
            }}
            className="destination-list"
            onScroll={(ev) => {
              bookmark.current.scroll = ev.currentTarget.scrollTop;
            }}
          >
            <section className="map-ip">
              <div className="ip-band">
                <b>影视 IP 衍生展区</b>
                <small>北区 · 2024—2025</small>
              </div>
              {exhibits.map((point, i) => (
                <div
                  key={point.id}
                  className="ip-line"
                  data-place={point.id}
                  data-selected={point.id === active}
                  onFocus={() => select(point.id)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") select(point.id);
                  }}
                >
                  <button className="ip-read" onClick={() => direct(point.id)}>
                    <em>{i === 0 ? "A" : "B"}</em>
                    <span>
                      <b>{point.name} ↗</b>
                      <small>{gates[point.id].hint}</small>
                    </span>
                  </button>
                  {ready && (
                    <>
                      <button aria-label={"到现场 · " + point.name} onClick={() => go(point.id)}>
                        到现场
                      </button>
                      <button
                        aria-label={"自己开往" + point.name}
                        onClick={() => go(point.id, true)}
                      >
                        <Navigation size={15} />
                        指路
                      </button>
                    </>
                  )}
                </div>
              ))}
            </section>
            <button className="map-resume" onClick={() => read("timeline")}>
              履历总览 · 十段经历 <ArrowUpRight size={15} />
            </button>
            {locations.map((p, i) => {
              const Icon = icons[p.id],
                last = resumeTitle(recent[p.id]);
              return (
                <div
                  data-place={p.id}
                  data-selected={active === p.id}
                  key={p.id}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") select(p.id);
                  }}
                  onFocus={() => select(p.id)}
                >
                  <button
                    className="direct-read"
                    onClick={() => direct(p.id)}
                    aria-label={"直接阅读" + p.name}
                  >
                    <span className="destination-icon" style={{ background: p.color }}>
                      <Icon size={20} />
                      {visited.includes(p.id) && (
                        <i>
                          <Check size={11} />
                        </i>
                      )}
                    </span>
                    <span>
                      <strong>
                        <small>0{i + 1}</small> {p.name} <ArrowUpRight size={14} />
                      </strong>
                      <span>{last && p.id !== "lab" ? "继续 · " + last : gates[p.id].hint}</span>
                    </span>
                  </button>
                  {p.id === "works" && (
                    <button
                      className="quick-project"
                      onClick={() => {
                        select("works");
                        read("project/card-ip");
                      }}
                    >
                      卡牌如何走进 400+ 影城 <ArrowUpRight size={13} />
                    </button>
                  )}
                  {ready && (
                    <div className="destination-actions">
                      <button onClick={() => go(p.id)} aria-label={"到现场 · " + p.name}>
                        <CarFront size={16} />
                        到现场
                      </button>
                      <button
                        className="mobile-guide"
                        onClick={() => go(p.id, true)}
                        aria-label={"自己开往" + p.name}
                      >
                        <Navigation size={14} />
                        指路
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

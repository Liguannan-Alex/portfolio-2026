"use client";
import { Island } from "./lot-illustration";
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
        className="world-dialog studio-map-dialog"
        showCloseButton={false}
      >
        <div className="world-dialog-top">
          <span>PI GUANNAN　 /　 EXPLORE</span>
          <button className="view-switch" aria-pressed={graphic} onClick={() => toggle(!graphic)}>
            {graphic ? "看列表" : "看路网"}
          </button>
          <button aria-label="关闭地图" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <DialogTitle className="world-dialog-title">片场地图</DialogTitle>
        <DialogDescription className="world-dialog-description">
          {graphic
            ? "点击编号，打开该站内容。"
            : ready
              ? "点站名直接读，选「到现场」移动车辆。"
              : "七站都能直接阅读，无需等待场景加载。"}
        </DialogDescription>
        <div className={graphic ? "studio-map-grid show-graphic" : "studio-map-grid"}>
          <div className="studio-map-art">
            <div className="map-plate">
              <Island
                active={active}
                position={position}
                ready={ready}
                select={select}
                read={direct}
              />
              {locations.map((p, i) => (
                <button
                  className="map-pin"
                  key={p.id}
                  style={{ left: (p.x + 43) / 0.86 + "%", top: (p.z + 43) / 0.86 + "%" }}
                  aria-label={"地图直读" + p.name}
                  aria-pressed={active === p.id}
                  onFocus={() => select(p.id, true)}
                  onPointerEnter={() => select(p.id, true)}
                  onClick={() => direct(p.id)}
                >
                  <strong>{i + 1}</strong>
                  <span>{gates[p.id].short}</span>
                </button>
              ))}
              {ready && (
                <span
                  className="map-current"
                  title="小车位置"
                  style={{
                    left: (position.x + 43) / 0.86 + "%",
                    top: (position.z + 43) / 0.86 + "%",
                  }}
                />
              )}
            </div>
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

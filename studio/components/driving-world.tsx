"use client";
import { useEffect, useRef, useState } from "react";
import {
  CarFront,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Map,
  Moon,
  RotateCcw,
  Settings2,
  Sun,
  Volume2,
  VolumeX,
  X,
  Navigation,
  Film,
} from "lucide-react";
import { locations, type Input } from "@/lib/world/driving";
import { content } from "@/lib/world/content";
import { combineTouchInput } from "@/lib/world/touch-input";
import { CareerReader } from "@/components/career-reader";
import { careerEntries } from "@/lib/world/career";
import {
  destinations,
  destination,
  direction,
  roadTo,
  featureStories,
  gates,
  place,
  projectAt,
  projectRoute,
  resumeTitle,
  stationAt,
  storyAt,
  storyRoute,
  type Station,
  type Route,
} from "@/lib/world/guide";
import type { WorldApi, WorldHud } from "@/lib/world/scene";
import { boothAt, ipRoute, type Booth } from "@/lib/world/merchandise";
import { IPReader, Timeline } from "./special-readers";
import { StudioMap } from "./studio-map";
import { Screening, Collection, type LabMark } from "./studio-readers";
import { Garage } from "./garage";
import { carKey, carSpec, type VehicleId } from "@/lib/world/vehicles";
import { useTour } from "./use-tour";

const driverKeys = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "KeyB",
];
export function DrivingWorld() {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    api = useRef<WorldApi | null>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(false),
    [low, setLow] = useState(false),
    [night, setNight] = useState(false),
    [sound, setSound] = useState(false);
  const [guide, setGuide] = useState<Station | null>(null);
  const [hud, setHud] = useState<WorldHud>({
    speed: 0,
    nearby: null,
    position: { x: 0, z: 7 },
    labels: [],
    drivingTo: false,
  });
  const [touchMode, setTouchMode] = useState(false);
  const { route, parent, open, close, drive, intro, visited, recent } = useTour();
  const [vehicle, setVehicle] = useState<VehicleId>("huracan");
  const [candidate, pickVehicle] = useState<VehicleId | null>(null);
  const preview = candidate ?? vehicle;
  const garage = route === "garage";
  useEffect(() => {
    try {
      const saved = carSpec(localStorage.getItem(carKey)).id;
      setVehicle(saved);
    } catch {}
  }, []);
  useEffect(() => {
    if (!garage) pickVehicle(null);
  }, [garage]);
  function takeWheel() {
    try {
      localStorage.setItem(carKey, preview);
    } catch {}
    setVehicle(preview);
    if (ready) drive();
    else close();
  }
  const project = projectAt(route),
    story = storyAt(route);
  const linked = story && content.projects.find((p) => featureStories[p.id] === story.id);
  const stage =
    project && (project.category === "works" || project.category === "learn") ? project : null;
  const booth = boothAt(route);
  const [chapter, setChapter] = useState<Record<Booth, number>>({ cards: 0, toys: 0 });
  const mapMark = useRef<{ id: Station; scroll: number }>({ id: "works", scroll: 0 });
  const labMark = useRef<LabMark>({ tab: "projects", scroll: 0 });
  const back =
    parent === "timeline"
      ? "返回总览"
      : boothAt(parent)
        ? "返回展区"
        : parent === "map"
          ? "返回地图"
          : parent === "lab"
            ? "返回游戏厅"
            : storyAt(parent)
              ? "返回履历"
              : projectAt(parent)
                ? "返回作品"
                : !ready
                  ? "返回首页"
                  : "回到片场";
  const exploring = ready && !intro && !route;
  const held = useRef(new globalThis.Map<number, Partial<Input>>());
  const [touch, setTouch] = useState<Input>({ throttle: 0, steer: 0, brake: false });
  function publish() {
    const value = combineTouchInput(held.current.values());
    setTouch(value);
    api.current?.setInput(value);
  }
  function clear() {
    held.current.clear();
    publish();
  }
  const interaction = useRef<(s: string) => void>(() => {});
  function go(id: Station, guideOnly = false) {
    if (!ready) return;
    clear();
    drive();
    setGuide(guideOnly ? id : null);
    if (!guideOnly) api.current?.goTo(id);
  }
  function reset() {
    clear();
    setGuide(null);
    api.current?.reset();
    if (route) drive();
  }
  function openStation(id: Station) {
    open(
      id === "career" && hud.careerIndex != null
        ? storyRoute(hud.careerIndex)
        : destination(id, recent),
    );
  }
  interaction.current = (id) => {
    if (route || intro) return;
    if (id.startsWith("step/")) {
      const [, which, n] = id.split("/");
      if (which === "cards" || which === "toys") {
        setChapter((c) => ({ ...c, [which]: Number(n) }));
        open(ipRoute(which));
      }
      return;
    }
    if (id.startsWith("career:")) open(storyRoute(Number(id.slice(7))));
    else if (boothAt(id)) open(id as Route);
    else if (projectAt(id)) open(id as Route);
    else if (stationAt(id)) openStation(id as Station);
  };
  useEffect(() => {
    const coarse = matchMedia("(pointer: coarse)"),
      noHover = matchMedia("(hover: none)");
    const detect = () =>
      setTouchMode(coarse.matches || (navigator.maxTouchPoints > 0 && noHover.matches));
    detect();
    coarse.addEventListener("change", detect);
    noHover.addEventListener("change", detect);
    addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      coarse.removeEventListener("change", detect);
      noHover.removeEventListener("change", detect);
      removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);
  useEffect(() => {
    let live = true;
    const el = canvas.current!;
    function lost(e: Event) {
      e.preventDefault();
      if (!live) return;
      api.current?.dispose();
      api.current = null;
      setReady(false);
      setError(true);
      setSound(false);
    }
    el.addEventListener("webglcontextlost", lost);
    import("@/lib/world/scene")
      .then(async ({ createWorld }) => {
        if (!live) return;
        let preferLow = false;
        let initialVehicle: VehicleId = "huracan";
        try {
          preferLow = localStorage.getItem("pi-quality") === "low";
          initialVehicle = carSpec(localStorage.getItem(carKey)).id;
        } catch {}
        const world = await createWorld(
          el,
          (s) => {
            if (live) setHud(s);
          },
          (id) => interaction.current(id),
          preferLow,
          initialVehicle,
        );
        if (!live) {
          world.dispose();
          return;
        }
        api.current = world;
        setReady(true);
        setLow(preferLow);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
      el.removeEventListener("webglcontextlost", lost);
      api.current?.dispose();
      api.current = null;
    };
  }, []);
  useEffect(() => {
    clear();
  }, [route, touchMode]);
  useEffect(() => {
    const world = api.current;
    if (!ready || !world) return;
    world.setIntro(intro);
    world.setPaused(Boolean(route));
    world.setShowcase(
      booth?.id ?? stage?.category ?? null,
      booth ? String(chapter[booth.id]) : stage?.id,
    );
    world.setCareer(story?.index ?? null);
    if (!route && !intro)
      requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }));
  }, [ready, route, stage, story, intro, booth, chapter]);
  useEffect(() => {
    if (ready) api.current?.selectVehicle(garage ? preview : vehicle, garage);
  }, [garage, preview, vehicle, ready]);
  useEffect(() => {
    api.current?.setQuality(low);
  }, [low, ready]);
  useEffect(() => {
    api.current?.setNight(night);
  }, [night, ready]);
  useEffect(() => {
    if (guide && exploring && hud.nearby === guide) setGuide(null);
  }, [guide, exploring, hud.nearby]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable="true"]')
      )
        return;
      if (e.code === "KeyG" && !e.repeat && (!route || garage)) {
        e.preventDefault();
        if (garage) close();
        else open("garage");
        return;
      }
      if (e.code === "KeyM" && !e.repeat && (!route || route === "map")) {
        e.preventDefault();
        if (route) close();
        else open("map");
        return;
      }
      if (route) return;
      if ((e.target as HTMLElement)?.closest("button,a") && ["Space", "Enter"].includes(e.code))
        return;
      if (e.code === "KeyR") reset();
      if (e.code === "Escape") setGuide(null);
      if (driverKeys.includes(e.code)) {
        setTouchMode(false);
        if (ready && intro) drive();
      }
      if (e.code === "KeyF" && !e.repeat) {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void root.current?.requestFullscreen?.().catch(() => {});
      }
    };
    addEventListener("keydown", handler);
    return () => removeEventListener("keydown", handler);
  }, [intro, route, ready, drive, close, open]);
  function pad(input: Partial<Input>) {
    function release(e: React.PointerEvent<HTMLButtonElement>) {
      held.current.delete(e.pointerId);
      publish();
    }
    return {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        held.current.set(e.pointerId, input);
        publish();
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
  }
  const nearby = destinations.find((p) => p.id === hud.nearby);
  const career = hud.careerIndex == null ? null : careerEntries[hud.careerIndex];
  const directionHint = guide ? direction(roadTo(hud.position, guide)) : null;
  useEffect(() => {
    api.current?.guide(exploring ? guide : null);
  }, [exploring, guide]);
  const props = { container: root.current, open, close, drive, back, ready };
  const toExhibit = (id: Booth) => (boothAt(parent)?.id === id ? close() : open(ipRoute(id)));
  const toTimeline = () => (parent === "timeline" ? close() : open("timeline"));
  const pins = hud.labels.filter((p) => p.visible && !(p.id === "career" && career));
  const idle = exploring && hud.speed < 10;
  return (
    <div
      ref={root}
      data-input-mode={touchMode ? "touch" : "keyboard"}
      onPointerDownCapture={(e) => {
        if (e.pointerType === "touch") setTouchMode(true);
      }}
      className={[
        "driving-world studio-world",
        touchMode ? "is-touch" : "is-keyboard",
        night ? "is-night" : "",
        intro || (!ready && !route) ? "is-intro" : "",
        stage || booth ? "is-viewing" : "",
        story ? "is-career-reading" : "",
        garage ? "is-garage" : "",
        ready ? "ready" : "",
      ].join(" ")}
    >
      <div className="world-frame">
        {!ready && !route && (
          <img
            className="world-poster"
            alt="李冠南的 PORTRAIT 杂志封面照"
            fetchPriority="high"
            width="1122"
            height="1122"
            src="/world/guannan-cover.jpg"
          />
        )}
        <canvas
          ref={canvas}
          className="world-canvas"
          tabIndex={exploring ? 0 : -1}
          aria-label={
            touchMode
              ? "按住方向键驾驶，双指前进与转向。点场景物件阅读，拖动画面调整视角。"
              : "WASD 或方向键驾驶，空格跳跃，B 刹车，E 或回车查看，R 复位，M 地图，G 车库。拖动平移，滚轮缩放。"
          }
        />
        {!ready && !route && (
          <div className="world-loading" role="status">
            <Film size={16} />
            <strong>{error ? "从内容地图开始" : "片场正在准备"}</strong>
            <small>{error ? "当前设备暂时无法显示 3D 场景" : "正在布光和搭景"}</small>
          </div>
        )}
      </div>
      {!route && (
        <header className="drive-header">
          <button
            type="button"
            className="drive-brand"
            onClick={reset}
            aria-label="冠南的片场，回到起点"
          >
            <span>π</span>
            <div>
              冠南的片场<small>FILM · PRODUCT · AI</small>
            </div>
          </button>
          <div className="drive-toolbar">
            <button
              className="garage-toggle"
              aria-label="打开车库"
              title={"车库 · " + carSpec(vehicle).name + " (G)"}
              onClick={() => open("garage")}
            >
              <CarFront size={19} />
              <span>车库</span>
              {!touchMode && <kbd>G</kbd>}
            </button>
            <button className="map-toggle" aria-label="打开探索地图" onClick={() => open("map")}>
              <Map size={18} />
              地图{!touchMode && <kbd>M</kbd>}
            </button>
            <button
              disabled={!ready}
              aria-label={sound ? "关闭声音" : "开启声音"}
              title={sound ? "关闭声音" : "开启声音"}
              onClick={() => {
                api.current?.setSound(!sound);
                setSound(!sound);
              }}
            >
              {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              aria-label={night ? "切换白天" : "切换夜晚"}
              title={night ? "切换白天" : "切换夜晚"}
              onClick={() => setNight(!night)}
            >
              {night ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              disabled={!ready}
              aria-label={low ? "开启精细画质" : "开启流畅画质"}
              title={low ? "开启精细画质" : "开启流畅画质"}
              aria-pressed={low}
              onClick={() => {
                try {
                  localStorage.setItem("pi-quality", !low ? "low" : "high");
                } catch {}
                setLow(!low);
              }}
            >
              <Settings2 size={18} />
            </button>
            <button aria-label="回到起点" title="回到起点" disabled={!ready} onClick={reset}>
              <RotateCcw size={18} />
            </button>
          </div>
        </header>
      )}
      {!route && (intro || !ready) && (
        <aside className="studio-intro">
          <span className="drive-eyebrow">WELCOME TO MY LITTLE SET</span>
          <h1>你好，我是冠南。</h1>
          <p>
            我在横店做{content.identity.roles[0]}。
            <br />
            从影院直播、卡牌上架，到影视 AI 工具。
          </p>
          <div className="intro-actions">
            {ready && (
              <button id="start-world" onClick={drive}>
                进入片场 <ArrowRight size={18} />
              </button>
            )}
            <button className="browse" onClick={() => open("map")}>
              <Map size={17} />
              {ready ? "直接看内容" : "打开内容地图"}
            </button>
          </div>
          <small>
            {ready
              ? touchMode
                ? "按住方向键驾驶，也可以直接点场景里的物件。"
                : "WASD / 方向键驾驶　·　M 打开地图"
              : "作品和履历都可以直接阅读。"}
          </small>
          <div className="intro-direct">
            <button onClick={() => open("project/aigc-portal")}>
              影视 AI 工作台 <ArrowUpRight size={14} />
            </button>
            <button onClick={() => open("about")}>
              联系我 <ArrowUpRight size={14} />
            </button>
          </div>
        </aside>
      )}
      {exploring && (
        <>
          <div className="place-labels">
            {pins.map((p) => {
              const id = p.id as Station,
                near = nearby?.id === id;
              return (
                <button
                  key={id}
                  className={"studio-pin " + (near ? "is-near" : "")}
                  style={{ left: p.x, top: p.y }}
                  aria-label={"查看" + place(id).name}
                  onClick={() => openStation(id)}
                >
                  <i />
                  <span>{id === "about" ? "认识我 · 联系" : place(id).name}</span>
                </button>
              );
            })}
          </div>
          {guide && directionHint && (
            <div className="guidance">
              <Navigation
                style={{ transform: "rotate(" + (directionHint.degrees - 45) + "deg)" }}
                size={20}
              />
              {place(guide).name}
              <small>{directionHint.distance} m</small>
              <button aria-label="取消指路" onClick={() => setGuide(null)}>
                <X size={17} />
              </button>
            </div>
          )}
          {!touchMode && (
            <div className="studio-instructions">
              <kbd>WASD / ↑↓←→</kbd> 驾驶　<kbd>SPACE</kbd> 跳跃　<kbd>B</kbd> 刹车
            </div>
          )}
          <button
            className="studio-progress"
            onClick={() => open("map")}
            aria-label="打开地图查看足迹"
          >
            <span>
              {visited.length} / {locations.length}
            </span>{" "}
            片场足迹
          </button>
          {nearby && idle && !career && (!guide || guide === nearby.id) && (
            <button className="enter-place" onClick={() => openStation(nearby.id)}>
              <span className="enter-key">{touchMode ? "查看" : "↵"}</span>
              <span>
                <small>
                  {resumeTitle(recent[nearby.id]) && nearby.id !== "lab"
                    ? "上次读到 · " + resumeTitle(recent[nearby.id])
                    : gates[nearby.id].summary}
                </small>
                <strong>{gates[nearby.id].title}</strong>
              </span>
              <ArrowUpRight size={18} />
            </button>
          )}
          {touchMode && (
            <div className="touch-drive" role="group" aria-label="触屏驾驶控制">
              <button
                aria-label="前进"
                aria-pressed={touch.throttle > 0}
                className="touch-up"
                {...pad({ throttle: 1 })}
              >
                <ArrowUp />
              </button>
              <button
                aria-label="左转"
                aria-pressed={touch.steer < 0}
                className="touch-left"
                {...pad({ steer: -1 })}
              >
                <ArrowLeft />
              </button>
              <button
                aria-label="倒车"
                aria-pressed={touch.throttle < 0}
                className="touch-down"
                {...pad({ throttle: -1 })}
              >
                <ArrowDown />
              </button>
              <button
                aria-label="右转"
                aria-pressed={touch.steer > 0}
                className="touch-right"
                {...pad({ steer: 1 })}
              >
                <ArrowRight />
              </button>
              <button
                aria-label="刹车"
                aria-pressed={touch.brake}
                className="touch-brake"
                {...pad({ brake: true })}
              >
                停
              </button>
            </div>
          )}
          <div className="career-markers">
            {hud.careerLabels
              ?.filter((p) => p.visible)
              .map((p) => (
                <button
                  key={p.index}
                  className={"career-year-marker " + (p.index === hud.careerIndex ? "is-near" : "")}
                  style={{ left: p.x, top: p.y }}
                  onClick={() => open(storyRoute(p.index))}
                  aria-label={
                    "阅读" + careerEntries[p.index].year + " " + careerEntries[p.index].title
                  }
                >
                  {careerEntries[p.index].year.replace(/\s/g, "")}
                </button>
              ))}
          </div>
          {career && idle && (
            <aside className="career-peek" aria-label="附近的履历摘要" aria-live="polite">
              <span className="career-peek-period">
                {career.year} · {career.role}
              </span>
              <h2>{career.headline}</h2>
              <p>{career.result}</p>
              <button onClick={() => open(storyRoute(career.index))}>
                打开这一段 <ArrowUpRight size={17} />
              </button>
            </aside>
          )}
        </>
      )}
      {garage && (
        <Garage
          container={root.current}
          current={vehicle}
          value={preview}
          ready={ready}
          failed={error}
          choose={pickVehicle}
          turn={(delta) => api.current?.turnVehicle(delta)}
          confirm={takeWheel}
          close={close}
        />
      )}
      {route === "map" && (
        <StudioMap
          container={root.current}
          position={hud.position}
          visited={visited}
          recent={recent}
          ready={ready}
          read={open}
          go={go}
          close={close}
          bookmark={mapMark}
        />
      )}
      {route === "timeline" && <Timeline {...props} parent={parent} />}
      {booth && (
        <IPReader
          {...props}
          booth={booth.id}
          parent={parent}
          step={chapter[booth.id]}
          pick={(n) => setChapter((c) => ({ ...c, [booth.id]: n }))}
          go={go}
        />
      )}
      {story && (
        <>
          <CareerReader
            container={root.current}
            index={story.index}
            onSelect={(n) => open(storyRoute(n), true)}
            onClose={close}
            onMap={() => (parent === "map" ? close() : open("map"))}
            onDrive={drive}
            ready={ready}
            back={back}
            toTimeline={toTimeline}
            toExhibit={toExhibit}
            related={linked?.title}
            showProject={() => {
              if (!linked) return;
              if (parent === projectRoute(linked)) close();
              else open(projectRoute(linked));
            }}
          />
          {!ready && (
            <div className="flat-poster">
              <strong>{story.year}</strong>
            </div>
          )}
        </>
      )}
      {stage && <Screening {...props} project={stage} parent={parent} />}
      {route &&
        !garage &&
        route !== "timeline" &&
        !booth &&
        route !== "map" &&
        !stage &&
        !story && (
          <Collection key={route} {...props} route={route} project={project} mark={labMark} />
        )}
    </div>
  );
}

"use client";
import { ArrowLeft, ArrowRight, ArrowUpRight, X, Map, CarFront } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { content } from "@/lib/world/content";
import { careerEntries } from "@/lib/world/career";
import { exhibits, ipRoute, displays, ipStory, type Booth } from "@/lib/world/merchandise";
import { storyAt, storyRoute, type Route, type Station } from "@/lib/world/guide";

type Props = {
  container: HTMLElement | null;
  parent?: Route;
  open: (r: Route, replace?: boolean) => void;
  close: () => void;
  back: string;
  ready: boolean;
  drive: () => void;
};
const historyKey = storyRoute(careerEntries.find((c) => c.id === ipStory)!.index);

export function Timeline({ container, parent, open, close, back }: Props) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        container={container}
        className="world-dialog timeline"
        showCloseButton={false}
      >
        <div className="world-dialog-top">
          <span>LI GUANNAN　 /　 CAREER</span>
          <button onClick={close} aria-label="关闭履历总览">
            <X size={20} />
          </button>
        </div>
        <DialogTitle className="world-dialog-title">李冠南 · 履历总览</DialogTitle>
        <DialogDescription className="world-dialog-description">
          {content.identity.roles[0]}　/　影视数字化与 AI 应用　/　浙江横店
        </DialogDescription>
        <div className="timeline-scroll">
          <div className="timeline-exhibits">
            <strong>影视 IP 衍生</strong>
            <button onClick={() => open("ip/cards")}>
              卡牌 · 400+ 影城 <ArrowUpRight size={15} />
            </button>
            <button onClick={() => open("ip/toys")}>
              玩具 · 6 家门店 <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="timeline-grid">
            {careerEntries.map((e) => (
              <button
                key={e.id}
                className={"timeline-row " + (e.id === ipStory ? "merch-row" : "")}
                aria-label={e.year + " " + e.title}
                onClick={() =>
                  storyAt(parent)?.id === e.id
                    ? close()
                    : open(storyRoute(e.index), !!storyAt(parent))
                }
              >
                <time>{e.year.replace(/\s/g, "")}</time>
                <span>
                  <b>{e.title}</b>
                  <small>{e.result}</small>
                </span>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
        </div>
        <div className="timeline-bottom">
          <button onClick={close}>
            <ArrowLeft size={15} />
            {back}
          </button>
          <button onClick={() => open("about")}>
            联系我 <ArrowUpRight size={15} />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function IPReader({
  container,
  open,
  close,
  drive,
  back,
  parent,
  ready,
  booth,
  step,
  pick,
  go,
}: Props & {
  booth: Booth;
  step: number;
  pick: (n: number) => void;
  go: (id: Station, guided?: boolean) => void;
}) {
  const section = displays[booth],
    item = section.chapters[step];
  const shift = (n: number) => pick((step + n + section.chapters.length) % section.chapters.length);
  const follow = (target: Route) => (target === parent ? close() : open(target));
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        container={container}
        anchored
        className="showcase-ui ip-display"
        showCloseButton={false}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            e.stopPropagation();
            shift(e.key === "ArrowRight" ? 1 : -1);
          }
          if (e.code === "KeyM" && !e.repeat) follow("map");
        }}
      >
        <div className="showcase-top">
          <button onClick={close} className="showcase-exit">
            <ArrowLeft size={16} />
            {back}
          </button>
          {parent !== "map" && (
            <button onClick={() => follow("map")} aria-label="展区地图">
              <Map size={17} />
              地图
            </button>
          )}
          {ready && (
            <button aria-label="从展区继续驾驶" onClick={drive}>
              <X size={18} />
            </button>
          )}
        </div>
        {!ready && (
          <div className="flat-poster">
            <strong>
              {section.metric}
              <br />
              {section.period}
            </strong>
          </div>
        )}
        <div className="ip-tabs" aria-label="选择展位">
          {exhibits.map((p) => (
            <button
              key={p.id}
              aria-pressed={p.id === booth}
              onClick={() => {
                if (p.id !== booth) open(ipRoute(p.id), true);
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="showcase-detail">
          <div className="showcase-copy ip-copy" key={booth}>
            <small>影视 IP 衍生展区　 /　 2024—2025</small>
            <DialogTitle className="showcase-title">{section.title}</DialogTitle>
            <div className="ip-outcome">
              <b>{section.metric}</b>
              <span>{section.period}</span>
            </div>
            <DialogDescription className="showcase-description">
              {section.summary}
            </DialogDescription>
            <div className="ip-steps" aria-label="工作环节">
              {section.chapters.map(([name], n) => (
                <button key={name} aria-pressed={step === n} onClick={() => pick(n)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="ip-note" aria-live="polite">
              <strong>{item[1]}</strong>
              <p>{item[2]}</p>
            </div>
            <p className="art-label">展品为原创示意模型。</p>
            <div className="ip-more">
              <button onClick={() => follow(historyKey)}>
                回看这段履历 <ArrowUpRight size={14} />
              </button>
              {booth === "cards" && (
                <button onClick={() => follow("project/card-ip")}>
                  查看作品 <ArrowUpRight size={14} />
                </button>
              )}
              {ready && (
                <button onClick={() => go(booth)}>
                  <CarFront size={16} />
                  把车停到这里
                </button>
              )}
            </div>
          </div>
          <div className="showcase-nav">
            <button aria-label="上一环节" onClick={() => shift(-1)}>
              <ArrowLeft size={18} />
            </button>
            <span>
              {item[0]}　{step + 1} / {section.chapters.length}
            </span>
            <button aria-label="下一环节" onClick={() => shift(1)}>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

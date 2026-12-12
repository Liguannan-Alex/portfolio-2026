"use client";
import { useRef, useState, useCallback, type ReactNode } from "react";
import { Minus, Plus, LocateFixed } from "lucide-react";
const cap = (n: number, range: number) => Math.max(-range, Math.min(range, n));
const start = { x: 0, y: 0, scale: 1 };
type Position = { x: number; y: number };
type View = Position & { scale: number };
export function AtlasViewport({
  children,
  position,
  expanded,
}: {
  children: ReactNode;
  position?: Position;
  expanded: boolean;
}) {
  const [side, setSide] = useState(0);
  const [v, setV] = useState<View>(start);
  const state = useRef(v);
  const pointers = useRef(new Map<number, Position>());
  const baseline = useRef<{ view: View; center: Position; spacing: number }>({
    view: start,
    center: { x: 0, y: 0 },
    spacing: 0,
  });
  const drag = useRef(false);
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      function size() {
        const width = el!.clientWidth,
          height = el!.clientHeight;
        // The island spans 76% of its square. Use a tighter horizontal crop in portrait.
        const s = Math.min(width * 1.15, height);
        if (s > 0) {
          const wide =
            expanded && window.matchMedia("(min-width:851px) and (min-height:581px)").matches;
          const initial = wide ? { scale: 1.45, x: 0, y: 0.15 * s } : start;
          setSide(s);
          state.current = initial;
          setV(initial);
        }
      }
      size();
      const obs = new ResizeObserver(size);
      obs.observe(el);
      return () => obs.disconnect();
    },
    [expanded],
  );
  const limit = (scale: number) => Math.max(1, Math.min(3, scale));
  function update(view: View) {
    const range = ((view.scale - 1) * side) / 2;
    state.current = { scale: view.scale, x: cap(view.x, range), y: cap(view.y, range) };
    setV(state.current);
  }
  function zoom(to: number, center = { x: 0, y: 0 }) {
    const scale = limit(to);
    const p = state.current;
    update({
      scale,
      x: center.x + ((p.x - center.x) * scale) / p.scale,
      y: center.y + ((p.y - center.y) * scale) / p.scale,
    });
  }
  function stats() {
    const [a, b] = [...pointers.current.values()];
    return {
      view: state.current,
      center: b ? { x: (b.x + a.x) / 2, y: (b.y + a.y) / 2 } : a,
      spacing: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0,
    };
  }
  function point(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.x - r.width / 2, y: e.clientY - r.y - r.height / 2 };
  }
  function release(e: React.PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size) baseline.current = stats();
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, point(e));
    const old = baseline.current,
      now = stats();
    if (
      !drag.current &&
      pointers.current.size === 1 &&
      Math.hypot(old.center.x - now.center.x, old.center.y - now.center.y) < 6
    )
      return;
    drag.current = true;
    if (!e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.setPointerCapture(e.pointerId);
    const scale = limit(old.view.scale * (old.spacing > 1 ? now.spacing / old.spacing : 1));
    update({
      scale,
      x: now.center.x + ((old.view.x - old.center.x) * scale) / old.view.scale,
      y: now.center.y + ((old.view.y - old.center.y) * scale) / old.view.scale,
    });
  }
  return (
    <div className="atlas-frame">
      <div
        ref={ref}
        className="atlas-viewport"
        style={{ cursor: v.scale > 1 ? "grab" : "auto" }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          if (!pointers.current.size) drag.current = false;
          pointers.current.set(e.pointerId, point(e));
          if (pointers.current.size > 1) drag.current = true;
          baseline.current = stats();
        }}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onClickCapture={(e) => {
          if (drag.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
            drag.current = false;
          }
        }}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) return;
          const r = e.currentTarget.getBoundingClientRect();
          zoom(state.current.scale * Math.exp(-e.deltaY * 0.002), {
            x: e.clientX - r.x - r.width / 2,
            y: e.clientY - r.y - r.height / 2,
          });
        }}
        onFocusCapture={(e) => {
          if (v.scale <= 1 || !e.target.matches("button:focus-visible")) return;
          const rect = e.target.getBoundingClientRect(),
            bounds = e.currentTarget.getBoundingClientRect();
          if (
            rect.left < bounds.left ||
            rect.top < bounds.top ||
            rect.right > bounds.right ||
            rect.bottom > bounds.bottom
          ) {
            update({
              ...v,
              x: v.x + bounds.x + bounds.width / 2 - rect.x - rect.width / 2,
              y: v.y + bounds.y + bounds.height / 2 - rect.y - rect.height / 2,
            });
          }
        }}
      >
        <div
          className="map-plate"
          style={{
            width: side * v.scale,
            height: side * v.scale,
            transform: "translate(-50%, -50%) translate(" + v.x + "px," + v.y + "px)",
          }}
        >
          {children}
        </div>
      </div>
      <div className="atlas-tools">
        <button aria-label="缩小地图" disabled={v.scale <= 1} onClick={() => zoom(v.scale - 0.5)}>
          <Minus size={16} />
        </button>
        <button aria-label="复位全图" onClick={() => update(start)}>
          {v.scale === 1 ? "全图" : Math.round(v.scale * 100) + "%"}
        </button>
        <button aria-label="放大地图" disabled={v.scale >= 3} onClick={() => zoom(v.scale + 0.5)}>
          <Plus size={17} />
        </button>
        {position && (
          <button
            title="定位小车"
            aria-label="定位小车"
            onClick={() =>
              update({
                scale: 2,
                x: -side * 2 * (position.x / 100 - 0.5),
                y: -side * 2 * (position.y / 100 - 0.5),
              })
            }
          >
            <LocateFixed size={17} />
          </button>
        )}
      </div>
    </div>
  );
}

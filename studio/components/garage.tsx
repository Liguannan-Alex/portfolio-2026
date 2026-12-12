"use client";
import { useRef, type CSSProperties } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Rotate3d, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { fleet, carSpec, nextCar, type VehicleId } from "@/lib/world/vehicles";

// Tiny side elevations double as a lightweight fallback before WebGL is ready.
function CarIcon({ id }: { id: VehicleId }) {
  const spec = carSpec(id),
    future = id === "pi01",
    l = id === "huracan";
  const shape = l
    ? "M4 32L7 24L34 18L60 7L83 7L109 15L131 17L132 30L125 34H8Z"
    : future
      ? "M3 28Q5 21 19 19Q45 2 72 4Q88 5 114 16L130 17L134 26L125 34H14Z"
      : "M4 31Q6 17 26 17L49 6Q68 -1 89 8L113 18L129 21L133 31L123 34H6Z";
  const glass = l
    ? "M39 18L61 9H82L96 17Z"
    : future
      ? "M25 18Q53 2 76 7L105 17L52 21Z"
      : "M35 17Q66 -5 100 17Z";
  return (
    <svg viewBox="0 0 136 48" aria-hidden="true">
      <ellipse cx="68" cy="37" rx="63" ry="4" fill="#04252a" opacity=".21" />
      {l && <path fill="#142431" d="M113 8h21v4h-9l-2 7h-4l2-7h-8z" />}
      <path d={shape} fill={spec.paint} stroke="#183747" strokeWidth="1.6" />
      <path d={glass} fill="#15333f" />
      <path d="M9 26L50 24L80 25L129 22L128 29L65 35L6 32Z" opacity=".18" fill="#0b182a" />
      <path
        d={
          l
            ? "M46 28L94 19L83 31L43 33Z"
            : future
              ? "M36 25L81 22L100 29L83 33H44Z"
              : "M69 6L65 19M96 20L91 31M42 22L68 23"
        }
        fill={id === "taycan" ? "none" : "#163643"}
        stroke="#163643"
        strokeWidth="1.5"
      />
      <path
        d={future ? "M5 26L20 20L69 22L86 30L126 26" : "M7 25L18 22"}
        fill="none"
        stroke={future ? "#65ffed" : "#fffef5"}
        strokeWidth="2.4"
      />
      <path d="M123 22L131 23" stroke="#ff3446" strokeWidth="3" />
      {[29, 106].map((x) => (
        <g key={x}>
          <circle cx={x} cy="32" r="11.2" fill="#10202b" />
          <circle
            cx={x}
            cy="32"
            r="7.6"
            fill="#152332"
            stroke={future ? "#78ffec" : "#91a5ae"}
            strokeWidth="1.6"
          />
          {future ? (
            <circle cx={x} cy="32" r="4.5" fill={spec.paint} />
          ) : (
            Array.from({ length: 5 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + i * 72 + " " + x + " 32)"}
                d={"M" + x + " 32l2 -6"}
                stroke={l ? "#deb26c" : "#e6eff6"}
                strokeWidth={l ? 1.5 : 3.4}
              />
            ))
          )}
        </g>
      ))}
    </svg>
  );
}

type Props = {
  container: HTMLElement | null;
  current: VehicleId;
  value: VehicleId;
  choose: (id: VehicleId) => void;
  turn: (delta: number) => void;
  confirm: () => void;
  close: () => void;
  ready: boolean;
  failed: boolean;
};
export function Garage({
  container,
  current,
  value,
  choose,
  turn,
  confirm,
  close,
  ready,
  failed,
}: Props) {
  const drag = useRef<{ id: number; x: number } | null>(null);
  const spec = carSpec(value);
  const step = (d: number) => choose(nextCar(value, d));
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
        showCloseButton={false}
        className="garage"
        style={{ "--accent-car": spec.accent } as CSSProperties}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            e.stopPropagation();
            step(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <section className="turntable">
          <div className="garage-caption" aria-live="polite">
            <small>
              <i />
              {spec.brand}　/　{spec.finish}
            </small>
            <strong>{spec.name}</strong>
          </div>
          <div
            className="spin-area"
            aria-hidden="true"
            onPointerDown={(e) => {
              if (e.button !== 0 || drag.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { id: e.pointerId, x: e.clientX };
            }}
            onPointerMove={(e) => {
              if (drag.current?.id !== e.pointerId) return;
              const dx = e.clientX - drag.current.x;
              drag.current.x = e.clientX;
              turn((dx * 5) / Math.max(270, e.currentTarget.clientWidth));
            }}
            onLostPointerCapture={(e) => {
              if (drag.current?.id === e.pointerId) drag.current = null;
            }}
          />
          {!ready && (
            <div className="garage-loading">
              <CarIcon id={value} />
              <small>{failed ? "当前设备仅支持平面预览" : "正在准备车辆"}</small>
            </div>
          )}
          {ready && (
            <div className="spin-controls">
              <button onClick={() => turn(-Math.PI / 4)} aria-label="向左旋转车辆">
                <ChevronLeft size={18} />
              </button>
              <span>
                <Rotate3d size={17} />
                拖动车身旋转
              </span>
              <button onClick={() => turn(Math.PI / 4)} aria-label="向右旋转车辆">
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </section>
        <section className="garage-options">
          <div className="garage-top">
            <div>
              <span>PI GUANNAN　/　GARAGE</span>
              <DialogTitle>片场车库</DialogTitle>
            </div>
            <button className="garage-close" aria-label="关闭车库" onClick={close}>
              <X size={20} />
            </button>
          </div>
          <div className="vehicle-list" role="group" aria-label="可选车辆">
            {fleet.map((v) => (
              <button
                key={v.id}
                className="vehicle-option"
                aria-pressed={value === v.id}
                data-vehicle={v.id}
                onClick={() => choose(v.id)}
                aria-label={
                  v.brand + " " + v.name + " " + v.type + (v.id === current ? " 当前座驾" : "")
                }
              >
                <CarIcon id={v.id} />
                <span>
                  <strong>{v.name}</strong>
                  <small>
                    {v.brand} · {v.type}
                  </small>
                </span>
                <i>{value === v.id && <Check size={14} strokeWidth={3} />}</i>
              </button>
            ))}
          </div>
          <div className="garage-bottom">
            <DialogDescription>{spec.description}</DialogDescription>
            <button className="take-wheel" onClick={confirm} disabled={!ready && !failed}>
              {failed ? "保存选择" : "驾驶 " + spec.name}
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}

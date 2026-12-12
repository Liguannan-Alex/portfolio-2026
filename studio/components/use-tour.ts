"use client";
import { useCallback, useEffect, useState } from "react";
import { locations } from "@/lib/world/driving";
import {
  destination,
  routeFromHash,
  stationAt,
  type Station,
  type Route,
  type Memory,
} from "@/lib/world/guide";

type Trail = { steps: Route[]; intro: boolean; depth: number };
const initial: Trail = { steps: [], intro: true, depth: 0 };
const visitedKey = "piguannan-discovered";
const resumeKey = "piguannan-last-read";
function saveLocation(next: Trail, push: boolean) {
  const hash = next.steps.length ? "#/" + next.steps.at(-1) : "";
  const state = { ...history.state, filmSet: next };
  const url = location.pathname + location.search + hash;
  if (push) history.pushState(state, "", url);
  else history.replaceState(state, "", url);
}
function readLocation(): Trail {
  const last = routeFromHash(location.hash);
  const saved = history.state?.filmSet;
  if (
    saved &&
    Array.isArray(saved.steps) &&
    saved.steps.at(-1) === last &&
    saved.steps.every((r: string) => routeFromHash("#/" + r))
  )
    return saved;
  if (last && stationAt(last) === last)
    return { ...initial, steps: [destination(last as Station)] };
  return { ...initial, steps: last ? [last] : [] };
}
export function useTour() {
  const [trail, setTrail] = useState<Trail>(initial);
  const [visited, setVisited] = useState<Station[]>([]);
  const [recent, setRecent] = useState<Memory>({});
  const route = trail.steps.at(-1);
  const parent = trail.steps.at(-2);
  useEffect(() => {
    try {
      const seen = JSON.parse(localStorage.getItem(visitedKey) || "[]");
      if (Array.isArray(seen))
        setVisited(locations.filter((p) => seen.includes(p.id)).map((p) => p.id));
      const saved = JSON.parse(localStorage.getItem(resumeKey) || "{}");
      setRecent(
        Object.fromEntries(
          locations
            .filter((p) => stationAt(saved?.[p.id]) === p.id)
            .map((p) => [p.id, saved[p.id]]),
        ),
      );
    } catch {
      /* Browsing works without storage. */
    }
    const restore = () => setTrail(readLocation());
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, []);
  useEffect(() => {
    const station = stationAt(route);
    if (!route || !station) return;
    setVisited((old) => {
      const next = old.includes(station) ? old : [...old, station];
      try {
        localStorage.setItem(visitedKey, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (!route.startsWith("project/") && !route.startsWith("career/")) return;
    setRecent((old) => {
      const next = { ...old, [station]: route };
      try {
        localStorage.setItem(resumeKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [route]);
  const open = useCallback(
    (to: Route, replace = false) => {
      if (to === route) return;
      const next = {
        ...trail,
        steps: [...(replace ? trail.steps.slice(0, -1) : trail.steps), to],
        depth: trail.depth + (replace ? 0 : 1),
      };
      saveLocation(next, !replace);
      setTrail(next);
    },
    [trail, route],
  );
  const close = useCallback(() => {
    if (!trail.steps.length) return;
    if (trail.depth > 0 && history.state?.filmSet?.depth === trail.depth) {
      history.back();
      return;
    }
    const next = { ...trail, depth: 0, steps: trail.steps.slice(0, -1) };
    saveLocation(next, false);
    setTrail(next);
  }, [trail]);
  const drive = useCallback(() => {
    const next = { steps: [], intro: false, depth: 0 };
    saveLocation(next, false);
    setTrail(next);
  }, []);
  return { route, parent, visited, recent, open, close, drive, intro: trail.intro && !route };
}

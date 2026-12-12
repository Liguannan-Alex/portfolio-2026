import test from "node:test";
import assert from "node:assert/strict";
import { locations } from "../lib/world/driving.ts";
import { exhibits, ipObstacles } from "../lib/world/merchandise.ts";
import { content } from "../lib/world/content.ts";
import { careerEntries, careerObstacles, findNearbyCareer } from "../lib/world/career.ts";
import {
  closestStation,
  destinations,
  destination,
  direction,
  featureStories,
  gates,
  parking,
  paths,
  projectAt,
  projectRoute,
  roadTo,
  routeFromHash,
  stationAt,
  storyAt,
  storyRoute,
} from "../lib/world/guide.ts";

test("each of the seven stops has an approach and a direct read", () => {
  assert.equal(locations.length, 7);
  assert.equal(closestStation({ x: 0, z: 7 }, null), "about");
  for (const { id } of locations) {
    assert.ok(gates[id].summary);
    assert.equal(stationAt(destination(id)), id);
    const p = parking(id);
    if (id === "career") assert.equal(findNearbyCareer(p), 0);
    else assert.equal(closestStation(p, null), id);
  }
});
test("every project and every story opens through a stable hash", () => {
  for (const p of content.projects)
    assert.equal(projectAt(routeFromHash("#/" + projectRoute(p))), p);
  for (const e of careerEntries)
    assert.equal(storyAt(routeFromHash("#/" + storyRoute(e.index))), e);
  for (const hash of [
    "#/capability/anything",
    "#/career/no-such-year",
    "#/project/toString",
    "#/project/",
    "",
  ])
    assert.equal(routeFromHash(hash), undefined);
  assert.equal(routeFromHash("#/map"), "map");
});
test("all four project links lead to authored career exhibits", () => {
  assert.equal(Object.keys(featureStories).length, 4);
  for (const [project, story] of Object.entries(featureStories)) {
    assert.equal(projectAt("project/" + project).category, "works");
    const record = storyAt("career/" + story);
    assert.equal(content.career[record.index].id, record.id);
    assert.ok(record.headline && record.result);
  }
  assert.equal(storyAt("career/" + featureStories["card-ip"]).index, 8);
});
test("resume is scoped to the correct station and ignores stale or corrupt entries", () => {
  assert.equal(destination("works", { works: "project/card-ip" }), "project/card-ip");
  assert.equal(destination("works", { works: "project/quiz" }), "project/aigc-portal");
  assert.equal(destination("career", { career: "career/no-such-year" }), storyRoute(0));
  assert.equal(destination("lab", { lab: "project/popcorn" }), "lab");
});
test("the display map and road guide share all connections", () => {
  const origin = { x: 0, z: 7 };
  const stop = (id) =>
    id === "about" ? origin : id === "career" ? parking(id) : destinations.find((p) => p.id === id);
  const xy = (p) => [p.x, p.z].join(",");
  const roads = new Set();
  for (const line of paths)
    for (let i = 1; i < line.length; i++) {
      roads.add(line[i - 1] + "|" + line[i]);
      roads.add(line[i] + "|" + line[i - 1]);
    }
  for (const from of destinations)
    for (const to of destinations) {
      const route = roadTo(stop(from.id), to.id);
      assert.equal(xy(route.at(-1)), xy(stop(to.id)));
      assert.ok(Number.isFinite(direction(route).degrees));
      for (let i = 1; i < route.length; i++)
        if (xy(route[i - 1]) !== xy(route[i]))
          assert.ok(roads.has(xy(route[i - 1]) + "|" + xy(route[i])), from.id + " to " + to.id);
    }
  assert.ok(!roads.has("-12,25|14,25"));
  assert.ok(roadTo(origin, "coffee").map(xy).includes("7,17"));
});
test("driving away from a turn still gives a usable next direction", () => {
  const route = roadTo({ x: -8.8, z: -11.8 }, "career");
  assert.equal(route.at(-1).x, 3);
  assert.ok(direction(route).distance > 0);
  assert.equal(
    direction([
      { x: 0, z: 0 },
      { x: -1, z: -1 },
    ]).degrees,
    0,
  );
});
import { props, treeObstacles, lampObstacles } from "../lib/world/layout.ts";
import { worldObstacles } from "../lib/world/driving.ts";
test("every paved centerline and parking point clears scenery with a turning margin", () => {
  const obstacles = [
    ...worldObstacles,
    ...ipObstacles,
    ...treeObstacles,
    ...lampObstacles,
    ...props,
    ...careerObstacles,
  ];
  // A 0.72 x 1.30 half-extent car sweeps a 1.49 radius, plus .06 for sampling.
  const conflicts = [];
  function check(a, b, label) {
    const samples = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1));
    for (const obs of obstacles) {
      let min = Infinity;
      for (let i = 0; i <= samples; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / samples,
          z = a[1] + ((b[1] - a[1]) * i) / samples;
        const d = Math.hypot(
          Math.max(0, Math.abs(obs.x - x) - obs.w / 2),
          Math.max(0, Math.abs(obs.z - z) - obs.d / 2),
        );
        min = Math.min(min, d);
      }
      if (min < 1.55) conflicts.push([label, obs.x, obs.z, +min.toFixed(2)]);
    }
  }
  for (const road of paths)
    for (let i = 1; i < road.length; i++)
      check(road[i - 1], road[i], road[i - 1] + " to " + road[i]);
  for (const { id } of destinations) {
    const { x, z } = parking(id);
    check([x, z], [x, z], id);
  }
  assert.equal(conflicts.length, 0, JSON.stringify(conflicts));
});
test("the northern exhibits have stable direct links without adding main stops", () => {
  assert.equal(destinations.length, 9);
  assert.equal(stationAt(routeFromHash("#/timeline")), "career");
  for (const { id } of exhibits) {
    const url = "ip/" + id;
    assert.equal(routeFromHash("#/" + url), url);
    assert.equal(destination(id), url);
    assert.equal(stationAt(url), "works");
    assert.equal(closestStation(parking(id), null), id);
    assert.equal(destination("works", { works: url }), destination("works"));
  }
  assert.equal(new Set(destinations.map(({ id }) => stationAt(destination(id)))).size, 7);
  for (const path of ["#/ip", "#/ip/other", "#/ip/cards/extra", "#/cards", "#/timeline/1"])
    assert.equal(routeFromHash(path), undefined);
});

import test from "node:test";
import assert from "node:assert/strict";
import { groundPlan, canPlant, verge } from "../lib/world/planting.ts";
import { parking, paths } from "../lib/world/guide.ts";
import { locations } from "../lib/world/driving.ts";
import { isCareerGround } from "../lib/world/career.ts";
const plants = groundPlan();

test("planting is deterministic and all eight understory forms are present", () => {
  const again = groundPlan();
  assert.equal(again.length, plants.length);
  assert.equal(new Set(plants.map((p) => p.kind)).size, 8);
  for (let i = 0; i < plants.length; i += 53) assert.deepEqual(plants[i], again[i]);
});
test("roots avoid paved lanes, parking pads, cases, lights and props", () => {
  for (const { x, z, margin, size } of plants) {
    assert.ok(canPlant(x, z, margin));
    assert.ok(verge(x, z) >= margin);
    assert.ok(!isCareerGround(x, z));
    assert.ok(size > 0 && Number.isFinite(size));
  }
  for (const line of paths) for (const [x, z] of line) assert.equal(canPlant(x, z, 0.01), false);
  for (const loc of locations) {
    const { x, z } = parking(loc.id);
    assert.equal(canPlant(x, z, 0.01), false);
  }
});
test("flowers in front of the portrait and slate stay below their lettering", () => {
  const near = plants.filter(
    (p) =>
      p.kind >= 4 &&
      ((p.x > -5.86 && p.x < -2.16 && p.z > 2.68 && p.z < 5.42) ||
        (p.x > 1.98 && p.x < 5.13 && p.z > 4.05 && p.z < 6.65)),
  );
  assert.ok(near.length > 0);
  for (const plant of near) assert.ok(plant.size < 0.64);
});

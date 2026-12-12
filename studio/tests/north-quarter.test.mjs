import test from "node:test";
import assert from "node:assert/strict";
import { Shape, ShapeGeometry } from "three";
import { outline, parking, closestStation } from "../lib/world/guide.ts";
import { careerObstacles } from "../lib/world/career.ts";
import { worldObstacles } from "../lib/world/driving.ts";
import { lampObstacles, treeObstacles, props } from "../lib/world/layout.ts";
import { ipObstacles, exhibits } from "../lib/world/merchandise.ts";
import { createVehiclePhysics } from "../lib/world/physics.ts";

test("both exhibition pads support the wheels and the car can drive across the north road", async () => {
  const shape = new Shape();
  outline.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
  shape.closePath();
  const geometry = new ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const ground = {
    positions: new Float32Array(geometry.getAttribute("position").array),
    indices: new Uint32Array(geometry.index.array),
  };
  const obstacles = [
    ...worldObstacles,
    ...ipObstacles,
    ...treeObstacles,
    ...lampObstacles,
    ...careerObstacles,
    ...props,
  ];
  const car = await createVehiclePhysics(obstacles, parking("cards"), ground);
  const idle = { throttle: 0, steer: 0, brake: false };
  try {
    for (const { id } of exhibits) {
      car.reset(parking(id));
      for (let i = 0; i < 120; i++) car.step(idle);
      const stopped = car.read();
      assert.ok(
        stopped.wheels.every((w) => w.contact),
        id,
      );
      assert.equal(closestStation(stopped, null), id);
    }
    car.reset(exhibits[0], -Math.PI / 2);
    for (let i = 0; i < 100; i++) car.step(idle);
    for (let i = 0; i < 240 && car.read().x < exhibits[1].x; i++)
      car.step({ ...idle, throttle: 1 });
    assert.equal(closestStation(car.read(), null), "toys");
    assert.ok(car.read().wheels.every((w) => w.contact));
  } finally {
    car.free();
    geometry.dispose();
  }
});

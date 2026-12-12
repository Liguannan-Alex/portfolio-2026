import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  fleet,
  carSpec,
  nextCar,
  wheelRadius,
  wheelOffsets,
  rideHeight,
  suspension,
} from "../lib/world/vehicles.ts";
import { makeVehicle } from "../lib/world/car-model.ts";
import { makeShowroom } from "../lib/world/showroom.ts";
import { routeFromHash, stationAt } from "../lib/world/guide.ts";
import { createVehiclePhysics, WHEEL_ANCHORS } from "../lib/world/physics.ts";

test("the garage has three choices, stable selection and no effect on the seven visits", () => {
  assert.equal(routeFromHash("#/garage"), "garage");
  assert.equal(stationAt("garage"), undefined);
  assert.deepEqual(
    fleet.map((v) => v.id),
    ["huracan", "taycan", "pi01"],
  );
  assert.equal(carSpec("invalid").id, "huracan");
  for (const car of fleet) {
    assert.equal(carSpec(car.id), car);
    assert.equal(nextCar(nextCar(car.id, 1), -1), car.id);
  }
  assert.equal(nextCar("pi01", 1), "huracan");
  assert.equal(nextCar("huracan", -1), "pi01");
});

test("three distinct shells share wheel anchors with the vehicle controller", () => {
  const sky = new T.Texture();
  const silhouettes = new Set();
  for (const { id } of fleet) {
    const car = makeVehicle(id, sky);
    try {
      const box = new T.Box3().setFromObject(car.root);
      const size = box.getSize(new T.Vector3());
      assert.ok(Math.abs(box.min.y + rideHeight) < 0.001);
      assert.ok(size.z > 3 && size.z < 3.7 && size.x < 2 && size.y < 1.3);
      silhouettes.add([size.x, size.y, size.z].join(","));
      let meshes = 0;
      car.root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));
      });
      assert.ok(meshes <= 45);
      assert.equal(car.wheels.length, 4);
      car.wheels.forEach(({ pivot, rolling }, i) => {
        assert.equal(pivot.position.z, WHEEL_ANCHORS[i].z);
        assert.equal(pivot.position.x, WHEEL_ANCHORS[i].x);
        assert.equal(rolling.parent, pivot);
        assert.ok(Math.abs(pivot.position.y + rideHeight - wheelRadius) < 0.00001);
      });
    } finally {
      car.dispose();
    }
  }
  assert.equal(silhouettes.size, 3);
  sky.dispose();
});

test("turning a preview never turns or detaches the road car", () => {
  const sky = new T.Texture(),
    stage = makeShowroom(true),
    car = makeVehicle("taycan", sky);
  const anchor = car.root.position.set(9, rideHeight, -34);
  const road = new T.Scene();
  road.add(car.root);
  try {
    stage.reset();
    stage.display(car);
    const initial = stage.angle();
    stage.turn(1.25);
    assert.equal(stage.angle(), initial + 1.25);
    stage.clear();
    assert.equal(car.root.parent, road);
    assert.deepEqual(anchor.toArray(), [9, rideHeight, -34]);
    assert.equal(car.root.rotation.y, 0);
  } finally {
    stage.dispose();
    car.dispose();
    sky.dispose();
  }
});

test("suspension keeps all new tyre treads level with the driving surface", async () => {
  assert.equal(wheelOffsets.length, 4);
  assert.ok(Math.abs(suspension + wheelRadius - 0.81) < 0.0001);
  const sim = await createVehiclePhysics([]);
  try {
    for (let i = 0; i < 180; i++) sim.step({ throttle: 0, steer: 0, brake: false });
    const pose = sim.read();
    for (const w of pose.wheels) {
      assert.equal(w.contact, true);
      assert.ok(Math.abs(pose.y - w.length - wheelRadius) < 0.015);
    }
  } finally {
    sim.free();
  }
});

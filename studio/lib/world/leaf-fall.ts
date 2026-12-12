import * as T from "three";
import { trees } from "./layout";
import { seeded } from "./planting";

// A few petals detach over each canopy. They drift along the gust, turn about
// their own axis, settle, and fade in place. The road is never covered by a layer.
export function leafFall(scene: T.Scene, materials: T.Material[], geometries: T.BufferGeometry[]) {
  const rng = seeded(4617);
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.5, 0, 0, -0.19, 0.07, 0.28, 0.23, 0.06, 0.23, 0.5, 0, 0, 0.23, 0.03, -0.24, -0.19, 0.08,
        -0.27, 0, -0.09, 0,
      ],
      3,
    ),
  );
  geo.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6]);
  geo.computeVertexNormals();
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const sample = trees.flatMap(([x, z, k]) =>
    Array.from({ length: k === 1 ? 8 : 4 }, (_, j) => {
      const angle = rng() * Math.PI * 2;
      return {
        x: x + 1.58 * Math.cos(angle) + (x === 30 && z === 12 ? -2.7 : 0),
        z: z + 1.54 * Math.sin(angle),
        h: 3.86 + rng() * 1.62,
        k,
        phase: rng() * 6.28,
        period: 7 + rng() * 6,
        delay: rng() * 12,
        size: (k === 1 ? 0.089 : 0.136) * (0.7 + rng() * 0.6),
        color:
          k === 0
            ? j % 2
              ? "#d6ca68"
              : "#a7b74d"
            : k === 1
              ? j % 2
                ? "#ffdad4"
                : "#ffafa3"
              : j % 2
                ? "#fbad41"
                : "#d47727",
      };
    }),
  );
  const stream = new T.InstancedMesh(geo, material, sample.length);
  stream.name = "Garden / falling petals";
  stream.frustumCulled = false;
  const dummy = new T.Object3D();
  sample.forEach((p, i) => stream.setColorAt(i, new T.Color(p.color)));
  geometries.push(geo);
  materials.push(material);
  scene.add(stream);
  return (t: number, enabled: boolean) => {
    stream.visible = enabled && t > 0;
    if (!stream.visible) return;
    for (let i = 0; i < sample.length; i++) {
      const p = sample[i],
        age = ((t + p.delay) % p.period) / p.period,
        fall = Math.min(1, age * 1.42);
      const swirl = p.phase + fall * 12;
      const spin = 1 - T.MathUtils.smoothstep(fall, 0.86, 1);
      const size =
        p.size *
        T.MathUtils.smoothstep(age, 0, 0.06) *
        (1 - T.MathUtils.smoothstep(age, 0.78, 0.994));
      dummy.position.set(
        p.x + fall * 1.94 + Math.cos(swirl) * 0.38,
        0.022 + p.h * (1 - fall) + 0.13 * spin * Math.sin(2 * swirl),
        p.z + 0.73 * fall + Math.sin(swirl) * 0.45,
      );
      dummy.rotation.set(
        Math.cos(swirl * 2.42) * 1.7 * spin,
        swirl * 0.7,
        spin * Math.sin(swirl * 1.53) * 1.21,
      );
      dummy.scale.set(size, size, p.k === 1 ? size * 1.4 : size);
      dummy.updateMatrix();
      stream.setMatrixAt(i, dummy.matrix);
    }
    stream.instanceMatrix.needsUpdate = true;
  };
}

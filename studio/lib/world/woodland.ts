import * as T from "three";
import { Surface, groundPlant, radial, twig } from "./plant-shapes";
import { seeded, type Plant } from "./planting";
import { leafFall } from "./leaf-fall";
import { trees } from "./layout";

const { Vector3: V, Color: C } = T;
type V3 = T.Vector3;
const up = new V(0, 1, 0);
const turn = 2.399963;
type Instance = { matrix: T.Matrix4; tint: T.Color };
type Wind = { clock: { value: number }; car: { value: T.Vector3 }; motion: { value: number } };
type Family = "tree" | "shrub" | "grass" | "flower";

// Keep the same deformation in the color and depth passes. Local height is
// zero at the stem base. A shared wave crosses each stand before the next one.
function animate(material: T.Material, family: Family, uniforms: Wind, shadow = false) {
  const crown = family === "tree",
    grass = family === "grass",
    shrub = family === "shrub";
  const wind = crown ? 0.118 : shrub ? 0.084 : grass ? 0.142 : 0.074;
  material.userData.wind = true;
  material.customProgramCacheKey = () => "garden-" + family + (shadow ? "-depth" : "-color");
  material.onBeforeCompile = (shader) => {
    shader.uniforms.gardenTime = uniforms.clock;
    shader.uniforms.gardenCar = uniforms.car;
    shader.uniforms.gardenMotion = uniforms.motion;
    shader.vertexShader =
      "uniform float gardenTime; uniform vec3 gardenCar; uniform float gardenMotion;\n" +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
    #include <begin_vertex>
    vec3 pivot=instanceMatrix[3].xyz;
    float weight=clamp(position.y*${grass ? "3.3" : shrub ? "1.15" : "1.02"},0.0,1.0);
    float g=sin(.72*pivot.x+.38*pivot.z-gardenTime*1.91);
    float gust=.6+.4*sin(.29*pivot.x-.43*pivot.z-gardenTime*1.21);
    float flutter=sin(pivot.x*3.91+pivot.z*3.55+position.x*1.8-gardenTime*3.86);
    float swing=(.36+.64*gust)*(.8*g+.2*flutter)*gardenMotion;
    vec3 drift=vec3(swing, -.16*abs(swing),.42*swing)*weight*weight*${wind.toFixed(3)};
    ${
      !crown
        ? `
    vec2 fromTire=pivot.xz-gardenCar.xz;
    float dist=length(fromTire);
    float press=1.-smoothstep(.66,1.58,dist);
    drift.xz+=.21*press*weight*fromTire/max(.12,dist);
    transformed.y*=1.-.72*press;
    `
        : ""
    }
    mat3 basis=mat3(instanceMatrix);
    vec3 lengths=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    transformed+=transpose(basis)*drift/max(lengths,vec3(.0001));
   `,
    );
    if (shadow) return;
    // Combine the real blade normal with a sky-facing component. This keeps
    // double-sided leaves readable in backlight without lighting the whole tree.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      `
    #include <normal_fragment_begin>
    vec3 skyN=normalize(mat3(viewMatrix)*vec3(-.08,1.0,.13));
    normal=normalize(mix(normal,skyN,${crown ? ".40" : grass ? ".79" : shrub ? ".44" : ".43"}));
   `,
    );
  };
}

function forest(make: (kind: number, x: number, z: number, items: Instance[]) => void) {
  const bark = new Surface(),
    rnd = seeded(963381);
  const pivot = new T.Object3D();
  for (const [x, z, k] of trees) {
    const barkColor = new C(k === 1 ? "#725044" : k === 2 ? "#815735" : "#66503b");
    const coast = x === 30 && z === 12;
    const byCamera = x === 9 && z === 5;
    const atAisle = x === 4 && z === -8;
    const scale = (0.87 + rnd() * 0.19) * (coast ? 0.79 : byCamera ? 0.91 : 1),
      twist = rnd() * 6.28;
    // Open the foreground at the two long views while keeping the root and its collider fixed.
    const lean = coast
      ? new V(-3.35, 0, 1.36)
      : byCamera
        ? new V(0.58, 0, -0.71)
        : atAisle
          ? new V(-1.21, 0, 0.45)
          : new V(0.43 * Math.sin(twist), 0, 0.4 * Math.cos(twist));
    const width = coast ? 0.57 : byCamera ? 0.84 : atAisle ? 0.82 : k === 2 ? 0.87 : 1;
    const origin = new V(x, -0.045, z);
    const trunk = [
      origin,
      origin.clone().add(radial(twist, 0.09, 0.46)),
      origin.clone().add(radial(twist + 0.31, 0.17, 1.29 * scale)),
      origin.clone().add(radial(twist + 1.22, 0.23, 2.22 * scale)),
      origin.clone().add(radial(twist + 0.56, 0.3, 3.3 * scale)),
      origin.clone().add(radial(twist - 0.37, 0.25, 4.6 * scale)),
    ];
    trunk.forEach((p, i) => p.addScaledVector(lean, [0, 0, 0.07, 0.27, 0.56, 0.85][i]));
    bark.limb(trunk, [0.463, 0.314, 0.254, 0.219, 0.158, 0.061], barkColor, 13, 0.61);
    for (let i = 0; i < 7; i++) {
      const a = turn * i + twist;
      bark.limb(
        [
          trunk[1],
          origin.clone().add(radial(a, 0.4, 0.158)),
          origin.clone().add(radial(a + 0.12, 0.7 + rnd() * 0.4, 0.013)),
        ],
        [0.115, 0.119, 0.018],
        barkColor,
        6,
        0.4,
      );
    }
    const instances: Instance[] = [];
    for (let i = 0; i < 14; i++) {
      const a = i * turn + twist + rnd() * 0.39,
        t = (i + 0.5) / 14;
      const spread =
        (0.34 + Math.sqrt(1 - t) * 1.87) * (0.83 + rnd() * 0.34) * (k === 1 ? 1.03 : 1) * width;
      const fork = i < 5 ? 2 : i < 10 ? 3 : 4;
      const start = trunk[fork].clone().lerp(trunk[fork + 1], rnd() * 0.63);
      const tip = origin
        .clone()
        .add(radial(a, spread, scale * (3.06 + 2.42 * t + 0.52 * rnd())))
        .addScaledVector(lean, 0.76 + 0.22 * t);
      const elbow = start
        .clone()
        .lerp(tip, 0.52)
        .add(radial(a + 0.83, 0.23, i % 2 ? 0.03 : -0.22));
      const rootColor = barkColor.clone().multiplyScalar(0.92 + rnd() * 0.33);
      bark.limb(
        [start, elbow, tip],
        [0.136 - 0.07 * t, 0.084 - 0.02 * t, 0.026],
        rootColor,
        7,
        0.52,
      );
      for (let j = 0; j < 4; j++) {
        const b = a + (j - 1.5) * 0.85 + (rnd() - 0.5) * 0.34;
        const base = elbow.clone().lerp(tip, 0.28 + 0.24 * j);
        const arm = base.clone().add(radial(b, (0.34 + 0.38 * rnd()) * width, 0.22 + 0.56 * rnd()));
        const mid = base
          .clone()
          .lerp(arm, 0.46)
          .add(radial(b + 0.22, 0.045, -0.046));
        bark.limb([base, mid, arm], [0.04, 0.026, 0.012], rootColor, 4, 0.28);
        for (let l = 0; l < 6; l++) {
          const az = b + turn * l + rnd() * 0.55;
          const tilt = 0.34 + 1.36 * rnd();
          const endpoint = arm.clone().lerp(mid, rnd() * 0.34);
          const outward = radial(az, Math.sin(tilt), Math.cos(tilt)).normalize();
          pivot.position.copy(endpoint);
          pivot.quaternion.setFromUnitVectors(up, outward);
          pivot.rotateY(rnd() * 6.28);
          pivot.scale
            .set(0.87 + rnd() * 0.49, 0.79 + rnd() * 0.54, 0.76 + rnd() * 0.6)
            .multiplyScalar(coast ? 0.73 : 1);
          pivot.updateMatrix();
          const rim = Math.min(1, Math.hypot(endpoint.x - x, endpoint.z - z) / 2.85);
          const lift = (0.43 + 0.6 * t + 0.2 * rim) * (0.74 + 0.56 * rnd());
          const tint = new C(1, 0.96 + rnd() * 0.08, 0.83 + rnd() * 0.21).multiplyScalar(
            lift * (k === 2 ? 0.82 : 1),
          );
          instances.push({ matrix: pivot.matrix.clone(), tint });
        }
      }
    }
    // Spread lower-detail subsets over the whole tree, rather than chopping off the top.
    for (let i = instances.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [instances[i], instances[j]] = [instances[j], instances[i]];
    }
    make(k, x, z, instances);
  }
  return bark.finish();
}

export function growLandscape(
  scene: T.Scene,
  materials: T.Material[],
  geometries: T.BufferGeometry[],
  plants: Plant[],
) {
  const fall = leafFall(scene, materials, geometries);
  const wind: Wind = {
    clock: { value: 0 },
    car: { value: new V() },
    motion: { value: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1 },
  };
  const batches: {
    mesh: T.InstancedMesh;
    count: number;
    family: Family;
    center: T.Vector3;
    shadow: boolean;
  }[] = [];
  const cache = new Map<Family, [T.MeshLambertMaterial, T.MeshDepthMaterial]>();
  function batch(g: T.BufferGeometry, instances: Instance[], family: Family, shadow: boolean) {
    if (!instances.length) return;
    if (!cache.has(family)) {
      const m = new T.MeshLambertMaterial({
        color: 0xffffff,
        side: T.DoubleSide,
        vertexColors: true,
      });
      const depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        side: T.DoubleSide,
      });
      animate(m, family, wind);
      animate(depth, family, wind, true);
      materials.push(m, depth);
      cache.set(family, [m, depth]);
    }
    const [m, depth] = cache.get(family)!;
    const mesh = new T.InstancedMesh(g, m, instances.length);
    mesh.name = "Garden / " + family;
    instances.forEach(({ matrix, tint }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint);
    });
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    mesh.customDepthMaterial = depth;
    mesh.computeBoundingSphere();
    mesh.boundingSphere!.radius += 0.38;
    scene.add(mesh);
    batches.push({ mesh, count: mesh.count, family, center: mesh.boundingSphere!.center, shadow });
  }
  const branches = [0, 1, 2, 3].map((i) => twig(i, 18 + 197 * i));
  geometries.push(...branches);
  const bark = forest((k, x, z, items) => batch(branches[k], items, "tree", true));
  const barkMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  // Long vertical bark fissures on the larger branches, in object space.
  barkMat.userData.wind = true;
  barkMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 barkPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n barkPos=position;",
      );
    shader.fragmentShader =
      "varying vec3 barkPos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     vec2 uvTree=barkPos.xz*vec2(43.,61.)+2.1*sin(barkPos.y*2.4+barkPos.xz*4.);
     float stria=sin(uvTree.x+1.5*sin(uvTree.y*.36))+sin(uvTree.y+barkPos.y*6.)*.57;
     float knot=sin(4.*stria+barkPos.y*11.)*.1;
     diffuseColor.rgb*=1.03+.20*stria+knot;
     diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.69,1.12,.65),diffuseColor.rgb,smoothstep(.08,.68,barkPos.y));
   `,
      );
  };
  barkMat.customProgramCacheKey = () => "garden-bark";
  const trunks = new T.Mesh(bark, barkMat);
  trunks.castShadow = trunks.receiveShadow = true;
  scene.add(trunks);
  materials.push(barkMat);
  geometries.push(bark);
  const rng = seeded(42389);
  const shapes = Array.from({ length: 7 }, (_, i) => groundPlant(i, 43208 + 7 * i));
  shapes.push(branches[3]);
  geometries.push(...shapes.slice(0, 7));
  const groups = new Map<number, Instance[]>();
  const pivot = new T.Object3D();
  for (const { kind, x, z, angle, size, shade } of plants) {
    const key = kind + 10 * (Math.floor((x + 40) / 12) + Math.floor((z + 40) / 12) * 10);
    let items = groups.get(key);
    if (!items) {
      items = [];
      groups.set(key, items);
    }
    const sprays = kind === 7 ? 6 : 1;
    for (let i = 0; i < sprays; i++) {
      pivot.position.set(x, 0.006, z);
      if (kind === 7) {
        pivot.quaternion.setFromUnitVectors(
          up,
          radial(angle + i * turn, 0.25 + rng(), 0.62 + rng() * 0.66).normalize(),
        );
        pivot.rotateY(6.28 * rng());
      } else pivot.rotation.set(0, angle, 0);
      const width = size * (0.83 + rng() * 0.31);
      pivot.scale.set(width, size * (0.83 + 0.3 * rng()), width);
      pivot.updateMatrix();
      const tint = new C(
        1.03 - rng() * 0.19,
        0.94 + 0.13 * rng(),
        0.8 + 0.29 * rng(),
      ).multiplyScalar(shade);
      items.push({ matrix: pivot.matrix.clone(), tint });
    }
  }
  for (const [key, items] of groups) {
    const kind = key % 10;
    batch(
      shapes[kind],
      items,
      kind === 7 ? "shrub" : kind === 0 ? "grass" : "flower",
      kind === 7 || kind >= 4,
    );
  }
  // Reduce density by distance and quality. This runs only on camera moves, not per leaf.
  const lastFocus = new V(1000, 0, 1000);
  let smooth: boolean | undefined;
  function detail(focus: V3, low: boolean) {
    if (lastFocus.distanceToSquared(focus) < 0.65 && smooth === low) return;
    lastFocus.copy(focus);
    smooth = low;
    for (const { mesh, count, family, center, shadow } of batches) {
      const d = Math.hypot(center.x - focus.x, center.z - focus.z);
      const tree = family === "tree",
        grass = family === "grass";
      const nearby = tree ? 10 : 15;
      const far = tree ? 28 : 31;
      const fraction =
        d < nearby
          ? 1
          : d > far
            ? tree
              ? 0.22
              : 0
            : 1 - ((d - nearby) / (far - nearby)) * (tree ? 0.78 : 0.92);
      mesh.count = Math.floor(count * fraction * (low ? (tree ? 0.49 : grass ? 0.31 : 0.5) : 1));
      mesh.visible = mesh.count > 0;
      mesh.castShadow = shadow && !low && d < (tree ? 18 : 16);
    }
  }
  return {
    detail,
    update(t: number, pos: V3) {
      wind.clock.value = t;
      wind.car.value.copy(pos);
      fall(t, !smooth && wind.motion.value > 0);
    },
    stats: () => ({
      trees: trees.length,
      plants: plants.length,
      batches: batches.length,
      wind: wind.motion.value,
      visible: batches.filter((b) => b.mesh.visible).reduce((s, b) => s + b.mesh.count, 0),
    }),
  };
}

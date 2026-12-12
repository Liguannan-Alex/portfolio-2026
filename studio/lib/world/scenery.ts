import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { locations } from "./driving";
import { trees, lampPosts } from "./layout";
import { paths } from "./guide";

export function seedRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// Paint the ground as one continuous surface. Repeated coplanar meshes used to
// leave hard seams where two roads met and where the car crossed the courtyard.
export function meadow(geometry: THREE.BufferGeometry) {
  const rand = seedRandom(86);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  const scale = canvas.width / 84;
  ctx.scale(scale, scale);
  ctx.translate(42, 42);
  ctx.fillStyle = "#839e65";
  ctx.fillRect(-42, -42, 84, 84);
  const disk = (x: number, z: number, r: number, color: string) => {
    ctx.beginPath();
    ctx.arc(x, z, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const haze = (x: number, z: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, z - r, r * 2, r * 2);
  };
  for (let i = 0; i < 330; i++)
    haze(rand() * 80 - 40, rand() * 80 - 40, 1 + rand() * 7, i % 2 ? "#d8cf6640" : "#205f5750");
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  function roads(w: number, color: string) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (const line of paths) {
      ctx.moveTo(line[0][0], line[0][1]);
      for (const [x, z] of line.slice(1)) ctx.lineTo(x, z);
    }
    ctx.stroke();
  }
  roads(4.35, "#5b794c");
  roads(4.17, "#e4ba81");
  roads(3.86, "#d49e6a");
  for (const p of locations) {
    const x = p.id === "about" ? 0 : p.x,
      z = p.id === "about" ? 7 : p.z;
    disk(x, z, 3.9, "#a47a51");
    disk(x, z, 3.8, "#ecd09a");
    disk(x, z, 3.65, "#d5a273");
    ctx.strokeStyle = "#f6d9a4";
    ctx.lineWidth = 0.07;
    ctx.setLineDash([0.36, 0.2]);
    ctx.beginPath();
    ctx.arc(x, z, 3.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    disk(x, z, 2.94, "#dfb17e");
  }
  for (let i = 0; i < 35500; i++) {
    const x = rand() * 82 - 41,
      z = rand() * 82 - 41;
    ctx.fillStyle = i % 3 ? "#ffefad33" : "#533e3721";
    ctx.fillRect(x, z, 0.04 + rand() * 0.11, 0.045);
  }
  for (const [x, z] of trees) haze(x, z, 4, "#203f42b0");
  for (const [x, z] of lampPosts) haze(x, z, 1.1, "#4935359a");
  for (const [x, z, r] of [
    [-4, 3, 3.3],
    [3.3, 4, 2.2],
    [-4.5, -1, 1.4],
    [4.5, -1, 1.4],
    [14, 19, 5],
    [-26, 1, 5],
    [28, -2, 5],
  ])
    haze(x, z, r, "#34332aa1");
  // Three's image origin is at the bottom of the texture.
  const pos = geometry.getAttribute("position"),
    uv = geometry.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 84 + 0.5, 0.5 - pos.getZ(i) / 84);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Batch only fixed props, preserving moving parts, labels and interactive meshes.
export function batchSet(
  scene: THREE.Scene,
  skip: Set<THREE.Object3D>,
  geometries: THREE.BufferGeometry[],
) {
  const byMaterial = new Map<THREE.Material, THREE.Mesh[]>();
  for (const o of scene.children) {
    if (
      !(o instanceof THREE.Mesh) ||
      o instanceof THREE.InstancedMesh ||
      skip.has(o) ||
      !(o.material instanceof THREE.MeshStandardMaterial) ||
      o.material.transparent ||
      o.material.map ||
      o.material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
    )
      continue;
    const group = byMaterial.get(o.material) ?? [];
    group.push(o);
    byMaterial.set(o.material, group);
  }
  for (const [mat, group] of byMaterial) {
    if (group.length < 4) continue;
    const source = group.map((o) => {
      o.updateMatrix();
      return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
        o.matrix,
      );
    });
    const geometry = mergeGeometries(source, false);
    source.forEach((g) => g.dispose());
    if (!geometry) continue;
    geometries.push(geometry);
    const batch = new THREE.Mesh(geometry, mat);
    batch.castShadow = true;
    batch.receiveShadow = true;
    group.forEach((o) => o.removeFromParent());
    scene.add(batch);
  }
}

export function softSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const c = canvas.getContext("2d")!,
    g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, "white");
  g.addColorStop(0.32, "#ffffff9a");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(canvas);
}

export function makeAtmosphere(
  scene: THREE.Scene,
  car: THREE.Group,
  lamps: THREE.Mesh[],
  textures: THREE.Texture[],
  materials: THREE.Material[],
  geometries: THREE.BufferGeometry[],
) {
  const rnd = seedRandom(987),
    glow = softSprite();
  textures.push(glow);
  const plane = new THREE.PlaneGeometry(1, 1);
  geometries.push(plane);
  const shadowTex = new THREE.MeshBasicMaterial({
    color: "#242235",
    map: glow,
    transparent: true,
    opacity: 0.87,
    depthWrite: false,
  });
  materials.push(shadowTex);
  const shadow = new THREE.Mesh(plane, shadowTex);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(3.9, 5.5, 1);
  scene.add(shadow);
  const lightMat = new THREE.SpriteMaterial({
    map: glow,
    color: "#ffc16a",
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const spill = new THREE.MeshBasicMaterial({
    map: glow,
    color: "#ffbb66",
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.push(lightMat, spill);
  lamps.forEach((lamp) => {
    const aura = new THREE.Sprite(lightMat);
    aura.scale.setScalar(2.7);
    aura.position.copy(lamp.position);
    scene.add(aura);
    const pool = new THREE.Mesh(plane, spill);
    pool.scale.set(7, 7, 1);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lamp.position.x, 0.089, lamp.position.z);
    scene.add(pool);
  });
  const lampGlow = new THREE.MeshBasicMaterial({
    color: "#fff4ab",
    transparent: true,
    depthWrite: false,
    map: glow,
    blending: THREE.AdditiveBlending,
  });
  materials.push(lampGlow);
  const head = new THREE.Mesh(plane, lampGlow);
  head.rotation.x = -Math.PI / 2;
  head.scale.set(4.4, 7, 1);
  scene.add(head);
  const brake = new THREE.SpriteMaterial({
    color: "#ff4937",
    transparent: true,
    map: glow,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.push(brake);
  for (const x of [-0.64, 0.64]) {
    const s = new THREE.Sprite(brake);
    s.position.set(x, -0.22, 1.62);
    s.scale.setScalar(0.57);
    car.add(s);
  }
  const count = 225;
  const particles = new THREE.BufferGeometry(),
    coords = new Float32Array(count * 3);
  particles.setAttribute("position", new THREE.BufferAttribute(coords, 3));
  const stars = new THREE.PointsMaterial({
    map: glow,
    size: 0.16,
    color: "#fff4c4",
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const motes = new THREE.Points(particles, stars);
  motes.frustumCulled = false;
  scene.add(motes);
  materials.push(stars);
  geometries.push(particles);
  const seeds = Array.from({ length: count }, () => [
    rnd() * 50 - 25,
    rnd() * 5 + 0.4,
    rnd() * 50 - 25,
    rnd() * 6,
  ]);
  const dustMat = new THREE.MeshBasicMaterial({
    color: "#ffe2ad",
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
  });
  const dot = new THREE.IcosahedronGeometry(1, 0);
  materials.push(dustMat);
  geometries.push(dot);
  const dust = new THREE.InstancedMesh(dot, dustMat, 56);
  dust.frustumCulled = false;
  scene.add(dust);
  const motes3d = Array.from({ length: 56 }, () => ({ age: 1, x: 0, y: 0, z: 0, drift: 0 }));
  const stamp = new THREE.Object3D(),
    delta = new THREE.Vector3();
  let index = 0,
    last = 0,
    previous = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (t: number, velocity: number, night: boolean, braking: boolean, low: boolean) => {
    const dt = Math.min(0.1, t - last);
    last = t;
    const { x, y, z } = car.position,
      yaw = car.rotation.y;
    delta.set(0, 0, -1).applyQuaternion(car.quaternion);
    head.visible = shadow.visible = car.visible;
    shadow.position.set(x, 0.078, z);
    shadow.rotation.z = Math.atan2(-delta.x, -delta.z);
    shadowTex.opacity = Math.max(0.04, 0.85 - Math.max(0, y - 1) * 0.53);
    brake.opacity = braking ? 1.0 : night ? 0.48 : 0.1;
    head.position.set(x + delta.x * 3.35, 0.096, z + delta.z * 3.35);
    head.rotation.z = shadow.rotation.z;
    lampGlow.opacity = night ? 0.57 : 0;
    lightMat.opacity = night ? 0.62 : 0.12;
    spill.opacity = night ? 0.55 : 0.06;
    motes.visible = !reduce && !low;
    if (motes.visible) {
      stars.opacity = night ? 0.95 : 0.51;
      stars.size = night ? 0.22 : 0.14;
      seeds.forEach(([a, b, c, d], i) => {
        coords[i * 3] = a + Math.sin(t * 0.52 + d) * 0.65;
        coords[i * 3 + 1] = b + Math.sin(t * 0.87 + a) * 0.35;
        coords[i * 3 + 2] = c + Math.cos(t * 0.42 + d) * 0.9;
      });
      particles.attributes.position.needsUpdate = true;
    }
    dust.visible = !reduce && !low;
    if (!dust.visible) return;
    dustMat.opacity = night ? 0.14 : 0.32;
    if (Math.abs(velocity) > 2.9 && y < 1.1 && t - previous > 0.027) {
      previous = t;
      for (const side of [-1, 1]) {
        const spread = side * (0.65 + rnd() * 0.17);
        const p = motes3d[index++ % 56];
        p.x = x - 1.1 * delta.x + spread * delta.z;
        p.z = z - 1.1 * delta.z - spread * delta.x;
        p.y = 0.19;
        p.drift = (rnd() - 0.5) * 0.72;
        p.age = 0;
      }
    }
    let n = 0;
    for (const p of motes3d) {
      if (p.age >= 1) continue;
      p.age += dt * 1.4;
      p.y += dt * 0.51;
      p.x += dt * p.drift;
      stamp.position.set(p.x, p.y, p.z);
      stamp.rotation.set(p.age * 2, yaw + p.drift, 0);
      stamp.scale.setScalar(0.13 * Math.max(0, 1 - p.age));
      stamp.updateMatrix();
      dust.setMatrixAt(n++, stamp.matrix);
    }
    dust.count = n;
    dust.instanceMatrix.needsUpdate = true;
  };
}

// Keep the vehicle visible through foreground scenery. Dither only the part
// directly in front of the car. The depth test and the shadows stay intact.
export function carSightline(scene: THREE.Scene, car: THREE.Group) {
  const center = { value: new THREE.Vector3(0, 0, 0) };
  const protectedMaterials = new Set<THREE.Material>();
  car.traverse((child) => {
    if (child instanceof THREE.Mesh) protectedMaterials.add(child.material);
  });
  scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const m = child.material;
    if (
      !(m instanceof THREE.Material) ||
      protectedMaterials.has(m) ||
      m.userData.terrain ||
      m.transparent ||
      (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && !m.userData.wind)
    )
      return;
    const prior = m.onBeforeCompile.bind(m);
    const key = m.customProgramCacheKey();
    protectedMaterials.add(m);
    m.onBeforeCompile = (shader, renderer) => {
      prior(shader, renderer);
      shader.uniforms.piCenter = center;
      shader.vertexShader =
        "varying vec3 piView;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n piView=mvPosition.xyz;",
        );
      shader.fragmentShader =
        "varying vec3 piView; uniform vec3 piCenter;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `
       #include <clipping_planes_fragment>
       if (piCenter.z < 0. && piView.z > piCenter.z + 1.15 && dot(piView-piCenter, viewMatrix[1].xyz) > -.40) {
         float radius = length(piView.xy * (piCenter.z / piView.z) - piCenter.xy);
         float hide = (1.-smoothstep(1.65,2.75,radius))*smoothstep(1.15,1.9,piView.z-piCenter.z);
         float grain = fract(52.982 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711,.005837))));
         if (grain < hide) discard;
       }
     `,
        );
    };
    m.customProgramCacheKey = () => "pi-car-sightline-v2-" + key;
  });
  return (camera: THREE.Camera, enabled: boolean) => {
    if (!enabled) {
      center.value.set(0, 0, 0);
      return;
    }
    camera.updateMatrixWorld();
    center.value.copy(car.position).applyMatrix4(camera.matrixWorldInverse);
  };
}

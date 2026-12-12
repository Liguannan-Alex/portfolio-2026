import * as THREE from "three";
import { makeShowroom } from "./showroom";
import { wheelRadius, type VehicleId } from "./vehicles";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { parking, closestStation, roadTo, destinations as locations, type Station } from "./guide";
import { type Input, type Point } from "./driving";
import { createVehiclePhysics, WHEEL_ANCHORS } from "./physics";
import { carSightline } from "./scenery";
import { makeEnvironment } from "./environment";
import { careerEntries, findNearbyCareer, normalizeCareerIndex } from "./career";

export type WorldHud = {
  speed: number;
  nearby: string | null;
  position: Point;
  labels: { id: string; x: number; y: number; visible: boolean }[];
  drivingTo: boolean;
  contactCount?: number;
  bodyY?: number;
  careerIndex?: number | null;
  careerLabels?: { index: number; x: number; y: number; visible: boolean }[];
};
export type WorldApi = {
  selectVehicle: (id: VehicleId, preview: boolean) => void;
  turnVehicle: (delta: number) => void;
  guide: (id: Station | null) => void;
  setIntro: (intro: boolean) => void;
  reset: () => void;
  goTo: (id: string) => void;
  setInput: (input: Partial<Input>) => void;
  setPaused: (value: boolean) => void;
  setQuality: (low: boolean) => void;
  setNight: (value: boolean) => void;
  setShowcase: (id: string | null, projectId?: string) => void;
  setSound: (on: boolean) => void;
  setCareer: (index: number | null) => void;
  dispose: () => void;
};
declare global {
  interface Window {
    render_game_to_text?: () => string;
    advanceTime?: (ms: number) => void;
  }
}
export async function createWorld(
  canvas: HTMLCanvasElement,
  onHud: (hud: WorldHud) => void,
  onInteract: (id: string) => void,
  preferLow = false,
  initialVehicle: VehicleId = "huracan",
): Promise<WorldApi> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = !preferLow;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c7cec7");
  scene.fog = new THREE.Fog("#c7cec7", 33, 78);
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 180);
  const ambient = new THREE.HemisphereLight("#cae6ff", "#f3b79c", 1.49);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight("#ffe2a7", 2.58);
  sun.position.set(-30, 38, -10);
  sun.castShadow = true;
  sun.position.set(-30, 38, -18);
  sun.target.position.set(0, 0, -8);
  scene.add(sun.target);
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -56,
    right: 56,
    top: 51,
    bottom: -51,
    near: 1,
    far: 110,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 1.95;
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  const rim = new THREE.DirectionalLight("#a0d9ff", 0.62);
  rim.position.set(19, 8, 32);
  scene.add(rim);
  const env = await makeEnvironment(
    scene,
    Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    initialVehicle,
  );
  const physics = await createVehiclePhysics(env.obstacles, undefined, env.groundPhysics);
  // Canvas antialiasing does not cover offscreen postprocessing targets.
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1000, 800), 0.25, 0.55, 0.82);
  composer.addPass(bloom);
  // Preserve fine grass, lettering and silhouettes instead of blurring the screen.
  composer.addPass(new OutputPass());
  let intro = true,
    steering = 0,
    lastDraw = -999,
    wakeUntil = 0,
    darkness = 0;
  let low = preferLow,
    night = false,
    paused = false,
    showcase: string | null = null,
    zoom = 28,
    time = 0,
    frame = 0,
    last = performance.now(),
    lastHud = 0,
    accumulator = 0,
    manualUntil = 0,
    disposed = false;
  let careerReading: number | null = null,
    activeCareer: number | null = null;
  const protectCar = carSightline(scene, env.car);
  const raycaster = new THREE.Raycaster();
  let targetId: Station | null = null;
  let stationFocus = 0;
  const routeMarks = new THREE.InstancedMesh(
    new THREE.RingGeometry(0.085, 0.185, 20),
    new THREE.MeshBasicMaterial({ color: "#fff3ab", side: THREE.DoubleSide, toneMapped: false }),
    96,
  );
  routeMarks.frustumCulled = false;
  routeMarks.visible = false;
  scene.add(routeMarks);
  const pin = new THREE.Object3D();
  pin.rotation.x = -Math.PI / 2;
  function markRoad() {
    routeMarks.visible = !!targetId && !paused && !intro;
    if (!targetId || !routeMarks.visible) return;
    const line = roadTo(car, targetId);
    let n = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i],
        length = Math.hypot(a.x - b.x, a.z - b.z);
      for (let d = 0; d < length && n < 96; d += 1.05) {
        const x = a.x + ((b.x - a.x) * d) / length,
          z = a.z + ((b.z - a.z) * d) / length;
        if (Math.hypot(x - car.x, z - car.z) < 1.65) continue;
        pin.position.set(x, x > 3 && x < 8 && z > 13 && z < 19 ? 0.55 : 0.115, z);
        pin.scale.setScalar(reducedMotion ? 1 : 1 + 0.21 * Math.sin(n * 1.4 - time * 5));
        pin.updateMatrix();
        routeMarks.setMatrixAt(n++, pin.matrix);
      }
    }
    routeMarks.count = n;
    routeMarks.instanceMatrix.needsUpdate = true;
  }
  const moonAmbient = new THREE.Color("#7186ec"),
    moonSun = new THREE.Color("#9caaff"),
    moonSky = new THREE.Color("#172342");
  const sky = scene.background as THREE.Color;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const showroom = makeShowroom(reducedMotion);
  let garage = false;
  let touch: Input = { throttle: 0, steer: 0, brake: false };
  const keys = new Set<string>();
  let car = physics.read(),
    nearby: string | null = null;
  const center = new THREE.Vector3(car.x, 0, car.z),
    look = new THREE.Vector3(),
    desiredCam = new THREE.Vector3();
  const pan = new THREE.Vector2();
  let panDrag: {
    id: number;
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null = null;
  let audio: AudioContext | null = null,
    osc: OscillatorNode | null = null,
    gain: GainNode | null = null,
    sound = false;
  const initAudio = () => {
    if (audio) return;
    audio = new AudioContext();
    osc = audio.createOscillator();
    gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = 46;
    gain.gain.value = 0;
    osc.connect(gain).connect(audio.destination);
    osc.start();
  };
  const resize = () => {
    if (disposed) return;
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const dpr = low
      ? 1
      : Math.min(Math.max(devicePixelRatio, 1.35), 2, Math.sqrt(3900000 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    wakeUntil = performance.now() + 800;
    if (frame) render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const stateInput = (): Input => ({
    throttle: THREE.MathUtils.clamp(
      (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
        (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) +
        touch.throttle,
      -1,
      1,
    ),
    steer: THREE.MathUtils.clamp(
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
        (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) +
        touch.steer,
      -1,
      1,
    ),
    brake: keys.has("KeyB") || keys.has("ControlLeft") || touch.brake,
  });
  function step(dt: number) {
    if (garage) {
      showroom.advance(dt);
      return;
    }
    time += dt;
    if (!paused) {
      let input = stateInput();
      steering = THREE.MathUtils.damp(steering, input.steer, input.steer ? 10 : 16, dt);
      input.steer = steering;
      if (keys.has("ShiftLeft")) input = { ...input, throttle: input.throttle * 1.5 };
      physics.step(input, dt, keys.has("Space"));
      car = physics.read();
      if (car.y < -3 || Math.abs(car.x) > 75 || Math.abs(car.z) > 75) reset();
      if (input.throttle || input.steer) pan.multiplyScalar(0.97);
    }
    env.car.position.set(car.x, car.y, car.z);
    env.car.quaternion.copy(car.rotation);
    env.wheels.forEach((wheel, i) => {
      const anchor = WHEEL_ANCHORS[i],
        info = car.wheels[i];
      wheel.pivot.position.set(anchor.x, anchor.y - info.length, anchor.z);
      wheel.pivot.rotation.y = info.steering;
      wheel.rolling.rotation.x -= (car.speed * dt) / wheelRadius;
    });
    darkness = reducedMotion ? Number(night) : THREE.MathUtils.damp(darkness, Number(night), 4, dt);
    ambient.intensity = 1.33 - 0.57 * darkness;
    sun.intensity = 3.31 - 2.25 * darkness;
    rim.intensity = 0.77 + 0.29 * darkness;
    ambient.color.set("#cae6ff").lerp(moonAmbient, darkness);
    sun.color.set("#ffe2a7").lerp(moonSun, darkness);
    bloom.strength = (showcase ? 0.045 : 0.12) + (showcase ? 0.03 : 0.17) * darkness;
    renderer.toneMappingExposure = 1.07 - 0.12 * darkness;
    sky.set("#ffdeae").lerp(moonSky, darkness);
    (scene.fog as THREE.Fog).color.copy(sky);
    env.update(
      reducedMotion ? 0 : time,
      env.car.position,
      car.speed,
      night,
      stateInput().brake,
      low,
    );
    activeCareer = paused ? null : findNearbyCareer(car, activeCareer);
    env.career.update(time, activeCareer);
    env.district.update(time);
    const booth = env.district.focus(showcase);
    env.car.visible = !booth && careerReading === null;
    const focus =
      careerReading !== null
        ? env.career.focus(careerReading)
        : showcase
          ? (booth ?? env.screenGroups.get(showcase))
          : null;
    if (focus) {
      look.copy(focus.focus);
      desiredCam.copy(focus.camera);
      const offset = desiredCam.clone().sub(look);
      const height =
        careerReading !== null
          ? Math.max(4.51, 3.38 / camera.aspect)
          : booth
            ? Math.max(8.45, 13.8 / camera.aspect)
            : Math.max(8.45, 10.6 / camera.aspect);
      const distance = careerReading !== null ? 6.3 : booth ? 15 : 12;
      // Clip the streetlamp nearest the reels, while keeping the plaza floor in the frame.
      const near = careerReading !== null ? distance - 1.75 : booth ? 4 : 0.1;
      if (camera.near !== near) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
      const fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * distance)));
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      desiredCam.copy(look).add(offset.normalize().multiplyScalar(distance));
    } else if (intro && !paused) {
      look.set(0.18, 1.75, 4.1);
      const angle = 0.29 + (reducedMotion ? 0 : 0.055 * Math.sin(time * 0.35));
      const r = 31,
        tilt = 1.09;
      desiredCam.set(
        look.x + r * Math.sin(tilt) * Math.sin(angle),
        look.y + r * Math.cos(tilt),
        look.z + r * Math.sin(tilt) * Math.cos(angle),
      );
    } else {
      center.lerp(new THREE.Vector3(car.x, 0, car.z), 1 - Math.exp(-7 * dt));
      const ipStop = nearby === "cards" || nearby === "toys";
      const parked =
        (ipStop ||
          nearby === "career" ||
          nearby === "coffee" ||
          nearby === "radar" ||
          nearby === "works" ||
          nearby === "learn" ||
          nearby === "lab") &&
        Math.abs(car.speed) < 1.4 &&
        pan.length() < 0.25;
      stationFocus = reducedMotion
        ? Number(parked)
        : THREE.MathUtils.damp(stationFocus, Number(parked), parked ? 3 : 6, dt);
      look.set(
        center.x + pan.x,
        0.45 + (ipStop ? (camera.aspect < 0.8 ? 1.27 : 1.59) : 1.1) * stationFocus,
        center.z + pan.y - (ipStop ? (camera.aspect < 0.8 ? 2.85 : 3.98) : 3.35) * stationFocus,
      );
      const radius =
        zoom +
        3.55 * stationFocus +
        Math.min(Math.abs(car.speed) * 0.3, 3) +
        (camera.aspect < 0.8 ? 10 + (ipStop ? 7 * stationFocus : 0) : 0);
      const theta = Math.PI / 4 - (ipStop || nearby === "career" ? 0.57 : 0.41) * stationFocus,
        phi = Math.PI * 0.31;
      desiredCam.set(
        look.x + radius * Math.sin(phi) * Math.sin(theta),
        look.y + radius * Math.cos(phi),
        look.z + radius * Math.sin(phi) * Math.cos(theta),
      );
    }
    if (!focus && (camera.fov !== 25 || camera.near !== 0.1)) {
      camera.near = 0.1;
      camera.fov = 25;
      camera.updateProjectionMatrix();
    }
    if (reducedMotion) camera.position.copy(desiredCam);
    else camera.position.lerp(desiredCam, 1 - Math.exp(-(focus ? 9 : 7) * dt));
    camera.lookAt(look);
    nearby = activeCareer !== null ? "career" : closestStation(car, nearby);
    if (audio && gain && osc) {
      gain.gain.setTargetAtTime(
        sound && !paused ? 0.003 + Math.abs(car.speed) * 0.001 : 0,
        audio.currentTime,
        0.1,
      );
      const { id, voice } = env.vehicle.spec;
      const tone = id === "huracan" ? "triangle" : "sine";
      if (osc.type !== tone) osc.type = tone;
      osc.frequency.setTargetAtTime(
        voice[0] + Math.abs(car.speed) * voice[1],
        audio.currentTime,
        0.1,
      );
    }
  }
  function render() {
    if (garage) {
      showroom.render(renderer, camera.aspect);
      return;
    }
    env.garden.detail(look, low);
    protectCar(camera, !paused && !intro);
    markRoad();
    if (low) renderer.render(scene, camera);
    else composer.render();
  }
  function hud(now: number) {
    if (garage) return;
    if (now - lastHud < 90 || (paused && now > wakeUntil)) return;
    lastHud = now;
    const rect = canvas.getBoundingClientRect();
    const occupied: { x: number; y: number }[] = [];
    const careerLabels = env.career.anchors
      .map((a) => {
        const v = a.position.clone().project(camera);
        const x = (v.x * 0.5 + 0.5) * rect.width,
          y = (-v.y * 0.5 + 0.5) * rect.height;
        return {
          index: a.index,
          x,
          y,
          visible:
            !paused &&
            v.z < 1 &&
            x > 60 &&
            x < rect.width - 60 &&
            y > 116 &&
            y < rect.height - 50 &&
            Math.hypot(a.position.x - car.x, a.position.z - car.z) < 20,
        };
      })
      .sort((a, b) => Number(b.index === activeCareer) - Number(a.index === activeCareer));
    for (const p of careerLabels) {
      if (!p.visible) continue;
      if (occupied.some((a) => Math.abs(a.x - p.x) < 110 && Math.abs(a.y - p.y) < 46))
        p.visible = false;
      else occupied.push(p);
    }
    const labels = locations.map((p) => {
      const v = new THREE.Vector3(p.x, p.id === "about" ? 3.98 : 1.8, p.z).project(camera);
      const x = (v.x * 0.5 + 0.5) * rect.width,
        y = (-v.y * 0.5 + 0.5) * rect.height;
      return {
        id: p.id,
        x: THREE.MathUtils.clamp(
          x + (p.id === "about" && rect.width > 800 ? 112 : 0),
          68,
          rect.width - 68,
        ),
        y: Math.max(113, y),
        visible:
          !paused &&
          v.z < 1 &&
          Math.hypot(p.x - car.x, p.z - car.z) < 15 &&
          Math.abs(v.x) < 0.98 &&
          Math.abs(v.y) < 0.93,
      };
    });
    onHud({
      speed: Math.round(Math.abs(car.speed) * 3.6),
      nearby,
      position: { x: car.x, z: car.z },
      drivingTo: !!targetId,
      bodyY: car.y,
      contactCount: car.wheels.filter((w) => w.contact).length,
      careerIndex: activeCareer,
      careerLabels,
      labels,
    });
  }

  function tick(now: number) {
    if (disposed) return;
    frame = requestAnimationFrame(tick);
    if (document.hidden) {
      last = now;
      return;
    }
    const minInterval =
      garage && now > wakeUntil
        ? reducedMotion
          ? 200
          : 32
        : paused && now > wakeUntil
          ? 125
          : intro && !paused
            ? 32
            : 0;
    if (now - lastDraw < minInterval) return;
    lastDraw = now;
    accumulator += Math.min((now - last) / 1000, 0.1);
    last = now;
    if (now > manualUntil) {
      let steps = 0;
      while (accumulator >= 1 / 60 && steps < 6) {
        step(1 / 60);
        accumulator -= 1 / 60;
        steps++;
      }
    } else accumulator = 0;
    render();
    hud(now);
  }
  const reset = (p: Point = { x: 0, z: 7 }) => {
    careerReading = null;
    activeCareer = null;
    steering = 0;
    env.career.setReading(null);
    physics.reset(p);
    car = physics.read();
    keys.clear();
    touch = { throttle: 0, steer: 0, brake: false };
    pan.set(0, 0);
    center.set(car.x, 0, car.z);
    accumulator = 0;
  };
  const blur = () => {
    steering = 0;
    panDrag = null;
    keys.clear();
    touch = { throttle: 0, steer: 0, brake: false };
    physics.stop();
    car = physics.read();
    last = performance.now();
  };
  const keyDown = (e: KeyboardEvent) => {
    if (
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      paused ||
      (e.target as HTMLElement)?.closest('input,textarea,[contenteditable="true"],[role="dialog"]')
    )
      return;
    if ((e.target as HTMLElement)?.closest("button,a") && ["Space", "Enter"].includes(e.code))
      return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code))
      e.preventDefault();
    keys.add(e.code);
    if ((e.code === "KeyE" || e.code === "Enter") && nearby && !e.repeat)
      onInteract(activeCareer !== null ? `career:${activeCareer}` : nearby);
  };
  const keyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const down = (e: PointerEvent) => {
    if (intro || paused || e.button !== 0) return;
    if (panDrag) {
      panDrag.moved = true;
      return;
    }
    panDrag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!panDrag || panDrag.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - panDrag.x, e.clientY - panDrag.y) > 6) panDrag.moved = true;
    if (panDrag.moved) {
      const dx = (e.clientX - panDrag.lastX) * 0.028,
        dz = (e.clientY - panDrag.lastY) * 0.035;
      pan.x -= dx + dz;
      pan.y += dx - dz;
    }
    panDrag.lastX = e.clientX;
    panDrag.lastY = e.clientY;
  };
  const cancel = (e: PointerEvent) => {
    if (panDrag?.id === e.pointerId) panDrag = null;
  };
  const up = (e: PointerEvent) => {
    if (!panDrag || panDrag.id !== e.pointerId) return;
    const tap = !panDrag.moved && Math.hypot(e.clientX - panDrag.x, e.clientY - panDrag.y) < 8;
    panDrag = null;
    if (paused || !tap) return;
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      camera,
    );
    const targets = env.career.targets.filter((object) => {
      for (let node: THREE.Object3D | null = object; node; node = node.parent)
        if (!node.visible) return false;
      return true;
    });
    const hit = raycaster.intersectObjects([...targets, ...env.interactives], true)[0];
    if (!hit) return;
    for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) {
      if (node.userData.careerIndex !== undefined) {
        onInteract("career:" + node.userData.careerIndex);
        return;
      }
      if (node.userData.ipStep) {
        onInteract(node.userData.ipStep);
        return;
      }
      if (node.userData.station) {
        onInteract(node.userData.station);
        return;
      }
    }
  };
  const wheel = (e: WheelEvent) => {
    if (paused || intro) return;
    e.preventDefault();
    zoom = THREE.MathUtils.clamp(zoom + e.deltaY * 0.012, 21, 40);
  };
  addEventListener("keydown", keyDown);
  addEventListener("keyup", keyUp);
  addEventListener("blur", blur);
  document.addEventListener("visibilitychange", blur);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);
  canvas.addEventListener("wheel", wheel, { passive: false });
  window.render_game_to_text = () =>
    JSON.stringify({
      vehicle: {
        id: env.vehicle.spec.id,
        preview: garage,
        yaw: garage ? showroom.angle() : undefined,
        lights: night,
        rolling: env.wheels[0].rolling.rotation.x,
      },
      mode: garage ? "garage" : paused ? "reading" : intro ? "intro" : "exploring",
      route: location.hash,
      garden: env.garden.stats(),
      guide: targetId,
      roadMarks: routeMarks.visible ? routeMarks.count : 0,
      coordinates: "X east; Z south; +Y up; vehicle faces local -Z",
      car,
      input: stateInput(),
      nearby,
      showcase,
      career: {
        nearby: activeCareer,
        ...env.career.state(),
        entries: careerEntries.map((e) => ({ index: e.index, id: e.id, x: e.x, z: e.z })),
      },
      quality: low ? "low" : "high",
      rendering: {
        pixelRatio: renderer.getPixelRatio(),
        canvas: [canvas.width, canvas.height],
        postprocess: [composer.readBuffer.width, composer.readBuffer.height],
        samples: low ? 0 : target.samples,
        anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      },
      night,
      audio: { enabled: sound, state: audio?.state ?? "uninitialized" },
      view: {
        position: camera.position.toArray(),
        focus: look.toArray(),
        aspect: camera.aspect,
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      },
      locations: locations.map((p) => ({ id: p.id, x: p.x, z: p.z })),
    });
  window.advanceTime = (ms: number) => {
    manualUntil = performance.now() + 120;
    for (let i = 0; i < Math.ceil(ms / (1000 / 60)); i++) step(1 / 60);
    render();
    lastHud = 0;
    hud(performance.now());
  };
  for (let i = 0; i < 89; i++) physics.step({ steer: 0, throttle: 0, brake: false });
  step(1 / 60);
  camera.position.copy(desiredCam);
  camera.lookAt(look);
  render();
  frame = requestAnimationFrame(tick);
  return {
    selectVehicle: (id, preview) => {
      if (garage === preview && id === env.vehicle.spec.id) return;
      if (preview && !garage) showroom.reset();
      showroom.clear();
      env.selectVehicle(id);
      garage = preview;
      if (garage) {
        if (gain && audio) gain.gain.setTargetAtTime(0, audio.currentTime, 0.025);
        env.vehicle.lights(false, false);
        showroom.display(env.vehicle);
      } else {
        step(1 / 60);
        camera.position.copy(desiredCam);
        camera.lookAt(look);
      }
      wakeUntil = performance.now() + 700;
      resize();
    },
    turnVehicle: (delta) => {
      if (garage) {
        showroom.turn(delta);
        wakeUntil = performance.now() + 220;
      }
    },
    guide: (id) => {
      targetId = id;
    },
    setIntro: (value) => {
      intro = value;
      wakeUntil = performance.now() + 1200;
    },
    reset: () => reset(),
    goTo: (id) => {
      const p = locations.find((p) => p.id === id);
      if (p) reset(parking(p.id));
    },
    setInput: (input) => {
      if (!paused) touch = { ...touch, ...input };
    },
    setPaused: (value) => {
      wakeUntil = performance.now() + 1200;
      if (value === paused) return;
      paused = value;
      steering = 0;
      panDrag = null;
      keys.clear();
      touch = { throttle: 0, steer: 0, brake: false };
      physics.stop();
      car = physics.read();
    },
    setQuality: (value) => {
      if (low === value) return;
      low = value;
      renderer.shadowMap.enabled = !value;
      resize();
    },
    setNight: (value) => {
      night = value;
      wakeUntil = performance.now() + 1200;
    },
    setShowcase: (id, projectId) => {
      if (id) {
        careerReading = null;
        env.career.setReading(null);
      }
      showcase = id;
      env.district.select(id, projectId);
      if (id && projectId) void env.setPreview(id, projectId);
    },
    setCareer: (index) => {
      careerReading = index === null ? null : normalizeCareerIndex(index);
      env.career.setReading(careerReading);
      panDrag = null;
      if (index !== null) {
        showcase = null;
        paused = true;
        keys.clear();
        touch = { throttle: 0, steer: 0, brake: false };
        physics.stop();
        car = physics.read();
      }
    },
    setSound: (value) => {
      initAudio();
      sound = value;
      if (value) void audio?.resume();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("keydown", keyDown);
      removeEventListener("keyup", keyUp);
      removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", blur);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("lostpointercapture", cancel);
      canvas.removeEventListener("wheel", wheel);
      physics.free();
      routeMarks.material.dispose();
      routeMarks.geometry.dispose();
      routeMarks.dispose();
      showroom.dispose();
      env.dispose();
      bloom.dispose();
      composer.passes.at(-1)?.dispose();
      composer.dispose();
      renderer.dispose();
      void audio?.close();
      delete window.render_game_to_text;
      delete window.advanceTime;
    },
  };
}

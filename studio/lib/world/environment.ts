import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { worldObstacles } from "./driving";
import { outline, webImage } from "./guide";
import { courtyard, studioSky, makeWood } from "./art-direction";
import { batchSet, makeAtmosphere } from "./scenery";
import { lampPosts, treeObstacles, lampObstacles, props } from "./layout";
import { resultPoster } from "./poster";
import { content } from "./content";
import { makeCareerExhibit } from "./career-exhibit";
import { groundPlan } from "./planting";
import { growLandscape } from "./woodland";

export async function makeEnvironment(scene: THREE.Scene, anisotropy = 1) {
  const assets: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const loader = new THREE.TextureLoader();
  const configureTexture = (texture: THREE.Texture) => {
    texture.anisotropy = anisotropy;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  };
  const [gltf, avatar] = await Promise.all([
    new GLTFLoader().loadAsync("/world/vehicle.glb"),
    loader.loadAsync("/world/avatar.webp"),
  ]);
  assets.push(avatar);
  avatar.colorSpace = THREE.SRGBColorSpace;

  const sky = studioSky(),
    grain = makeWood();
  assets.push(sky, grain);
  const gold = "#efb664",
    patina = "#317b79",
    ink = "#193442";
  const cached = new Map<string, THREE.MeshStandardMaterial>();
  function mat(color: string) {
    if (!cached.has(color)) {
      const brass = color === gold || color === "#cc8b49";
      const enamel =
        color === ink ||
        color === patina ||
        color === "#28404c" ||
        color === "#344252" ||
        color === "#448e85";
      const m = new THREE.MeshStandardMaterial({
        color,
        roughness: brass ? 0.29 : enamel ? 0.39 : 0.84,
        metalness: brass ? 0.72 : enamel ? 0.18 : 0,
        map: color === "#9f5b3b" ? grain : null,
        envMap: brass || enamel ? sky : null,
        envMapIntensity: brass ? 0.7 : 0.27,
      });
      cached.set(color, m);
      materials.push(m);
    }
    return cached.get(color)!;
  }
  const dark = "#344252",
    wood = "#9f5b3b",
    pale = "#f6d19b",
    teal = "#448e85";
  function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = scene) {
    geometries.push(g);
    const o = new THREE.Mesh(g, m);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    parent: THREE.Object3D = scene,
    rounded = false,
  ) {
    const g = rounded
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.085, w * 0.16, h * 0.16, d * 0.16))
      : new THREE.BoxGeometry(w, h, d);
    const o = mesh(g, mat(color), parent);
    o.position.set(x, y, z);
    return o;
  }
  function cone(
    x: number,
    y: number,
    z: number,
    r: number,
    b: number,
    h: number,
    color: string,
    parent: THREE.Object3D = scene,
  ) {
    const o = mesh(new THREE.CylinderGeometry(r, b, h, 20), mat(color), parent);
    o.position.set(x, y, z);
    return o;
  }
  function cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: string,
    parent: THREE.Object3D = scene,
  ) {
    return cone(x, y, z, r, r, h, color, parent);
  }
  function text(text: string, w: number, h: number, bg = "#725c50", fg = "#fff0d2", size = 0.48) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round((1024 * h) / w);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = fg;
    ctx.font = `700 ${c.height * size}px Arial,"PingFang SC",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, c.width / 2, c.height * 0.52, c.width * 0.94);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    assets.push(t);
    const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
    materials.push(m);
    return mesh(new THREE.PlaneGeometry(w, h), m, new THREE.Group());
  }
  function sign(
    str: string,
    x: number,
    y: number,
    z: number,
    w = 6,
    h = 1,
    bg = wood,
    fg = "#fff0d2",
    parent: THREE.Object3D = scene,
    size = 0.48,
  ) {
    const o = text(str, w, h, bg, fg, size);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }

  const shape = new THREE.Shape();
  outline.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const topGeometry = new THREE.ShapeGeometry(shape);
  topGeometry.rotateX(-Math.PI / 2);
  const planting = groundPlan();
  const grassMap = courtyard(topGeometry, planting);
  assets.push(grassMap);
  const earth = new THREE.MeshStandardMaterial({ map: grassMap, roughness: 1 });
  materials.push(earth);
  const ground = mesh(topGeometry, earth);
  earth.userData.terrain = true;
  ground.castShadow = false;
  const edgeGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 1.5,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.35,
    bevelThickness: 0.15,
  });
  edgeGeometry.rotateX(-Math.PI / 2);
  edgeGeometry.translate(0, -1.68, 0);
  mesh(edgeGeometry, mat("#9d947b"));
  const indices = topGeometry.index
    ? new Uint32Array(topGeometry.index.array)
    : new Uint32Array(
        Array.from({ length: topGeometry.getAttribute("position").count }, (_, i) => i),
      );
  const groundPhysics = {
    positions: new Float32Array(topGeometry.getAttribute("position").array),
    indices,
  };
  const bridge = box(5, 0.15, 16, 3.5, 0.2, 5.5, "#bfa17c");
  bridge.rotation.x = 0.085;
  bridge.rotation.y = -0.55;
  bridge.updateMatrixWorld(true);
  const ramp = bridge.geometry.clone().applyMatrix4(bridge.matrixWorld);
  const rp = new Float32Array(ramp.getAttribute("position").array),
    ri = new Uint32Array(ramp.index!.array);
  const baseCount = groundPhysics.positions.length / 3;
  groundPhysics.positions = new Float32Array([...groundPhysics.positions, ...rp]);
  groundPhysics.indices = new Uint32Array([
    ...groundPhysics.indices,
    ...Array.from(ri, (v) => v + baseCount),
  ]);
  ramp.dispose();
  const waterUniforms = { time: { value: 0 } };
  const waterMat = new THREE.MeshStandardMaterial({
    color: "#6c9fa4",
    roughness: 0.28,
    metalness: 0.15,
  });
  materials.push(waterMat);
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.time;
    shader.vertexShader = "uniform float uTime;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n transformed.z += sin(position.x*.35+uTime)*.035+cos(position.y*.27+uTime*.8)*.04;",
    );
  };
  const water = mesh(new THREE.PlaneGeometry(240, 240, 80, 80), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.42;
  water.castShadow = false;
  // Warm practical lights punctuate the paths.
  const lamps: THREE.Mesh[] = [];
  function lamp(x: number, z: number) {
    box(x, 0.25, z, 0.7, 0.5, 0.7, "#817c7a");
    box(x, 1.5, z, 0.17, 2.3, 0.17, dark);
    box(x, 2.8, z, 0.65, 0.8, 0.65, dark);
    const m = new THREE.MeshStandardMaterial({
      color: "#ffcd84",
      emissive: "#ffa84f",
      emissiveIntensity: 1.2,
    });
    materials.push(m);
    const glow = mesh(new THREE.BoxGeometry(0.43, 0.53, 0.66), m);
    glow.position.set(x, 2.8, z);
    lamps.push(glow);
    box(x, 3.25, z, 0.8, 0.16, 0.8, dark);
    cone(x, 3.42, z, 0.05, 0.32, 0.22, dark);
    cone(x, 3.59, z, 0.065, 0.065, 0.15, pale);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) box(x + i * 0.237, 2.8, z + j * 0.237, 0.047, 0.58, 0.047, dark);
  }
  lampPosts.forEach(([x, z]) => lamp(x, z));
  // Welcome: a film gate, personal avatar and a small arrival court.
  const interactives: THREE.Object3D[] = [];
  function clickable<T extends THREE.Object3D>(node: T, id: string) {
    node.userData.station = id;
    interactives.push(node);
    return node;
  }
  const bulbs = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.7, 1.65, 0.54) });
  materials.push(bulbs);
  function marquee(x: number, y: number, z: number, r = 0.075) {
    const light = mesh(new THREE.SphereGeometry(r, 8, 6), bulbs);
    light.position.set(x, y, z);
    light.castShadow = false;
  }
  for (const x of [-4.5, 4.5]) {
    box(x, 2.6, -1, 0.56, 5.2, 0.62, wood);
    box(x, 0.42, -1, 0.94, 0.84, 0.95, dark);
    for (const y of [0.93, 3.95, 5.4]) box(x, y, -1, 0.81, 0.17, 0.83, pale);
  }
  box(0, 5.02, -1, 10.8, 1.2, 0.68, dark, scene, true);
  box(0, 5.76, -1, 11.3, 0.24, 1.1, wood);
  clickable(
    sign("π   /   冠 南 的 片 场", 0, 5.03, -0.63, 8.75, 0.86, dark, "#ffe4af", scene, 0.74),
    "about",
  );
  for (let j = 0; j < 24; j++) {
    marquee(-5 + (j * 10) / 23, 5.55, -0.58);
    marquee(-5 + (j * 10) / 23, 4.48, -0.58);
  }
  // Copper trim, timber brackets and a fluted canopy reference a small cinema entrance.
  for (const x of [-4.5, 4.5]) {
    box(x, 2.49, -0.674, 0.33, 2.65, 0.06, patina, scene, true);
    for (const y of [1.24, 3.68]) box(x, y, -0.632, 0.25, 0.058, 0.062, gold);
    for (const y of [0.13, 0.73, 1.12, 3.85, 4.13]) box(x, y, -1, 0.78, 0.083, 0.829, gold);
    box(x, 4.18, -1, 1.24, 0.24, 0.82, ink, scene, true);
  }
  box(0, 5.79, -1, 11.48, 0.21, 1.4, ink, scene, true);
  box(0, 5.68, -0.307, 11.59, 0.054, 0.065, gold);
  for (let j = 0; j < 32; j++) box(-5.47 + j * 0.353, 5.923, -1, 0.195, 0.112, 1.405, patina);
  box(0, 4.335, -0.634, 10.5, 0.086, 0.08, gold);
  // A framed portrait on a pair of wooden feet, facing the arrival court.
  const portraitGroup = clickable(new THREE.Group(), "about");
  portraitGroup.position.set(-3.72, 0, 3.52);
  portraitGroup.rotation.y = 0.53;
  scene.add(portraitGroup);
  for (const x of [-1.1, 1.1]) box(x, 0.57, 0, 0.2, 1.1, 0.25, wood, portraitGroup);
  box(0, 2.14, 0, 3.18, 3.55, 0.22, pale, portraitGroup, true);
  box(0, 2.17, 0.1, 3.02, 3.36, 0.15, "#2e5054", portraitGroup, true);
  box(0, 2.37, 0.157, 2.97, 2.91, 0.05, patina, portraitGroup, true);
  for (const x of [-1.54, 1.54]) box(x, 2.14, 0.16, 0.065, 3.5, 0.14, gold, portraitGroup, true);
  for (const y of [0.44, 3.84]) box(0, y, 0.164, 3.17, 0.07, 0.14, gold, portraitGroup, true);
  const avatarMat = new THREE.MeshBasicMaterial({
    map: avatar,
    transparent: true,
    toneMapped: false,
  });
  materials.push(avatarMat);
  const portrait = mesh(new THREE.PlaneGeometry(2.85, 2.85), avatarMat, portraitGroup);
  portrait.position.set(0, 2.39, 0.206);
  portrait.castShadow = false;
  sign("李冠南   /   GUANNAN", 0, 0.84, 0.208, 2.98, 0.53, dark, "#ffe4b2", portraitGroup, 0.56);
  for (const x of [-1.35, 1.35])
    for (const y of [0.51, 3.68]) {
      const bolt = mesh(new THREE.SphereGeometry(0.045, 6, 5), mat(pale), portraitGroup);
      bolt.position.set(x, y, 0.18);
    }
  // A 35 mm camera faces the car. The reels and tripod are made from geometry.
  const movie = clickable(new THREE.Group(), "works");
  scene.add(movie);
  movie.position.set(3.42, 0, 3.85);
  movie.rotation.y = -1.02;
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3;
    const leg = box(Math.sin(a) * 0.39, 1, Math.cos(a) * 0.39, 0.11, 2.1, 0.12, wood, movie);
    leg.rotation.order = "YXZ";
    leg.rotation.y = a;
    leg.rotation.x = -0.4;
    box(Math.sin(a) * 0.8, 0.09, Math.cos(a) * 0.8, 0.22, 0.18, 0.22, dark, movie);
  }
  box(0, 2, 0, 0.85, 0.22, 0.86, pale, movie);
  box(0, 2.55, 0, 1.02, 1.07, 1.67, "#28404c", movie, true);
  box(-0.53, 2.57, 0, 0.08, 0.72, 1.32, teal, movie, true);
  const mark = sign("π", -0.58, 2.6, 0, 0.5, 0.52, teal, pale, movie, 0.8);
  mark.rotation.y = -Math.PI / 2;
  for (const z of [-0.57, 0.55]) {
    const reel = cone(0, 3.51, z, 0.54, 0.54, 0.53, dark, movie);
    reel.rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      const brass = cone(side * 0.28, 3.51, z, 0.48, 0.48, 0.06, "#cc8b49", movie);
      brass.rotation.z = Math.PI / 2;
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * 0.4;
        const hole = cone(
          side * 0.32,
          3.51 + 0.287 * Math.cos(a),
          z + 0.287 * Math.sin(a),
          0.129,
          0.129,
          0.037,
          dark,
          movie,
        );
        hole.rotation.z = Math.PI / 2;
      }
    }
  }
  const lens = cone(0, 2.58, 1.12, 0.5, 0.24, 0.66, dark, movie);
  lens.rotation.x = Math.PI / 2;
  const glass = cone(0, 2.58, 1.46, 0.38, 0.38, 0.035, "#66a7ac", movie);
  glass.rotation.x = Math.PI / 2;
  // The other side of the camera is the visible one from the driveway.
  box(0.526, 2.55, 0, 0.058, 0.83, 1.43, patina, movie, true);
  const badge = sign("π", 0.57, 2.56, 0, 0.58, 0.58, patina, pale, movie, 0.81);
  badge.rotation.y = Math.PI / 2;
  for (const h of [2.19, 2.91]) box(0.57, h, 0, 0.076, 0.044, 1.35, gold, movie);
  for (const z of [-0.58, 0.58])
    for (const y of [2.31, 2.79])
      cone(0.6, y, z, 0.057, 0.057, 0.069, gold, movie).rotation.z = Math.PI / 2;
  for (const z of [-0.57, 0.55]) {
    for (const side of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.5, 0.045, 6, 30), mat(gold), movie);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * 0.31, 3.51, z);
      cone(side * 0.34, 3.51, z, 0.085, 0.085, 0.107, gold, movie).rotation.z = Math.PI / 2;
    }
  }
  for (const [z, r] of [
    [1, 0.327],
    [1.46, 0.491],
  ]) {
    const a = mesh(new THREE.TorusGeometry(r, 0.04, 8, 26), mat(gold), movie);
    a.position.set(0, 2.58, z);
  }
  // A low slate by the camera links to the screening room.
  const board = clickable(new THREE.Group(), "works");
  scene.add(board);
  board.position.set(3.45, 0, 5.56);
  board.rotation.y = 0.33;
  box(0, 0.63, 0, 2.45, 1.19, 0.15, dark, board, true);
  sign("作品放映场   ↗", 0, 0.56, 0.09, 2.22, 0.75, dark, pale, board, 0.52);
  for (let k = 0; k < 7; k++) {
    const stripe = box(-1.05 + k * 0.347, 1.09, 0.091, 0.15, 0.225, 0.024, "#f4e4c1", board);
    stripe.rotation.z = -0.52;
  }

  for (const x of [-1.175, 1.175]) box(x, 0.568, 0.088, 0.036, 0.93, 0.052, gold, board);
  box(0, 0.124, 0.088, 2.35, 0.036, 0.052, gold, board);
  // Central screening stage with real project screenshots.
  const screenGroups = new Map<
    string,
    {
      group: THREE.Group;
      screen: THREE.Mesh;
      title: THREE.Mesh;
      focus: THREE.Vector3;
      camera: THREE.Vector3;
    }
  >();
  const loadedImages = new Map<string, THREE.Texture>();
  const pending = new Map<string, Promise<THREE.Texture>>();
  let disposed = false;
  function fetchTexture(src: string) {
    if (!pending.has(src))
      pending.set(
        src,
        loader.loadAsync(webImage(src)).then((tex) => {
          if (disposed) {
            tex.dispose();
            return tex;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          configureTexture(tex);
          assets.push(tex);
          return tex;
        }),
      );
    return pending.get(src)!;
  }
  async function setPreview(id: string, projectId: string) {
    const target = screenGroups.get(id),
      item = content.projects.find((p) => p.id === projectId);
    if (!target || !item) return;
    target.screen.userData.project = projectId;
    let texture = loadedImages.get(projectId);
    if (!texture && item.image) {
      try {
        texture = await fetchTexture(item.image);
      } catch {
        /* A missing preview still has an authored title card. */
      }
    }
    if (disposed) return;
    if (!texture) {
      texture = resultPoster(item);
      configureTexture(texture);
      assets.push(texture);
    }
    loadedImages.set(projectId, texture);
    if (target.screen.userData.project !== projectId) return;
    const m = target.screen.material as THREE.MeshBasicMaterial;
    m.map = texture;
    m.color.set("#ffffff");
    m.needsUpdate = true;
  }
  function screenArt(obj: THREE.Mesh, path: string) {
    void fetchTexture(path)
      .then((texture) => {
        if (disposed) return;
        const m = obj.material as THREE.MeshBasicMaterial;
        m.map = texture;
        m.needsUpdate = true;
      })
      .catch(() => {
        /* The station labels remain readable offline. */
      });
  }
  function stage(id: string, x: number, z: number, label: string, projectId: string) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    box(0, 0.2, -4, 12, 0.4, 6, "#a58d73", group);
    for (let i = 0; i < 8; i++) box(0, 0.43, -6.4 + i * 0.65, 11.8, 0.08, 0.54, "#c6976c", group);
    for (const sx of [-5.1, 5.1]) box(sx, 3.5, -5, 0.35, 6.6, 0.4, wood, group);
    box(0, 6.35, -5, 11, 0.55, 0.8, wood, group);
    const title = sign(label, 0, 6.34, -4.54, 9.7, 0.48, wood, "#ffe7bc", group);
    box(0, 3.65, -5, 10.8, 5, 0.45, dark, group);
    const m = new THREE.MeshBasicMaterial({ color: "#193b43", toneMapped: false });
    materials.push(m);
    const screen = clickable(mesh(new THREE.PlaneGeometry(8, 5), m, group), id);
    screen.position.set(0, 3.55, -4.74);
    for (const h of [6.8, 0.85]) {
      box(0, h, -4.7, 10.8, 0.23, 0.21, ink, group);
      box(0, h + 0.15, -4.72, 11, 0.065, 0.32, gold, group);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const strip = box(
          side * (4.13 + i * 0.169),
          3.62,
          -4.63,
          0.245,
          5.63,
          0.31,
          i % 2 ? "#9e332a" : "#b44731",
          group,
          true,
        );
        strip.rotation.z = side * 0.024;
      }
      box(side * 4.63, 2.86, -4.38, 1.16, 0.13, 0.13, gold, group, true);
    }
    for (let i = 0; i < 21; i++) {
      marquee(x - 5 + i * 0.5, 6.81, z - 4.5);
      marquee(x - 5 + i * 0.5, 0.85, z - 4.5);
    }

    for (const sx of [-6.3, 6.3]) {
      const board = sign(
        sx < 0 ? "查看作品" : "项目介绍",
        sx,
        2.3,
        -3.2,
        2.5,
        0.75,
        "#c7a575",
        "#64584d",
        group,
      );
      clickable(board, id);
      board.rotation.y = sx < 0 ? 0.15 : -0.15;
      box(sx, 1, -3.25, 0.12, 2, 0.12, wood, group);
    }
    box(0, 0.55, -1.2, 7, 0.5, 1.2, "#be996f", group, true);
    const openBook = box(-1, 0.85, -1.2, 1.5, 0.09, 0.9, pale, group);
    openBook.rotation.y = 0.2;
    clickable(openBook, id);
    screenGroups.set(id, {
      group,
      screen,
      title,
      focus: new THREE.Vector3(x, 3.6, z - 4),
      camera: new THREE.Vector3(x + 1, 6.2, z + 15.5),
    });
    void setPreview(id, projectId);
  }
  stage("works", -17, -10, "作品放映场", "aigc-portal");
  stage("learn", -12, 25, "开放课堂", "ai-classroom");
  // Every career record has its own physical archive and readable approach.
  const career = makeCareerExhibit(scene, anisotropy);
  // GitHub arcade: cabinets and a popcorn cart tell the game-work story.
  const arcadeImages = ["/previews/hengdian-game.png", "/previews/portal.png"];
  for (let i = 0; i < 2; i++) {
    const x = -28 + i * 3.2,
      z = 1;
    box(x, 1.6, z, 2.6, 3.2, 2.4, i ? teal : dark, scene, true);
    box(x, 3.6, z, 2.8, 0.7, 2.2, i ? wood : "#b87961");
    const ma = new THREE.MeshBasicMaterial({ toneMapped: false });
    materials.push(ma);
    const sc = mesh(new THREE.PlaneGeometry(2.1, 1.7), ma);
    sc.position.set(x, 2.4, z + 1.23);
    clickable(sc, i ? "lab" : "project/hengdian-game");
    screenArt(sc, arcadeImages[i]);
    box(x, 1.2, z + 1.4, 2.5, 0.18, 0.9, wood);
    cyl(x - 0.5, 1.4, z + 1.5, 0.1, 0.3, dark);
    cyl(x + 0.5, 1.33, z + 1.5, 0.1, 0.05, "#efb576");
  }
  sign("OPEN SOURCE / 开源实验", -26.2, 4.5, 1.8, 7.6, 0.75, dark);
  const popcorn = box(-22.7, 1.1, 1.2, 2, 2.2, 1.8, "#c78661", scene, true);
  box(-22.7, 2.6, 1.2, 2.2, 0.35, 2, pale);
  clickable(popcorn, "project/popcorn");
  for (let i = 0; i < 12; i++) {
    const pop = mesh(new THREE.IcosahedronGeometry(0.24, 1), mat("#fff0c1"));
    pop.position.set(
      -23.25 + (i % 3) * 0.5,
      2.93 + Math.floor(i / 6) * 0.33,
      0.75 + Math.floor((i % 6) / 3) * 0.65,
    );
  }
  // Coffee kiosk is a small everyday tool station, with a real product preview.
  box(14, 1.65, 18.8, 7, 3.3, 3.3, pale, scene, true);
  box(14, 3.6, 18.8, 7.8, 0.45, 4.3, teal);
  box(14, 2.1, 20.5, 5.7, 1.5, 0.1, dark);
  box(14, 1.35, 21, 6.5, 0.2, 1, wood);

  for (let i = 0; i < 8; i++) box(10.6 + i * 0.95, 3.38, 21.3, 0.9, 0.3, 1.8, i % 2 ? teal : pale);
  for (const x of [11.7, 15.8]) {
    cyl(x, 1.65, 21, 0.26, 0.5, "#e9d3b0");
    cyl(x, 1.91, 21, 0.22, 0.02, "#6b4c36");
  }
  sign("排班 · 协作 · 一杯咖啡", 14, 0.09, 24, 7, 0.85, pale, "#64584d").rotation.x = -Math.PI / 2;
  // Café service window, folded canvas awning, roof rails, two chalk menus and cup handles.
  for (const x of [10.75, 17.25]) box(x, 1.76, 20.66, 0.21, 3.13, 0.19, patina);
  for (let i = 0; i < 9; i++)
    box(14, 0.2 + i * 0.126, 20.497, 6.8, 0.095, 0.07, i % 2 ? wood : "#bf7648");
  for (let i = 0; i < 8; i++) {
    const x = 10.6 + 0.95 * i;
    box(x, 3.09, 22.14, 0.95, 0.46, 0.12, i % 2 ? patina : pale, scene, true);
    box(x, 2.925, 22.21, 0.85, 0.056, 0.051, gold);
  }
  for (const z of [16.8, 20.82]) box(14, 3.88, z, 7.8, 0.16, 0.125, gold);
  for (let k = 0; k < 20; k++) box(10.5 + 0.37 * k, 3.85, 18.8, 0.083, 0.1, 3.98, "#306e65");
  for (const x of [11.7, 15.8]) {
    const handle = mesh(new THREE.TorusGeometry(0.146, 0.036, 6, 16), mat(pale));
    handle.position.set(x + 0.256, 1.68, 21);
    box(x, 2.6, 20.61, 1.05, 0.14, 0.14, gold);
    marquee(x, 2.48, 20.91, 0.086);
  }
  for (const x of [13.1, 14.46]) {
    box(x, 2.25, 20.61, 1.07, 0.97, 0.09, wood);
    sign(x < 14 ? "COFFEE" : "LATTE", x, 2.49, 20.67, 0.99, 0.35, ink, pale);
    for (let j = 0; j < 4; j++) box(x, 2.24 - j * 0.106, 20.68, 0.74 - j * 0.071, 0.02, 0.05, pale);
  }
  for (const offset of [-2.92, 2.92]) {
    box(14 + offset, 1.35, 21.02, 0.46, 0.43, 0.48, "#bd7144");
    for (let i = -2; i <= 2; i++)
      box(14 + offset + i * 0.06, 1.76, 21, 0.125, 0.58, 0.14, patina).rotation.z = -i * 0.31;
  }
  const roof = clickable(new THREE.Group(), "coffee");
  roof.position.set(14, 3.77, 21.72);
  scene.add(roof);
  box(0, 0, 0, 5.65, 0.94, 0.25, ink, roof, true);
  sign("暖豆咖啡   /   COFFEE", 0, 0, 0.14, 5.32, 0.87, ink, pale, roof, 0.68);
  for (const y of [-0.46, 0.46]) box(0, y, 0.13, 5.57, 0.055, 0.08, gold, roof);
  for (const x of [-2.17, 2.17]) box(x, -0.56, 0, 0.11, 0.52, 0.12, gold, roof);
  // Evidence radar station.
  box(29, 0.22, -2, 7, 0.44, 5, "#b2aea0");
  cyl(29, 1.8, -2, 0.45, 3.2, dark);
  const dish = new THREE.Group();
  dish.position.set(29, 3.5, -2);
  scene.add(dish);
  const bowl = mesh(
    new THREE.SphereGeometry(2.2, 36, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    mat("#dcd5be"),
    dish,
  );
  bowl.rotation.x = 0.51;
  bowl.scale.y = 0.52;
  (bowl.material as THREE.Material).side = THREE.DoubleSide;
  const receiver = mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(gold), dish);
  receiver.position.y = 2.24;
  cyl(0, 1.1, 0, 0.07, 2.5, wood, dish);
  sign("线索 · 依据 · 核验", 29, 1.7, 1, 6, 0.9, teal);
  box(29, 0.7, 1, 0.18, 1.4, 0.3, dark);
  const radarMaterial = new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xaaa195 });
  materials.push(radarMaterial);
  const radarScreen = clickable(mesh(new THREE.PlaneGeometry(6, 3.75), radarMaterial), "radar");
  radarScreen.position.set(28, 3.5, -5);
  screenArt(radarScreen, "/previews/radar.png");
  clickable(dish, "radar");
  for (let k = 0; k < 9; k++)
    box(29, 0.53 + k * 0.32, -2, 0.94, 0.068, 0.94, k % 2 ? patina : gold);
  for (const x of [26.7, 31.3]) {
    box(x, 0.85, -2, 1.1, 1.06, 3.6, patina, scene, true);
    for (let k = 0; k < 5; k++) box(x, 0.5 + k * 0.16, -0.177, 0.88, 0.055, 0.1, ink);
  }
  for (const r of [1.65, 2.185]) {
    const hoop = mesh(new THREE.TorusGeometry(r, 0.06, 8, 44), mat(gold), dish);
    hoop.rotation.x = Math.PI / 2 + 0.51;
    hoop.position.set(0, r > 2 ? 0 : -0.6, r > 2 ? 0 : -0.33);
  }
  const garden = growLandscape(scene, materials, geometries, planting);
  const dummy = new THREE.Object3D();
  // Detailed MIT-licensed vehicle, recoloured for the blue-scarf personal identity.
  const bodyVisual = gltf.scene.children.find((o) => /^chassis/i.test(o.name))!;
  const wheelTemplate = gltf.scene.children.find((o) => /^wheelContainer/i.test(o.name))!;
  bodyVisual.removeFromParent();
  bodyVisual.position.set(0, 0, 0);
  bodyVisual.rotation.y = Math.PI / 2;
  bodyVisual.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const m = (o.material as THREE.MeshStandardMaterial).clone();
      if (o.name.startsWith("bodyPainted")) {
        m.color.set("#10a1ce");
        m.emissive.set("#0c222b");
        m.emissiveIntensity = 0.1;
      }
      if (m.emissiveIntensity > 1) m.emissiveIntensity = 1.2;
      m.envMap = sky;
      m.envMapIntensity = o.name.startsWith("bodyPainted") ? 0.43 : 0.2;
      m.roughness = o.name.startsWith("bodyPainted") ? 0.225 : 0.43;
      m.metalness = o.name.startsWith("bodyPainted") ? 0.31 : Math.min(m.metalness, 0.48);
      materials.push(m);
      o.material = m;
    }
  });
  const car = new THREE.Group();
  car.add(bodyVisual);
  scene.add(car);
  const wheels = Array.from({ length: 4 }, (_, i) => {
    const pivot = new THREE.Group();
    car.add(pivot);
    const model = wheelTemplate.clone(true);
    model.position.set(0, 0, 0);
    model.rotation.y = Math.PI / 2 + (i % 2 ? Math.PI : 0);
    pivot.add(model);
    model.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.name.startsWith("wheelPainted")) {
          const m = (o.material as THREE.MeshStandardMaterial).clone();
          m.color.set("#d7bd86");
          o.material = m;
          materials.push(m);
        }
      }
    });
    const rolling = model.children.find((o) => /^wheelCylinder/i.test(o.name));
    return { pivot, rolling, model };
  });
  const plate = sign("π", 0, 0.34, -1.35, 0.48, 0.3, "#254c59", "#fff0d2", car);
  plate.rotation.x = -0.05;
  assets.forEach(configureTexture);
  const trackGeo = new THREE.PlaneGeometry(0.19, 0.5);
  geometries.push(trackGeo);
  const trackMat = new THREE.MeshBasicMaterial({
    color: "#665948",
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
  });
  materials.push(trackMat);
  const tracks = new THREE.InstancedMesh(trackGeo, trackMat, 900);
  tracks.frustumCulled = false;
  let trackIndex = 0;
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = 0; i < 900; i++) tracks.setMatrixAt(i, dummy.matrix);
  scene.add(tracks);
  let trackDistance = 0;
  const atmosphere = makeAtmosphere(scene, car, lamps, assets, materials, geometries);
  batchSet(scene, new Set([...interactives, bridge, tracks]), geometries);
  return {
    garden,
    car,
    wheels,
    groundPhysics,
    obstacles: [
      ...worldObstacles,
      ...treeObstacles,
      ...lampObstacles,
      ...career.obstacles,
      ...props,
    ],
    screenGroups,
    career,
    interactives,
    update: (
      t: number,
      position: THREE.Vector3,
      speed: number,
      night: boolean,
      brake: boolean,
      low: boolean,
    ) => {
      atmosphere(t, speed, night, brake, low);
      waterUniforms.time.value = t;
      garden.update(t, position);
      dish.rotation.y = t * 0.12;
      lamps.forEach((l) => {
        (l.material as THREE.MeshStandardMaterial).emissiveIntensity = night ? 2 : 0.6;
      });
      trackDistance += Math.abs(speed) / 60;
      if (trackDistance > 0.5 && Math.abs(speed) > 1) {
        trackDistance = 0;
        for (const wheel of wheels) {
          const p = wheel.pivot.getWorldPosition(new THREE.Vector3());
          dummy.position.set(p.x, 0.058, p.z);
          dummy.rotation.set(-Math.PI / 2, 0, car.rotation.y);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          tracks.setMatrixAt(trackIndex % 900, dummy.matrix);
          trackIndex++;
        }
        tracks.instanceMatrix.needsUpdate = true;
      }
    },
    setPreview,
    dispose: () => {
      disposed = true;
      career.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      assets.forEach((t) => t.dispose());
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    },
  };
}

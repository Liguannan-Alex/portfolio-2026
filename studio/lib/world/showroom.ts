import * as T from "three";
import { rideHeight, wheelRadius, wheelOffsets } from "./vehicles.ts";
import type { Vehicle } from "./car-model.ts";

// The showroom uses the game's renderer and a clone of the current rig.
// Only the stage owns new resources. Car geometry and finishes are shared.
export function makeShowroom(reduce: boolean) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.05, 64);
  const stand = new T.Group();
  scene.add(stand);
  const backdrop = new T.Color("#102331");
  scene.background = backdrop;
  scene.fog = new T.FogExp2(backdrop, 0.052);
  const hemi = new T.HemisphereLight("#ddf1ff", "#ffd6c4", 1.23);
  scene.add(hemi);
  for (const [x, y, z, intensity, color] of [
    [4, 5, -4, 2.19, "#fff3e4"],
    [-3, 3, 2, 2.7, "#a6dfff"],
    [0, 4, 0, 1.07, "#ffffff"],
    [-4, 1, -4, 1.19, "#ffdbb2"],
  ] as const) {
    const key = new T.DirectionalLight(color, intensity);
    key.position.set(x, y, z);
    scene.add(key);
  }
  const accent = { value: new T.Color("#efa863") };
  // A continuous cyclorama with fine turntable markings in real world units.
  const ground = new T.Mesh(
    new T.PlaneGeometry(80, 80),
    new T.ShaderMaterial({
      uniforms: { accent },
      vertexShader: `varying vec2 point;
    void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 point;
    uniform vec3 accent;
    float stroke(float v,float w){float d=max(fwidth(v),.00001);return 1.-smoothstep(w-d*.5,w+d*.5,abs(v));}
    void main(){
     float r=length(point);
     float theta=atan(point.x,point.y);
     float back=smoothstep(0.,6.,-point.y);
     float flood=exp(-.19*dot(point+vec2(0.,1.2),point+vec2(0.,1.2)));
     vec3 base=vec3(.012,.029,.041)+vec3(.058,.107,.117)*flood;
     base+=vec3(.031,.096,.096)*back*exp(-abs(point.x)*.23);
     base+=accent*.033*exp(-.14*dot(point+vec2(2.,3.),point+vec2(2.,3.)));
     base+=vec3(.021,.041,.041)*(1.-smoothstep(2.17,2.19,r));
     base*=1.-.68*stroke(r-2.179,.008);
     base+=vec3(.138,.169,.138)*stroke(r-2.12,.0035);
     base+=vec3(.01,.029,.025)*stroke(r-2.04,.006);
     float rim=smoothstep(.965,.976,cos(theta*80.));
     base+=mix(vec3(.25),accent,.6)*rim*stroke(r-2.004,.017);
     base+=accent*.57*stroke(r-2.135,.008)*step(.69,cos(4.*theta+.4));
     vec2 grid=abs(fract((point+.375)/.75)-.5)*.75;
     base+=vec3(.02)*smoothstep(2.2,2.26,r)*max(stroke(grid.x,.002),stroke(grid.y,.002))*exp(-r*.23);
     gl_FragColor=vec4(base,1.);
     #include <colorspace_fragment>
    }`,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const foot = new T.PlaneGeometry(1, 1);
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 coord;
    void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;
     void main(){float r=length(pow(abs(coord),vec2(2.4)));gl_FragColor=vec4(.005,.012,.018,.94*(1.-smoothstep(.075,.93,r)));}`,
  });
  function shadow(x: number, z: number, w: number, h: number) {
    const mesh = new T.Mesh(foot, shade);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.004, z);
    mesh.scale.set(w, h, 1);
    stand.add(mesh);
  }
  shadow(0, 0, 2.87, 5.09);
  shadow(0, 0, 2.17, 4.28);
  for (const offset of wheelOffsets) shadow(offset.x, offset.z, 0.57, 0.61);
  let exhibit: T.Group | undefined;
  let yaw = -0.96,
    age = 0,
    dragged = false;
  function display(vehicle: Vehicle) {
    if (exhibit) exhibit.removeFromParent();
    exhibit = vehicle.root.clone(true);
    exhibit.position.set(0, rideHeight, 0);
    exhibit.quaternion.identity();
    for (let i = 0; i < wheelOffsets.length; i++) {
      const wheel = exhibit.getObjectByName("suspension " + i)!;
      wheel.position.y = wheelRadius - rideHeight;
      wheel.rotation.y = 0;
    }
    stand.add(exhibit);
    accent.value.set(vehicle.spec.accent);
    if (!dragged) age = 0;
  }
  function turn(delta: number) {
    if (!dragged) yaw = stand.rotation.y;
    dragged = true;
    yaw += delta;
    stand.rotation.y = yaw;
  }
  function render(renderer: T.WebGLRenderer, aspect: number) {
    const width = 4.64,
      distance = Math.max(6.45, width / (2 * aspect * Math.tan((camera.fov * Math.PI) / 360)));
    const angle = aspect < 0.9 ? 0.41 : 0.35;
    const y = 0.48;
    camera.position.set(0, y + distance * Math.sin(angle), -distance * Math.cos(angle));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.lookAt(0, y, 0);
    stand.rotation.y = yaw + (dragged || reduce ? 0 : 0.21 * Math.sin(age * 0.42));
    renderer.toneMappingExposure = 1;
    renderer.render(scene, camera);
  }
  return {
    display,
    turn,
    render,
    advance(dt: number) {
      age += dt;
    },
    angle: () => stand.rotation.y,
    reset() {
      yaw = -0.96;
      age = 0;
      dragged = false;
      stand.rotation.y = yaw;
    },
    clear() {
      exhibit?.removeFromParent();
      exhibit = undefined;
    },
    dispose() {
      foot.dispose();
      shade.dispose();
      ground.material.dispose();
      ground.geometry.dispose();
      scene.clear();
    },
  };
}

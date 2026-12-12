import { bodywork, tau, type XYZ, type Trim } from "./motor-kit.ts";
import { wheelRadius as radius, type VehicleId } from "./vehicles.ts";

// Right-hand wheel, axle through X. The tyre, tread and hub rotate together,
// while the caliper remains attached to the steering knuckle.
export function buildWheel(id: VehicleId, m: Trim) {
  const kit = bodywork();
  const { surface, cylinder, ring, panel, block } = kit;
  const polar = (x: number, r: number, t: number): XYZ => [x, r * Math.cos(t), r * Math.sin(t)];
  const tyre = [
    [-0.113, 0.205],
    [-0.112, 0.245],
    [-0.108, 0.266],
    [-0.093, 0.285],
    [-0.078, radius],
    [-0.034, radius],
    [-0.031, radius - 0.004],
    [-0.026, radius],
    [0.026, radius],
    [0.031, radius - 0.004],
    [0.034, radius],
    [0.075, radius],
    [0.094, 0.286],
    [0.108, 0.269],
    [0.113, 0.24],
    [0.113, 0.205],
  ];
  surface(
    m.rubber,
    Array.from({ length: 57 }, (_, i) => tyre.map(([x, r]) => polar(x, r, (i * tau) / 56))),
  );
  ring(m.rubber, [0.111, 0, 0], 0.253, 0.0028);
  ring(m.black, [0.11, 0, 0], 0.217, 0.012);
  cylinder(m.dark, [0, 0, 0], 0.221, 0.143);
  cylinder(m.trim, [0.071, 0, 0], 0.183, 0.018);
  ring(m.chrome, [0.111, 0, 0], 0.211, 0.008);
  const lambo = id === "huracan",
    future = id === "pi01";
  if (future) {
    cylinder(m.black, [0.095, 0, 0], 0.211, 0.047);
    cylinder(m.trim, [0.12, 0, 0], 0.165, 0.01);
    ring(m.accent, [0.122, 0, 0], 0.192, 0.006);
    ring(m.accent, [0.127, 0, 0], 0.055, 0.0045);
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      panel(m.paint, [
        polar(0.13, 0.074, a - 0.1),
        polar(0.13, 0.163, a + 0.06),
        polar(0.13, 0.165, a + 0.36),
        polar(0.13, 0.12, a + 0.21),
      ]);
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      const wedge = (coords: number[][], x: number) =>
        coords.map(([r, angle]) => polar(x, r, a + angle));
      if (lambo) {
        for (const side of [-1, 1]) {
          const outline = [
            [0.028, -0.07 * side],
            [0.139, 0.094 * side],
            [0.211, 0.272 * side],
            [0.211, 0.37 * side],
            [0.118, 0.251 * side],
            [0.035, 0.34 * side],
          ];
          panel(m.trim, wedge(outline, 0.115));
          kit.pipe(m.chrome, wedge(outline.slice(0, 3), 0.12), 0.006);
          kit.pipe(m.black, wedge(outline.slice(3), 0.113), 0.008);
        }
      } else {
        const blade = [
          [0.026, -0.04],
          [0.2, -0.43],
          [0.211, 0.34],
          [0.175, 0.53],
          [0.055, 0.36],
        ];
        panel(m.black, wedge(blade, 0.112));
        panel(
          m.chrome,
          wedge(
            [
              [0.04, 0.02],
              [0.211, -0.43],
              [0.211, -0.19],
              [0.055, 0.36],
            ],
            0.118,
          ),
        );
        panel(
          m.paint,
          wedge(
            [
              [0.147, -0.075],
              [0.21, -0.14],
              [0.21, 0.32],
              [0.178, 0.42],
            ],
            0.119,
          ),
        );
      }
      for (let k = 0; k < 3; k++) cylinder(m.dark, polar(0.081, 0.16, a + k * 0.415), 0.006, 0.004);
    }
    if (!lambo) ring(m.paint, [0.119, 0, 0], 0.204, 0.007);
  }
  cylinder(m.black, [0.11, 0, 0], 0.049, 0.044);
  cylinder(lambo ? m.gold : future ? m.accent : m.chrome, [0.133, 0, 0], 0.022, 0.004);
  for (let i = 0; i < 5; i++) cylinder(m.chrome, polar(0.134, 0.036, (i * tau) / 5), 0.004, 0.004);
  const rolling = kit.bake("wheel");
  if (!future) block(m.caliper, [0.09, 0.005, -0.141], [0.034, 0.132, 0.056], 0.017);
  return { rolling, upright: kit.bake("caliper") };
}

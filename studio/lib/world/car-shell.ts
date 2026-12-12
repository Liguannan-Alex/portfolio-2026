import { section, sides, type Coachwork, type Trim, type XYZ } from "./motor-kit.ts";
import { axle, wheelRadius, type VehicleId } from "./vehicles.ts";

// z, half beam, deck height, raised wing, shoulder crease.
// Separate shoulder lines and silhouettes keep each car readable from overhead.
const contours = {
  huracan: [
    [-1.635, 0.63, 0.405, 0.408, 0.36],
    [-1.54, 0.72, 0.442, 0.474, 0.4],
    [-1.28, 0.805, 0.523, 0.603, 0.521],
    [-0.945, 0.821, 0.591, 0.677, 0.594],
    [-0.565, 0.783, 0.645, 0.648, 0.566],
    [-0.1, 0.758, 0.626, 0.608, 0.569],
    [0.38, 0.767, 0.642, 0.656, 0.587],
    [0.72, 0.839, 0.68, 0.711, 0.621],
    [0.945, 0.851, 0.685, 0.738, 0.643],
    [1.275, 0.82, 0.678, 0.706, 0.612],
    [1.54, 0.754, 0.643, 0.626, 0.551],
  ],
  taycan: [
    [-1.586, 0.563, 0.446, 0.465, 0.385],
    [-1.5, 0.704, 0.503, 0.558, 0.48],
    [-1.305, 0.793, 0.546, 0.651, 0.55],
    [-0.945, 0.81, 0.608, 0.73, 0.606],
    [-0.53, 0.787, 0.674, 0.69, 0.598],
    [-0.08, 0.763, 0.654, 0.643, 0.577],
    [0.347, 0.765, 0.65, 0.672, 0.591],
    [0.945, 0.823, 0.684, 0.748, 0.647],
    [1.325, 0.79, 0.658, 0.698, 0.589],
    [1.54, 0.694, 0.6, 0.617, 0.501],
    [1.62, 0.58, 0.572, 0.55, 0.45],
  ],
  pi01: [
    [-1.695, 0.463, 0.377, 0.373, 0.312],
    [-1.578, 0.69, 0.472, 0.459, 0.372],
    [-1.318, 0.81, 0.552, 0.598, 0.457],
    [-0.945, 0.834, 0.602, 0.699, 0.527],
    [-0.565, 0.782, 0.642, 0.668, 0.56],
    [0, 0.716, 0.626, 0.597, 0.491],
    [0.494, 0.768, 0.617, 0.646, 0.522],
    [0.945, 0.858, 0.699, 0.732, 0.576],
    [1.32, 0.824, 0.707, 0.665, 0.534],
    [1.58, 0.72, 0.662, 0.609, 0.491],
    [1.683, 0.473, 0.623, 0.533, 0.431],
  ],
};
export function shell(id: VehicleId, kit: Coachwork, m: Trim) {
  const rows = contours[id],
    front = rows[0][0],
    rear = rows.at(-1)![0];
  const sharp = id === "huracan",
    future = id === "pi01";
  const { surface, panel, pipe } = kit;
  const width = (z: number) => section(rows, z)[0];
  const radius = wheelRadius + 0.038;
  function arch(z: number) {
    const d = Math.abs(Math.abs(z) - axle);
    return d <= radius
      ? wheelRadius + Math.sqrt(Math.max(0, radius ** 2 - d ** 2))
      : Math.max(0.115, 0.293 - 5.8 * (d - radius));
  }
  const sectionAt = (z: number) => {
    const [w, h, f, crease] = section(rows, z);
    const r = arch(z),
      side = Math.max(crease, r + 0.025);
    const wing = Math.max(f, r + 0.045);
    const profile: [number, number][] = [
      [0, h],
      [0.2, h - 0.004],
      [0.44, h - 0.012],
      [0.57, h + 0.06 * (wing - h) - 0.012],
      [0.71, h + (wing - h) * 0.59],
      [0.789, wing - 0.007],
      [0.853, wing],
      [0.93, wing - (wing - side) * 0.28],
      [0.983, wing - (wing - side) * 0.75],
      [1, side],
    ];
    const surfacePoint = (u: number): XYZ => {
      const x = Math.min(1, Math.abs(u)),
        k = Math.min(
          profile.length - 2,
          profile.findLastIndex(([a]) => a <= x),
        );
      const [a, lo] = profile[k],
        [b, hi] = profile[k + 1];
      return [w * u, lo + ((hi - lo) * (x - a)) / (b - a), z];
    };
    const sideProfile: XYZ[] = [
      [w, side, z],
      [w - 0.004, side - (side - r) * 0.21, z],
      [w - 0.021, side - (side - r) * 0.58, z],
      [w - 0.035, side - (side - r) * 0.81, z],
      [w - 0.022, r, z],
    ];
    return { deck: profile.map(([u]) => surfacePoint(u)), sideProfile, surfacePoint };
  };
  function onHood(z: number, u: number, lift = 0.008): XYZ {
    const [x, y] = sectionAt(z).surfacePoint(u);
    return [x, y + lift, z];
  }
  const stations = Array.from({ length: 96 }, (_, i) => front + ((rear - front) * i) / 95);
  for (const s of sides) {
    for (let i = -18; i <= 18; i++) stations.push(s * axle + radius * Math.sin((i * Math.PI) / 36));
    for (const edge of sides) stations.push(s * axle + edge * (radius + 0.031));
  }
  stations.sort((a, b) => a - b);
  const slices = stations.map(sectionAt);
  for (const s of sides) {
    const reflect = ([x, y, z]: XYZ): XYZ => [x * s, y, z];
    const deck = slices.map((v) => v.deck.map(reflect));
    const body = slices.map((v) => v.sideProfile.map(reflect));
    if (sharp || future) {
      for (const [a, b] of [
        [0, 4],
        [3, 7],
        [6, 9],
        [8, 10],
      ])
        surface(
          m.paint,
          deck.map((line) => line.slice(a, b)),
        );
    } else surface(m.paint, deck);
    surface(m.paint, body);
    surface(
      m.black,
      body.map((line) => {
        const [x, y, z] = line.at(-1)!;
        return [
          [x, y, z],
          [x - s * 0.238, y - 0.088, z],
        ];
      }),
    );
    for (const z of [-axle, axle]) {
      const edge: XYZ[] = [];
      for (let i = 0; i <= 32; i++) {
        const a = (Math.PI * i) / 32,
          p = z + radius * Math.cos(a);
        edge.push([s * (width(p) - 0.016), wheelRadius + radius * Math.sin(a), p]);
      }
      pipe(future ? m.accent : sharp ? m.trim : m.paint, edge, future ? 0.009 : 0.011, true);
      surface(
        m.dark,
        edge.map(([x, y, p]) => [
          [x - s * 0.303, y - 0.128, p],
          [x - s * 0.303, 0.095, p],
        ]),
      );
      surface(
        m.rubber,
        edge.map(([x, y, p]) => [
          [x + s * 0.002, y + 0.005, p],
          [x - s * 0.16, y - 0.049, p],
        ]),
      );
    }
    const skirt: XYZ[] = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29,
        z = -0.604 + 1.208 * t;
      return [s * width(z), 0.141 + 0.052 * t ** 4, z];
    });
    surface(
      m.black,
      skirt.map(([x, y, z]) => [
        [x, y, z],
        [x - s * 0.102, y, z],
      ]),
    );
    panel(m.black, skirt);
    pipe(future ? m.accent : m.paint, skirt.slice(0, 4), future ? 0.011 : 0.009);
    // Door shut lines and recessed handles.
    const trace = (points: number[][], material = m.trim, r = 0.004) =>
      pipe(
        material,
        points.map(([z, y]) => [s * (width(z) - Math.max(0, 0.53 - y) * 0.066), y, z]),
        r,
        true,
      );
    if (!future) {
      trace([
        [-0.46, 0.594],
        [-0.487, 0.466],
        [-0.46, 0.226],
        [-0.377, 0.18],
        [0.331, 0.18],
        [0.458, 0.427],
        [0.48, 0.618],
      ]);
      if (!sharp)
        trace([
          [0.037, 0.647],
          [0.055, 0.483],
          [0.07, 0.176],
        ]);
      for (const z of sharp ? [0.299] : [-0.082, 0.416])
        trace(
          [
            [z - 0.051, 0.548],
            [z + 0.046, 0.553],
          ],
          m.black,
          0.012,
        );
    }
  }
  for (const z of [front, rear]) {
    const rim = sectionAt(z).deck;
    const line = [
      ...rim
        .slice(1)
        .reverse()
        .map(([x, y, z]): XYZ => [-x, y, z]),
      ...rim,
    ];
    surface(
      m.paint,
      line.map(([x, y, z]) => [
        [x, y, z],
        [x, 0.13, z],
      ]),
    );
  }
  kit.block(m.dark, [0, 0.159, 0], [1.32, 0.094, 2.83], 0.04);
  return { front, rear, width, onHood };
}
export type Hull = ReturnType<typeof shell>;

// z, height to roof spine, roof half-width, belt half-width, belt height.
const roof = {
  huracan: [
    [-0.829, 0.595, 0.531, 0.59, 0.568],
    [-0.705, 0.676, 0.526, 0.677, 0.556],
    [-0.38, 0.833, 0.5, 0.678, 0.576],
    [0.013, 0.977, 0.46, 0.67, 0.614],
    [0.285, 1.001, 0.446, 0.679, 0.63],
    [0.486, 0.988, 0.45, 0.683, 0.643],
    [0.825, 0.841, 0.493, 0.667, 0.645],
    [1.15, 0.699, 0.523, 0.603, 0.631],
  ],
  taycan: [
    [-0.814, 0.611, 0.509, 0.62, 0.572],
    [-0.691, 0.709, 0.533, 0.709, 0.602],
    [-0.459, 0.886, 0.506, 0.708, 0.621],
    [-0.149, 1.041, 0.463, 0.695, 0.633],
    [0.18, 1.079, 0.448, 0.685, 0.639],
    [0.452, 1.052, 0.448, 0.668, 0.646],
    [0.769, 0.955, 0.465, 0.668, 0.658],
    [1.072, 0.821, 0.499, 0.635, 0.66],
    [1.359, 0.655, 0.529, 0.608, 0.619],
  ],
  pi01: [
    [-1.19, 0.575, 0.396, 0.495, 0.514],
    [-0.88, 0.719, 0.483, 0.613, 0.529],
    [-0.528, 0.9, 0.514, 0.647, 0.537],
    [-0.18, 1.003, 0.487, 0.66, 0.56],
    [0.159, 1.038, 0.465, 0.648, 0.58],
    [0.415, 1.014, 0.447, 0.641, 0.598],
    [0.804, 0.887, 0.394, 0.563, 0.616],
    [1.373, 0.686, 0.283, 0.427, 0.626],
  ],
};
export function cabin(id: VehicleId, kit: Coachwork, m: Trim, hull: Hull) {
  const rows = roof[id],
    front = rows[0][0],
    back = rows.at(-1)![0],
    l = id === "huracan",
    p = id === "taycan";
  const { surface, pipe, oval } = kit;
  const roofStart = l ? 0.012 : p ? -0.178 : -0.7,
    roofEnd = l ? 0.47 : p ? 0.626 : 0.78;
  const arc = (s: number, z: number, u: number): XYZ => {
    const [h, b] = section(rows, z);
    return [s * b * u, h - 0.036 * u * u, z];
  };
  const edge = (s: number, z: number): XYZ => {
    const [, , , y] = section(rows, z);
    const x = section(rows, z)[2];
    return [x * s, y, z];
  };
  const sample = (a: number, b: number, n = 22) =>
    Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const all = sample(front, back, 65);
  for (const s of sides) {
    const top = (z: number) => arc(s, z, 1);
    const foot = (z: number) => edge(s, z);
    for (const [a, b, mat] of [
      [front, roofStart, m.glass],
      [roofStart, roofEnd, l ? m.paint : m.glass],
      [roofEnd, back, m.glass],
    ] as const) {
      surface(
        mat,
        sample(a, b).map((z) => sample(0, 1, 9).map((u) => arc(s, z, u))),
      );
    }
    surface(
      m.glass,
      all.map((z) => {
        const a = top(z),
          b = foot(z);
        return [a, [(a[0] + b[0]) * 0.5 + s * 0.03, (a[1] + b[1]) * 0.5 + 0.014, z], b];
      }),
    );
    surface(
      m.paint,
      all.map((z) => {
        const [x, y] = foot(z);
        return [
          [x, y, z],
          [x * 0.75, y - 0.079, z],
          [s * 0.45, y - 0.136, z],
        ];
      }),
    );
    pipe(m.black, all.map(foot), 0.014, true);
    if (l || p) {
      // Body-colour pillars taper into the side windows.
      const frontPost = sample(front + 0.046, roofStart);
      surface(
        m.paint,
        frontPost.map((z, i) => {
          const [x, y] = top(z),
            t = i / (frontPost.length - 1);
          return [
            [x - s * 0.037, y + 0.01, z],
            [x + s * 0.013, y + 0.012, z],
            [x + s * 0.061 * (1 - t) + s * 0.025, y - 0.028, z],
          ];
        }),
      );
      pipe(m.paint, sample(front, back).map(top), l ? 0.025 : 0.019, true);
      const cZ = l ? 0.402 : 0.689;
      surface(
        m.paint,
        sample(cZ, back).map((z, i) => {
          const [x, y] = top(z),
            [bx, by] = foot(cZ + ((back - cZ) * i) / 22);
          return [
            [x, y + 0.012, z],
            [x + s * 0.05, y + 0.006, z],
            [bx + s * 0.019, by + 0.027, Math.min(back, z + 0.321 * (1 - i / 22))],
          ];
        }),
      );
      const b = p ? 0.09 : 0.34;
      pipe(
        m.black,
        [top(b), [s * 0.61, p ? 0.863 : 0.837, b + 0.04], foot(b + 0.08)],
        p ? 0.027 : 0.019,
      );
      pipe(p ? m.chrome : m.paint, all.map(foot), 0.009, true);
      if (p)
        surface(
          m.paint,
          sample(roofStart, roofEnd).map((z) =>
            [arc(s, z, 0.91), arc(s, z, 1)].map(([x, y, z]): XYZ => [x, y + 0.006, z]),
          ),
        );
      pipe(m.trim, [foot(-0.48), [s * 0.851, 0.692, -0.495]], 0.021);
      oval(m.black, [s * 0.863, 0.718, -0.473], [0.102, 0.042, 0.061], s * 0.21);
      oval(m.paint, [s * 0.868, 0.735, -0.482], [0.105, 0.037, 0.067], s * 0.21);
      oval(m.chrome, [s * 0.865, 0.721, -0.422], [0.073, 0.026, 0.01], s * 0.22);
    } else {
      pipe(
        m.accent,
        all.map((z) => [s * (hull.width(z) * 0.94), hull.onHood(z, 0.94)[1] + 0.004, z]),
        0.008,
        true,
      );
      pipe(m.trim, all.map(top), 0.012, true);
      for (const z of [0.46, 0.534]) {
        const a = top(z),
          b = foot(z + 0.18);
        pipe(
          m.black,
          [
            arc(s, z, 0),
            arc(s, z, 0.66),
            a,
            [(a[0] + b[0]) * 0.5 + s * 0.061, (a[1] + b[1]) * 0.5 + 0.01, z + 0.09],
            b,
          ],
          0.019,
          true,
        );
      }
    }
  }
}

import * as T from "three";
import { shell, cabin, type Hull } from "./car-shell.ts";
import { buildWheel } from "./rims.ts";
import {
  bodywork,
  finishes,
  section,
  sides,
  type XYZ,
  type Trim,
  type Coachwork,
} from "./motor-kit.ts";
import { carSpec, rideHeight, wheelRadius, wheelOffsets, type VehicleId } from "./vehicles.ts";

function details(id: VehicleId, kit: Coachwork, m: Trim, { front, rear, width, onHood }: Hull) {
  const { block, ring, panel, pipe, cylinder, surface } = kit;
  const l = id === "huracan",
    p = id === "taycan",
    f = id === "pi01";
  // Project the headlight buckets onto the fenders, following their camber.
  for (const s of sides) {
    const curve = (xy: number[][], offset = 0.015) => xy.map(([z, u]) => onHood(z, u * s, offset));
    function lensShell(rows: number[][]) {
      surface(
        m.dark,
        Array.from({ length: 19 }, (_, i) => {
          const z = rows[0][0] + ((rows.at(-1)![0] - rows[0][0]) * i) / 18;
          const [a, b] = section(rows, z);
          return Array.from({ length: 12 }, (_, j) =>
            onHood(z, (a + ((b - a) * j) / 11) * s, 0.008),
          );
        }),
      );
    }
    const at = (xy: number[][], z: number): XYZ[] => xy.map(([x, y]) => [s * x, y, z]);
    const side = (xy: number[][], off = 0.002): XYZ[] =>
      xy.map(([z, y]) => [s * (width(z) + off), y, z]);
    // The spoiler lip follows the rounded bumper all the way to each wheel.
    for (const end of [front, rear]) {
      const direction = Math.sign(end);
      const rim = Array.from(
        { length: 19 },
        (_, i) => end - (direction * (Math.abs(end) - 1.32) * i) / 18,
      );
      surface(
        m.black,
        rim.map((z) => {
          const w = width(z);
          return [
            [s * (w - 0.127), 0.103, z],
            [s * (w + 0.005), 0.088, z],
            [s * (w + 0.009), 0.124, z],
            [s * (w - 0.019), 0.156, z],
          ];
        }),
      );
      const inlet = Array.from(
        { length: 15 },
        (_, i) => end - (direction * (Math.abs(end) - 1.347) * i) / 14,
      );
      const vent = inlet.map((z, i): XYZ[] => {
        const t = i / 14,
          w = width(z);
        return [
          [s * (w - 0.006), 0.125, z],
          [s * (w - 0.007), 0.148 + (0.179 - 0.098 * t) * (1 - t ** 3), z],
        ];
      });
      surface(m.black, vent);
      pipe(
        f ? m.accent : m.trim,
        vent.map((line) => line[1]),
        f ? 0.006 : 0.009,
        true,
      );
    }
    if (l) {
      lensShell([
        [-1.577, 0.49, 0.84],
        [-1.504, 0.52, 0.919],
        [-1.42, 0.586, 0.93],
        [-1.302, 0.823, 0.918],
      ]);
      for (const step of [0, 0.089]) {
        const hub = [-1.481, 0.676 + step];
        pipe(m.white, curve([[-1.56, 0.559 + step], hub, [-1.38, 0.806 + step]], 0.017), 0.0072);
        pipe(m.white, curve([hub, [-1.428, 0.622 + step]], 0.018), 0.0065);
      }
      pipe(
        m.black,
        curve(
          [
            [-1.574, 0.387],
            [-1.34, 0.424],
            [-0.882, 0.613],
          ],
          0.008,
        ),
        0.005,
      );
      panel(
        m.black,
        curve(
          [
            [-1.281, 0.26],
            [-1.17, 0.397],
            [-0.89, 0.469],
            [-0.952, 0.369],
          ],
          0.012,
        ),
      );
      for (let i = 0; i < 3; i++)
        pipe(
          m.trim,
          curve(
            [
              [-1.082 + i * 0.059, 0.764],
              [-1.066 + i * 0.059, 0.939],
            ],
            0.013,
          ),
          0.011,
        );
      const intake = [
        [0.19, 0.136],
        [0.314, 0.34],
        [0.587, 0.365],
        [0.617, 0.166],
      ];
      panel(m.dark, at(intake, front - 0.009));
      pipe(m.trim, at(intake, front - 0.015), 0.012);
      for (let j = 0; j < 4; j++)
        pipe(
          m.trim,
          at(
            [
              [0.362 + 0.053 * j, 0.163],
              [0.429 + 0.053 * j, 0.319],
            ],
            front - 0.017,
          ),
          0.006,
        );
      pipe(
        m.paint,
        at(
          [
            [0.613, 0.364],
            [0.46, 0.255],
            [0.383, 0.146],
          ],
          front - 0.024,
        ),
        0.015,
      );
      pipe(
        m.white,
        at(
          [
            [0.329, 0.357],
            [0.587, 0.389],
          ],
          front - 0.024,
        ),
        0.008,
      );
      panel(
        m.dark,
        side([
          [0.163, 0.225],
          [0.562, 0.474],
          [0.529, 0.247],
          [0.412, 0.172],
        ]),
      );
      panel(
        m.trim,
        side(
          [
            [0.24, 0.243],
            [0.561, 0.413],
            [0.525, 0.298],
          ],
          0.012,
        ),
      );
      pipe(
        m.paint,
        side(
          [
            [0.148, 0.217],
            [0.329, 0.345],
            [0.407, 0.402],
            [0.532, 0.472],
          ],
          0.017,
        ),
        0.012,
        true,
      );
      panel(
        m.glass,
        side([
          [0.538, 0.565],
          [0.602, 0.582],
          [0.567, 0.515],
        ]),
      );
      // Louvered engine deck, carbon wing, struts and endplates.
      for (let i = 0; i < 6; i++) {
        const z = 0.624 + i * 0.118,
          h = 0.936 - i * 0.05;
        block(m.black, [s * 0.208, h, z], [0.406, 0.024, 0.075], 0.01, [0.35, 0, 0]);
      }
      block(m.trim, [s * 0.441, 0.795, 1.315], [0.035, 0.325, 0.102], 0.012, [0.32, 0, 0]);
      block(m.black, [s * 0.776, 0.956, 1.378], [0.028, 0.122, 0.255], 0.012, [-0.13, 0, 0]);
      block(m.dark, [s * 0.52, 0.473, rear + 0.009], [0.44, 0.211, 0.026], 0.024);
      for (let i = 0; i < 3; i++)
        pipe(
          m.stop,
          at(
            [
              [0.337 + i * 0.127, 0.562],
              [0.391 + i * 0.127, 0.513],
              [0.448 + i * 0.127, 0.562],
            ],
            rear + 0.032,
          ),
          0.011,
        );
      for (const x of [0.232, 0.393]) {
        cylinder(m.dark, [s * x, 0.303, rear + 0.046], 0.074, 0.11, "z");
        ring(m.chrome, [s * x, 0.303, rear + 0.103], 0.064, 0.01, "z");
      }
    } else if (p) {
      const lens = [
        [-1.507, 0.482, 0.789],
        [-1.466, 0.455, 0.87],
        [-1.396, 0.49, 0.91],
        [-1.318, 0.621, 0.891],
        [-1.299, 0.71, 0.823],
      ];
      lensShell(lens);
      for (const z of [-1.46, -1.378])
        for (const u of [0.541, 0.724]) {
          const k = z > -1.4 ? 0.053 : 0;
          pipe(
            m.white,
            curve(
              [
                [z, u + k],
                [z + 0.007, u + 0.074 + k],
              ],
              0.015,
            ),
            0.0081,
          );
        }
      pipe(
        m.black,
        curve(
          [
            [-1.485, 0.349],
            [-1.333, 0.432],
            [-1.112, 0.491],
            [-0.812, 0.557],
          ],
          0.005,
        ),
        0.0045,
      );
      pipe(
        m.dark,
        at(
          [
            [0.542, 0.41],
            [0.541, 0.259],
            [0.476, 0.148],
          ],
          front - 0.007,
        ),
        0.017,
        true,
      );
      pipe(
        m.white,
        at(
          [
            [0.416, 0.415],
            [0.533, 0.422],
          ],
          front - 0.011,
        ),
        0.009,
      );
      pipe(
        m.trim,
        side([
          [-0.568, 0.454],
          [-0.509, 0.369],
          [-0.497, 0.268],
        ]),
        0.014,
      );
      pipe(
        m.black,
        side([
          [-0.515, 0.152],
          [-0.14, 0.167],
          [0.374, 0.19],
          [0.566, 0.228],
        ]),
        0.015,
      );
      pipe(
        m.black,
        side([
          [1.427, 0.545],
          [1.286, 0.575],
          [1.135, 0.601],
        ]),
        0.017,
        true,
      );
      pipe(
        m.stop,
        side(
          [
            [1.427, 0.545],
            [1.286, 0.575],
            [1.135, 0.601],
          ],
          0.02,
        ),
        0.008,
        true,
      );
      pipe(
        m.black,
        [
          [0, 0.518, rear + 0.009],
          [s * 0.35, 0.518, rear + 0.01],
          [s * 0.584, 0.518, rear + 0.01],
          [s * 0.699, 0.523, 1.539],
          [s * 0.767, 0.546, 1.407],
        ],
        0.032,
        true,
      );
      pipe(
        m.stop,
        [
          [0, 0.519, rear + 0.04],
          [s * 0.35, 0.519, rear + 0.04],
          [s * 0.59, 0.519, rear + 0.042],
          [s * 0.724, 0.537, 1.556],
          [s * 0.78, 0.547, 1.406],
        ],
        0.012,
        true,
      );
      panel(
        m.dark,
        at(
          [
            [0.319, 0.142],
            [0.484, 0.25],
            [0.562, 0.264],
            [0.553, 0.143],
          ],
          rear + 0.012,
        ),
      );
      pipe(
        m.stop,
        at(
          [
            [0.4, 0.29],
            [0.54, 0.299],
          ],
          rear + 0.012,
        ),
        0.008,
      );
    } else {
      // The continuous light line wraps over the front wheel pods and the diffuser.
      const path: XYZ[] = [
        [0, 0.291, front - 0.017],
        [s * 0.46, 0.301, front - 0.017],
        [s * 0.671, 0.37, -1.581],
        [s * 0.775, 0.442, -1.357],
      ];
      pipe(m.black, path, 0.049);
      pipe(
        m.accent,
        path.map(([x, y, z]): XYZ => [x * 1.047, y + 0.019, z - 0.039]),
        0.013,
      );
      for (let i = 0; i < 6; i++)
        pipe(
          m.white,
          curve(
            [
              [-1.48 + i * 0.031, 0.645 + i * 0.022],
              [-1.458 + i * 0.031, 0.776 + i * 0.018],
            ],
            0.013,
          ),
          0.009,
        );
      const channel = Array.from({ length: 32 }, (_, i): XYZ[] => {
        const t = i / 31,
          z = -0.566 + 1.132 * t,
          x = width(z);
        return [
          [s * (x + 0.016), 0.164 + 0.042 * t ** 5, z],
          [s * (x + 0.022), 0.336 - 0.098 * t, z],
          [s * (x + 0.01), 0.343 + 0.098 * Math.sin(Math.PI * t) - 0.036 * t, z],
        ];
      });
      surface(m.black, channel);
      pipe(
        m.accent,
        channel.map((row) => row[1]),
        0.008,
        true,
      );
      pipe(
        m.trim,
        channel.map((row) => row[2]),
        0.014,
        true,
      );
      for (let i = 0; i < 4; i++)
        pipe(
          m.accent,
          curve(
            [
              [0.897 + i * 0.127, 0.648 - i * 0.057],
              [0.951 + i * 0.127, 0.873],
            ],
            0.01,
          ),
          0.008,
        );
      const rearLine: XYZ[] = [
        [0, 0.479, rear + 0.02],
        [s * 0.456, 0.479, rear + 0.02],
        [s * 0.722, 0.528, 1.595],
        [s * 0.835, 0.55, 1.299],
      ];
      pipe(m.black, rearLine, 0.068);
      pipe(
        m.stop,
        rearLine.map(([x, y, z]): XYZ => [x * 1.055, y + 0.011, z + 0.064]),
        0.017,
      );
      pipe(
        m.accent,
        at(
          [
            [0, 0.179],
            [0.457, 0.2],
          ],
          rear + 0.055,
        ),
        0.011,
      );
      block(m.black, [s * 0.637, 0.649, 1.389], [0.187, 0.088, 0.471], 0.038, [
        0.195,
        -s * 0.237,
        0,
      ]);
      pipe(
        m.accent,
        [
          [s * 0.577, 0.657, 1.616],
          [s * 0.693, 0.741, 1.174],
        ],
        0.011,
      );
    }
  }
  // Splitter, grille and rear diffuser follow the width of each nose.
  const fWidth = width(front),
    rWidth = width(rear);
  block(m.black, [0, 0.119, front + 0.044], [2 * fWidth + 0.07, 0.068, 0.188], 0.026);
  block(m.dark, [0, 0.203, front - 0.007], [f ? 0.771 : p ? 0.865 : 0.417, 0.139, 0.037], 0.032);
  for (let i = 0; i < 3; i++)
    block(
      m.trim,
      [0, 0.17 + i * 0.035, front - 0.026],
      [p ? 0.809 : f ? 0.647 : 0.38, 0.008, 0.01],
    );
  block(m.black, [0, 0.149, rear - 0.037], [rWidth * 2, 0.1, 0.188], 0.039);
  for (let i = -3; i <= 3; i++)
    block(m.trim, [i * 0.139, 0.137, rear - 0.061], [0.025, 0.122, 0.31], 0.007, [-0.26, 0, 0]);
  // A small custom plate reads π at the back of each car.
  const plateZ = rear + 0.037;
  if (l) block(m.dark, [0, 0.492, rear + 0.005], [0.624, 0.176, 0.018], 0.018);
  block(m.black, [0, l ? 0.478 : 0.335, plateZ], [0.342, 0.126, 0.021], 0.01);
  const plateY = l ? 0.482 : 0.335;
  pipe(
    m.white,
    [
      [-0.056, plateY + 0.022, plateZ + 0.014],
      [0.056, plateY + 0.022, plateZ + 0.014],
    ],
    0.007,
  );
  for (const s of sides) {
    pipe(
      m.white,
      [
        [s * 0.026, plateY + 0.022, plateZ + 0.014],
        [s * 0.036, plateY - 0.031, plateZ + 0.014],
      ],
      0.008,
    );
    for (const x of [0.112, 0.137])
      block(m.gold, [s * x, plateY, plateZ + 0.016], [0.007, 0.056, 0.009]);
  }
  if (l) block(m.black, [0, 0.952, 1.373], [1.555, 0.048, 0.206], 0.02, [-0.103, 0, 0]);
  if (!f) {
    const z = front + 0.113;
    panel(m.gold, [onHood(z, -0.045, 0.01), onHood(z, 0.045, 0.01), onHood(z - 0.067, 0, 0.012)]);
  } else {
    pipe(
      m.accent,
      [
        [-0.076, 0.439, -1.612],
        [0.076, 0.439, -1.612],
      ],
      0.009,
    );
    for (const s of sides)
      pipe(
        m.accent,
        [
          [s * 0.032, 0.439, -1.612],
          [s * 0.043, 0.389, -1.673],
        ],
        0.009,
      );
  }
}

export function makeVehicle(id: VehicleId, sky: T.Texture) {
  const root = new T.Group();
  root.name = "vehicle / " + id;
  const kit = bodywork(),
    spec = carSpec(id),
    m = finishes(sky, spec.paint, id === "pi01");
  const hull = shell(id, kit, m);
  cabin(id, kit, m, hull);
  details(id, kit, m, hull);
  const shellMesh = kit.bake("body");
  shellMesh.position.y = -rideHeight;
  root.add(shellMesh);
  const template = buildWheel(id, m);
  const wheels = wheelOffsets.map(({ x, z }, i) => {
    const pivot = new T.Group(),
      rolling = template.rolling.clone(),
      upright = template.upright.clone();
    pivot.name = "suspension " + i;
    pivot.position.set(x, wheelRadius - rideHeight, z);
    if (x < 0) {
      rolling.scale.x = -1;
      upright.scale.x = -1;
    }
    pivot.add(rolling, upright);
    root.add(pivot);
    return { pivot, rolling };
  });
  const geos = new Set<T.BufferGeometry>();
  root.traverse((node) => {
    if (node instanceof T.Mesh) geos.add(node.geometry);
  });
  function lights(brake: boolean, night: boolean) {
    const k = brake ? 3 : night ? 1.25 : 0.86;
    m.stop.color.set("#ff1932").multiplyScalar(k);
    m.white.color.set(id === "pi01" ? "#beffff" : "#f4ffff").multiplyScalar(night ? 2.1 : 1);
    m.paint.envMapIntensity = night ? 0.32 : 0.69;
  }
  return {
    root,
    wheels,
    spec,
    lights,
    dispose() {
      root.removeFromParent();
      geos.forEach((g) => g.dispose());
      Object.values(m).forEach((mat) => mat.dispose());
    },
  };
}
export type Vehicle = ReturnType<typeof makeVehicle>;

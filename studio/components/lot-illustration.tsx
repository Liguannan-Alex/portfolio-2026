import { memo } from "react";
import { type Point } from "@/lib/world/driving";
import { outline, paths, roadTo, type Station, destinations } from "@/lib/world/guide";
import { trees } from "@/lib/world/layout";
import { verge } from "@/lib/world/planting";

const project = ([x, z]: number[]) => [430 + x * 10, 430 + z * 10].join(",");
// SVG world projection and DOM hit targets use the same bounds.
export const onAtlas = (p: Point) => ({ x: p.x + 50, y: p.z + 60 });
const land = outline.map(project).join(" ");
const roads = paths.map((line) => "M" + line.map(project).join("L")).join("");
const coastTrees = [
  [130, 225, 1],
  [164, 194, 0.74],
  [209, 143, 0.7],
  [299, 168, 0.76],
  [357, 160, 1],
  [425, 138, 0.75],
  [482, 162, 0.96],
  [456, 197, 0.86],
  [675, 140, 0.94],
  [704, 191, 0.8],
  [743, 226, 0.64],
  [733, 275, 0.87],
  [117, 333, 0.69],
  [140, 374, 0.74],
  [97, 413, 0.6],
  [347, 269, 0.53],
  [391, 269, 0.65],
  [471, 342, 0.62],
  [542, 431, 0.72],
  [588, 402, 0.68],
  [456, 620, 0.74],
  [510, 527, 0.64],
  [298, 576, 0.69],
  [218, 618, 0.81],
  [176, 595, 0.7],
  [218, 699, 0.6],
  [415, 720, 0.76],
  [469, 711, 0.65],
  [670, 621, 0.72],
  [704, 556, 0.84],
];
function Building({ id }: { id: Station }) {
  return (
    <g stroke="#493f36" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="7" cy="-5" rx="55" ry="11" fill="#244a44" opacity=".28" stroke="none" />
      {id === "cards" && (
        <>
          {[-1, 1, 0].map((n) => (
            <g
              key={n}
              transform={
                "translate(" + n * 28 + " " + (n === 0 ? -13 : 0) + ") rotate(" + n * 17 + " 0 -40)"
              }
            >
              <rect x="-29" y="-88" width="58" height="80" rx="5" fill="#ffde91" />
              <rect
                x="-23"
                y="-82"
                width="46"
                height="68"
                rx="3"
                fill={n === 0 ? "#ae492f" : "#226369"}
              />
              <circle cy="-51" r="15" fill="#ffe7ad" />
              <path d="M-9 -26h18" stroke="#ffdf97" />
              <path d="M-6 -56L6 -51 -6 -45Z" fill="#71372e" stroke="none" />
            </g>
          ))}
        </>
      )}
      {id === "toys" && (
        <>
          <rect x="-41" y="-66" width="82" height="58" fill="#f7ce8c" rx="5" />
          <path d="M-48 -59L-36 -84H36L48 -59Z" fill="#fff1cc" />
          {[-2, -1, 0, 1, 2].map((n) => (
            <path
              key={n}
              d={"M" + (n * 15 - 4) + " -82h8L" + (n * 19 + 5) + " -59q-5 8-10 0Z"}
              stroke="none"
              fill="#b54932"
            />
          ))}
          <path d="M-21 -9v-23h42v23M0 -49v-13" fill="#347571" />
          <rect x="-24" y="-47" width="48" height="28" rx="6" fill="#2a7170" />
          <circle cy="-51" r="4" fill="#faac46" />
          <circle cx="-11" cy="-33" r="5" fill="#ffde95" />
          <circle cx="11" cy="-33" r="5" fill="#ffde95" />
        </>
      )}
      {id === "works" && (
        <>
          <path d="M-44 -5V-73H47V-4" fill="#b8573f" strokeWidth="6" />
          <rect x="-54" y="-80" width="108" height="67" rx="5" fill="#fbdb97" />
          <rect x="-45" y="-69" width="90" height="46" rx="1" fill="#264757" />
          <path
            d="M-45 -69h25l-11 23 10 22h-24ZM45 -69H20l11 23-10 22h24Z"
            fill="#c04e39"
            stroke="none"
          />
          <path d="M-8 -58L12 -46-8 -34Z" fill="#ffe0a0" stroke="none" />
          <path d="M-43 -75H44" strokeWidth="4" strokeDasharray="1 10" stroke="#b56233" />
          <path d="M-56 -13h112l7 11H-63Z" fill="#a76243" />
        </>
      )}
      {id === "about" && (
        <>
          {[-36, 36].map((x) => (
            <g key={x} transform={"translate(" + x + ")"}>
              <rect x="-6" y="-66" width="12" height="63" fill="#aa4b34" />
              <path d="M-9 0v-14H9V0Z" fill="#2e5c5a" />
            </g>
          ))}
          <path d="M-54 -64 0 -85 54 -64 48 -56H-48Z" fill="#326059" />
          <path d="M-57 -62h114" stroke="#fbc475" />
          <rect x="-43" y="-59" width="86" height="28" rx="4" fill="#193f47" stroke="#723f30" />
          <path d="M-28 -45h10m36 0h10" stroke="#ffba63" />
          <text
            textAnchor="middle"
            fill="#ffe5ab"
            fontSize="31"
            fontWeight="bold"
            fontFamily="Georgia"
            y="-36"
            stroke="none"
          >
            π
          </text>
          <path d="M-54 -54v18m108-18v18" stroke="#764f33" />
          <circle cx="-54" cy="-36" r="6" fill="#ec9d48" />
          <circle cx="54" cy="-36" r="6" fill="#ec9d48" />
        </>
      )}
      {id === "career" && (
        <>
          <path d="M-60 -67Q-28 -91 5 -71T60 -72V-13Q38 3 5 -11T-60 -7Z" fill="#244b51" />
          <path
            d="M-55 -61Q-26 -81 5 -64T57 -65M-55 -16Q-25 -33 5 -19T57 -20"
            fill="none"
            stroke="#ffe2aa"
            strokeWidth="5"
            strokeDasharray="4 7"
          />
          {[-1, 0, 1].map((k) => (
            <rect
              key={k}
              x={k * 35 - 13}
              y={-55 + k * 7}
              width="27"
              height="27"
              fill={k === 0 ? "#f69653" : "#fbe2ad"}
            />
          ))}
        </>
      )}
      {id === "coffee" && (
        <>
          <path d="M-45 -59h89V-2h-89Z" fill="#f1cf90" />
          <path d="M-32 -42h64v26h-64Z" fill="#78482b" />
          <path d="M-49 -59v-13h98v13" fill="#265751" />
          <path d="M-39 -61L-55 -39H55L39 -61Z" fill="#fbe8b7" />
          {[-2, -1, 0, 1, 2].map((i) => (
            <path
              key={i}
              d={"M" + (i * 17 - 4) + " -60h9L" + (i * 22 + 5) + " -38q-5 8-11 0Z"}
              stroke="none"
              fill="#35867b"
            />
          ))}
          <path d="M-46 -14H46" strokeWidth="7" stroke="#ab623d" />
          <path d="M-17 -91h32l-2 15q-3 10-25 5Z" fill="#fff4d8" />
          <path d="M16 -87c15 -4 13 14 0 12" fill="none" />
        </>
      )}
      {id === "lab" && (
        <>
          <rect x="-40" y="-78" width="64" height="76" rx="5" fill="#2c7378" />
          <path d="M-44 -75h72v15h-72Z" fill="#f89756" />
          <rect x="-33" y="-56" width="50" height="30" fill="#243d48" />
          <path d="M-20 -41h6v-6h13v6h6v7h-25Z" fill="#fadd81" stroke="none" />
          <path d="M-39 -23l-7 10h71l-4-10Z" fill="#fed997" />
          <path d="M-27 -18v-11" />
          <circle cx="-27" cy="-30" r="5" fill="#c64733" />
          <path d="M22 -40h36L51-2H29Z" fill="#fff4d8" />
          <path d="M29 -36l5 31m8 -31v31m10-31-4 31" stroke="#df583c" strokeWidth="5" />
          <path
            d="M20 -39q-6 -11 4 -12c-1 -9 6 -10 10 -6q4-10 10-2 10 -6 12 5 14 4 4 15Z"
            fill="#ffda80"
          />
        </>
      )}
      {id === "learn" && (
        <>
          <rect x="-43" y="-60" width="86" height="56" rx="3" fill="#ffe5ac" />
          <path d="M-51 -59L0 -86 51 -59v6H-51Z" fill="#31877d" />
          <path d="M-49 -54h98" stroke="#f6bf72" />
          <circle cx="0" cy="-68" r="10" fill="#f4e3bf" />
          <path d="M0 -73v6l5 2" fill="none" strokeWidth="2.8" />
          <path d="M-41 -7h82v6h-82Z" fill="#9d6240" />
          <path d="M-11 -5v-24q11-14 22 0v24Z" fill="#965738" />
          {[-28, 28].map((x) => (
            <rect key={x} x={x - 7} y="-40" width="14" height="18" rx="2" fill="#54777c" />
          ))}
        </>
      )}
      {id === "radar" && (
        <>
          <path d="M-38 -1h76l-6 -12h-65Z" fill="#b37949" />
          <path d="M-25 -14h50v-17h-50Z" fill="#e6cb91" />
          <path d="M-15 -31L2 -58l15 27Z" fill="#427e82" />
          <g transform="translate(-3 -66) rotate(-32)">
            <path d="M-47 0Q0 64 47 0Z" fill="#8bb7bb" />
            <ellipse rx="47" ry="12" fill="#fff1cd" />
            <path d="M-28 4L0 -26 28 4M0 -26V4" strokeWidth="2.5" fill="none" />
            <circle cy="-26" r="5" fill="#df673e" />
          </g>
        </>
      )}
    </g>
  );
}
const Terrain = memo(function Terrain() {
  const stands = [
    ...trees.map(([x, z, kind]) => [430 + x * 10, 430 + z * 10, 0.83, kind]),
    ...coastTrees,
  ].filter(
    ([x, y]) =>
      verge((x - 430) / 10, (y - 448) / 10) > 0.66 &&
      !destinations.some(
        (p) => Math.abs(x - 430 - 10 * p.x) < 57 && Math.abs(y - 430 - 10 * p.z) < 50,
      ),
  );
  return (
    <>
      <defs>
        <linearGradient
          id="sea"
          x1="-70"
          y1="-170"
          x2="290"
          y2="830"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#80cec4" />
          <stop offset="1" stopColor="#286d7c" />
        </linearGradient>
        <linearGradient id="land" x2=".25" y2="1">
          <stop stopColor="#b7cf83" />
          <stop offset=".65" stopColor="#85b66a" />
          <stop offset="1" stopColor="#68a27d" />
        </linearGradient>
        <pattern id="waves" width="85" height="54" patternUnits="userSpaceOnUse">
          <path
            d="M9 15q9 7 18 0 9 7 18 0m12 24q6 5 12 0 6 5 12 0"
            stroke="#d6ffeb"
            strokeWidth="2.8"
            opacity=".35"
            fill="none"
          />
        </pattern>
        {[
          ["#245541", "#36784f", "#559c51", "#9bc45e"],
          ["#995450", "#ce7063", "#ed9382", "#ffd5b5"],
          ["#94572d", "#bf712e", "#e29e38", "#ffdc7c"],
          ["#255b50", "#367e65", "#53a774", "#a6c87c"],
        ].map(([shadow, deep, mid, sun], k) => (
          <g key={k} id={"grove" + k}>
            <ellipse cx="8" cy="4" rx="23" ry="7" fill="#275545" opacity=".31" />
            <path d="M-4 2l3 -21-14 -18 15 12 8 -19-4 20 16 -11-16 17L4 2Z" fill="#774934" />
            <path
              d="M-3 -15C-18 -11 -31 -18 -27 -28Q-34 -38 -20 -44Q-21 -55 -9 -53Q0 -67 11 -55Q23 -55 23 -42Q36 -36 26 -26Q27 -13 13 -15Q5 -9 -3 -15Z"
              fill={shadow}
            />
            <path
              d="M-24 -23Q-32 -32 -24 -38Q-24 -44 -15 -45Q-14 -56 -4 -52Q5 -63 11 -53Q24 -54 20 -42Q31 -41 23 -32Q29 -27 18 -23Q13 -15 6 -21Q-2 -16 -9 -24Q-17 -19 -24 -23Z"
              fill={deep}
            />
            <path
              d="M-25 -31Q-30 -39 -17 -41Q-21 -51 -9 -50Q-3 -60 6 -53Q17 -56 17 -44Q24 -42 18 -35Q10 -38 7 -30Q0 -31 -3 -26Q-6 -36 -15 -30Z"
              fill={mid}
            />
            <path
              d="M-18 -37Q-23 -45 -13 -44Q-15 -52 -5 -49Q-1 -57 7 -51Q0 -48 2 -42Q-7 -46 -8 -39Q-14 -42 -18 -37Z"
              fill={sun}
            />
            <path
              d="M-20 -23q5 -8 10 -3Q-14 -20 -20 -23M7 -28q3 -6 8 -5Q15 -27 7 -28M17 -22q1 -7 8 -6Q21 -21 17 -22"
              fill={mid}
            />
            {k === 1 && (
              <path
                d="M-17 -35h1m9 6h1m20 -12h1m-13 -8h1m17 20h1m-23 5h1"
                stroke="#fff3dc"
                strokeLinecap="round"
                strokeWidth="4.5"
              />
            )}
          </g>
        ))}
        <g id="meadow-spray">
          <path d="M-8 0l-3 -7 5 4 2 -9 3 10 6 -7 -3 9ZM7 2l5 -5 5 5Z" fill="#487b4a" />
          <path d="M-9 -6h1m8 -3h1m7 5h1" stroke="#fff6bc" strokeWidth="5" strokeLinecap="round" />
        </g>
        <clipPath id="terrain">
          <polygon points={land} />
        </clipPath>
      </defs>
      <rect x="-2570" y="-1170" width="6000" height="3000" fill="url(#sea)" />
      <rect x="-2570" y="-1170" width="6000" height="3000" fill="url(#waves)" />
      <polygon
        points={land}
        transform="translate(0 18)"
        strokeLinejoin="round"
        stroke="#bbf4e8"
        strokeWidth="32"
        opacity=".45"
      />
      <polygon
        points={land}
        transform="translate(0 14)"
        strokeLinejoin="round"
        stroke="#ad7b4b"
        strokeWidth="16"
        fill="#b67e41"
      />
      <polygon
        points={land}
        strokeLinejoin="round"
        stroke="#f8d595"
        strokeWidth="20"
        fill="url(#land)"
      />
      <g clipPath="url(#terrain)">
        {Array.from({ length: 560 }, (_, i) => (
          <path
            key={i}
            stroke={i % 3 ? "#498b59" : "#f3df87"}
            opacity=".41"
            strokeWidth="2.6"
            strokeLinecap="round"
            d={"M" + ((i * 8179) % 835) + " " + ((i * i * 57) % 809) + "l-3 -5m6 6 3 -4"}
          />
        ))}
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={roads} stroke="#99764c" strokeWidth="32" />
          <path d={roads} stroke="#ffe4aa" strokeWidth="27" />
          <path d={roads} stroke="#d9b07d" strokeWidth="2.5" strokeDasharray="8 13" />
        </g>
        {stands.map(([x, y, s, kind], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
            <use
              href={"#grove" + (kind ?? (i % 6 === 0 ? 2 : i % 7 === 0 ? 1 : i % 3 === 0 ? 3 : 0))}
            />
            {i % 3 !== 1 && (
              <use href={"#grove" + (i % 2 ? 3 : 0)} transform="translate(21 7) scale(.62)" />
            )}
            {i % 2 === 0 && <use href="#meadow-spray" transform="translate(-22 8)" />}
          </g>
        ))}
        <g transform="translate(406 -67)">
          <rect
            x="-112"
            y="-22"
            width="224"
            height="45"
            rx="11"
            stroke="#f9dd94"
            strokeWidth="3"
            fill="#28474a"
          />
          <text fontSize="24" fontWeight="bold" textAnchor="middle" y="9" fill="#fff0c9">
            影视 IP 衍生展区
          </text>
        </g>
        <g strokeWidth="2" stroke="#974c34" fill="#bd5334">
          <path d="M254 54h52l-22 -9 22 -10h-52Z" />
          <path d="M607 54h52l-22 -9 22 -10h-52Z" />
        </g>
        <path d="M254 94V33M607 94V33" stroke="#67452d" strokeWidth="4" />
        <g transform="translate(-198 60)">
          <path d="M355 226l22 -53 16 18 18 -30 41 65Z" fill="#52866b" />
          <path d="M355 226l22 -53 6 53M381 226l30 -65 -3 65" fill="#91ad79" />
          <path d="M397 182l14 -21 14 22 -16 -7Z" fill="#f9ebc4" />
        </g>
      </g>
      <g transform="translate(53 -49)">
        <circle r="38" stroke="#e1f0ca" strokeWidth="2" fill="#286574" />
        <text textAnchor="middle" y="-46" fontSize="22" fontWeight="700" fill="white">
          N
        </text>
        <path d="M0 -32 10 -8 30 0 8 6 0 31 -8 6 -30 0 -10 -8Z" fill="#ffe1ab" />
        <path d="M0 -32V0L-10 -8Z" fill="#d0673b" />
      </g>
      {[
        [147, 80],
        [534, 103],
        [574, 91],
        [780, 659],
        [96, 757],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={"M" + x + " " + y + "q10-4 17 7 6-12 18-9"}
          stroke="#ffffe4"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
      <g transform="translate(68 719) rotate(-14)">
        <path d="M-32 -1h64l-12 13h-40Z" fill="#794c37" />
        <path d="M0 -5v-61L-29 -5Z" fill="#ffebc3" />
        <path d="M5 -4v-44L29 -4Z" fill="#d86341" />
      </g>
    </>
  );
});
export function Island({
  active,
  position,
  ready,
  select,
  read,
}: {
  active: Station;
  position: Point;
  ready: boolean;
  select: (id: Station, scroll?: boolean) => void;
  read: (id: Station) => void;
}) {
  return (
    <svg className="lot-illustration" viewBox="-70 -170 1000 1000" aria-hidden="true">
      <Terrain />
      {ready && (
        <polyline
          points={roadTo(position, active)
            .map((p) => project([p.x, p.z]))
            .join(" ")}
          stroke="#aa4125"
          strokeWidth="8"
          strokeDasharray="8 15"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
      {destinations.map((p) => (
        <g
          key={p.id}
          transform={"translate(" + (430 + p.x * 10) + " " + (430 + p.z * 10 - 13) + ")"}
          onPointerEnter={() => select(p.id, true)}
          onClick={() => read(p.id)}
          style={{ cursor: "pointer" }}
        >
          <g className={active === p.id ? "building lit" : "building"}>
            <Building id={p.id} />
          </g>
        </g>
      ))}
    </svg>
  );
}

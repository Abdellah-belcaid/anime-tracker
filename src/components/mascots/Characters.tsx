import type { PaletteId } from "../../lib/palettes";

/**
 * 社 The shrine's three residents — original Kiroku characters, drawn as SVG so every theme can dress them.
 * Animation lives in src/styles/mascots.css; state arrives as classes on the root (is-sleeping, is-cheering…).
 */

// Fixed character colours (identity stays the same in every theme; accessories change instead).
const C = {
  fox: "#e2793a",
  foxDeep: "#c4592a",
  cream: "#fbf3e4",
  tanuki: "#8a6a4c",
  tanukiDark: "#4a3a2e",
  belly: "#f1e2c6",
  robe: "#25211d",
  robeEdge: "#3a332c",
  gold: "#c99a3c",
} as const;

/** Small seasonal/theme accessory worn on the head, centred on (x, y). */
export function Accessory({ palette, x, y, scale = 1 }: { palette: PaletteId; x: number; y: number; scale?: number }) {
  const t = `translate(${x} ${y}) scale(${scale})`;
  switch (palette) {
    case "yuki": // knitted snow cap with a pompom
      return (
        <g transform={t}>
          <path d="M-14 4 Q-14 -14 0 -15 Q14 -14 14 4 Z" fill="#f4f8fb" stroke="#bcd3df" strokeWidth="1.2" />
          <path d="M-15 4 H15" stroke="#7cc9de" strokeWidth="3" strokeLinecap="round" />
          <circle cx="0" cy="-16" r="4.5" fill="#ffffff" stroke="#bcd3df" />
        </g>
      );
    case "kitsune": // maple leaf
      return (
        <g transform={`${t} rotate(-18)`}>
          <path
            d="M0 -11l2.2 5 5.4-2-2 5.2 4.6 2.2-5.3 1 1 5.4-5.9-3.4-5.9 3.4 1-5.4-5.3-1 4.6-2.2-2-5.2 5.4 2z"
            fill="#e0582a"
          />
          <path d="M0 6v7" stroke="#a8401c" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case "sakura": // a blossom petal pinned like a hairpin
      return (
        <g transform={`${t} rotate(20)`}>
          <path d="M0 9C-6 4-7-2-3-8l3 2.8 3-2.8c4 6 3 12-3 17z" fill="#f2aec2" stroke="#d1557a" strokeWidth="0.8" />
        </g>
      );
    case "matcha": // tea leaf
      return (
        <g transform={`${t} rotate(-30)`}>
          <path d="M0 -10 C8 -6 8 6 0 10 C-8 6 -8 -6 0 -10Z" fill="#7da34a" />
          <path d="M0 -9 V9" stroke="#4e6e2a" strokeWidth="1" />
        </g>
      );
    case "aizome": // gold crescent moon charm
      return (
        <g transform={t}>
          <path d="M4 -9 A9 9 0 1 0 4 9 A7 7 0 1 1 4 -9Z" fill={C.gold} />
        </g>
      );
    default: // washi: a red cord knot
      return (
        <g transform={t}>
          <circle r="3.2" fill="#c8442c" />
          <path d="M-2 2 L-6 9 M2 2 L6 9" stroke="#c8442c" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
  }
}

const SEALS = ["義", "勇", "仁", "礼", "誠", "名", "忠", "克"];

/**
 * 守 Mamori — a small shrine keeper in a dark robe and white mask, holding a ringed staff, standing before a
 * halo of eight bushidō seals. `lit` tiles glow; `angle` turns the halo (one notch per episode logged).
 */
export function Mamori({
  lit,
  angle,
  glow,
  palette,
  className = "",
}: {
  lit: number;
  angle: number;
  glow: number;
  palette: PaletteId;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 220 240" className={`mascot ${className}`} role="img" aria-label="Mamori, the shrine guardian">
      <defs>
        <radialGradient id="mamori-aura">
          <stop offset="0%" stopColor="var(--palette-glow, var(--color-shu))" stopOpacity="0.55" />
          <stop offset="70%" stopColor="var(--palette-glow, var(--color-shu))" stopOpacity="0.08" />
          <stop offset="100%" stopColor="var(--palette-glow, var(--color-shu))" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle data-part="aura" cx="110" cy="100" r="104" fill="url(#mamori-aura)" style={{ opacity: glow }} />
      <circle data-part="flash" cx="110" cy="100" r="96" fill="none" stroke="var(--color-shu)" strokeWidth="6" />

      {/* The seal halo */}
      <g data-part="wheel" style={{ transform: `rotate(${angle}deg)` }}>
        <circle cx="110" cy="100" r="84" fill="none" stroke="var(--color-line)" strokeWidth="2.5" />
        <circle cx="110" cy="100" r="70" fill="none" stroke="var(--color-line)" strokeWidth="1" strokeDasharray="2 5" />
        {SEALS.map((k, i) => {
          const a = ((i * 45 - 90) * Math.PI) / 180;
          const x = 110 + 84 * Math.cos(a);
          const y = 100 + 84 * Math.sin(a);
          const on = i < lit;
          return (
            <g key={k} transform={`translate(${x} ${y})`}>
              {/* Counter-rotated so each seal stays upright while the wheel turns, like a prayer wheel. */}
              <g data-part="tile" style={{ transform: `rotate(${-angle}deg)` }}>
                <rect
                  data-tile
                  x="-13"
                  y="-13"
                  width="26"
                  height="26"
                  rx="6"
                  fill={on ? "var(--color-shu)" : "var(--color-kinu)"}
                  stroke="var(--color-shu)"
                  strokeWidth="1.6"
                />
                <text
                  y="5"
                  textAnchor="middle"
                  fontFamily="var(--font-serif)"
                  fontSize="14"
                  fontWeight="700"
                  fill={on ? "var(--color-snow)" : "var(--color-shu)"}
                >
                  {k}
                </text>
              </g>
            </g>
          );
        })}
      </g>

      {/* Staff (shakujō) */}
      <g data-part="staff">
        <line x1="156" y1="128" x2="156" y2="232" stroke={C.gold} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="156" cy="122" r="8" fill="none" stroke={C.gold} strokeWidth="2.5" />
        <circle cx="149" cy="128" r="2.5" fill={C.gold} />
        <circle cx="163" cy="128" r="2.5" fill={C.gold} />
      </g>

      {/* Robe */}
      <g data-part="body">
        <path d="M76 160 Q110 128 144 160 L154 232 Q110 242 66 232 Z" fill={C.robe} />
        <path d="M76 160 Q110 128 144 160" fill="none" stroke={C.robeEdge} strokeWidth="2" />
        <path d="M96 150 L110 176 L124 150" fill="none" stroke={C.cream} strokeWidth="4" strokeLinejoin="round" />
        <path d="M70 196 Q86 186 104 198" fill="none" stroke={C.robeEdge} strokeWidth="2" />
        <ellipse cx="150" cy="192" rx="9" ry="7" fill={C.robe} stroke={C.robeEdge} strokeWidth="1.5" />
        <rect x="88" y="206" width="44" height="7" rx="3" fill="var(--color-shu)" />
      </g>

      {/* Hood and mask */}
      <g data-part="head">
        <circle cx="110" cy="126" r="25" fill={C.robe} />
        <ellipse cx="110" cy="129" rx="16" ry="18" fill={C.cream} />
        <path d="M110 113 l3 4 -3 4 -3 -4z" fill="var(--color-shu)" />
        <g data-part="eyes">
          <path d="M99 128 q4 -3 8 0" fill="none" stroke={C.robe} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M113 128 q4 -3 8 0" fill="none" stroke={C.robe} strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <path d="M106 140 q4 2 8 0" fill="none" stroke="var(--color-shu)" strokeWidth="1.6" strokeLinecap="round" />
        <Accessory palette={palette} x={124} y={106} scale={0.9} />
      </g>
    </svg>
  );
}

/** 狐 Kitsu — a fox with a paper lantern. Serious, kind, keeps the light on for you. */
export function Kitsu({
  palette,
  sleeping,
  className = "",
}: {
  palette: PaletteId;
  sleeping: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 130" className={`mascot ${className}`} role="img" aria-label="Kitsu the fox">
      <g data-part="tail">
        <path d="M76 112 C112 106 118 66 96 54 C104 78 92 94 72 98 Z" fill={C.fox} />
        <path d="M96 54 C104 62 104 70 100 76 C96 70 94 62 96 54Z" fill={C.cream} />
      </g>

      <g data-part="body">
        <ellipse cx="56" cy="102" rx="27" ry="24" fill={C.fox} />
        <ellipse cx="56" cy="108" rx="14" ry="16" fill={C.cream} />
        <ellipse cx="44" cy="124" rx="8" ry="4" fill={C.foxDeep} />
        <ellipse cx="68" cy="124" rx="8" ry="4" fill={C.foxDeep} />
      </g>

      {/* Lantern held out on a stick */}
      <g>
        <path d="M38 102 Q28 92 22 82" fill="none" stroke={C.tanukiDark} strokeWidth="2" strokeLinecap="round" />
        <circle data-part="lantern-glow" cx="20" cy="96" r="16" fill="var(--palette-glow, #f0a24a)" opacity="0.35" />
        <rect x="12" y="84" width="16" height="22" rx="7" fill="#fbe7c4" stroke="var(--color-shu)" strokeWidth="1.6" />
        <path d="M12 91 H28 M12 99 H28" stroke="var(--color-shu)" strokeWidth="0.8" opacity="0.6" />
        <rect x="16" y="81" width="8" height="3" rx="1" fill={C.tanukiDark} />
        <rect x="16" y="106" width="8" height="3" rx="1" fill={C.tanukiDark} />
      </g>

      <g data-part="head">
        <path d="M38 50 L33 22 L52 42 Z" fill={C.fox} />
        <path d="M74 50 L79 22 L60 42 Z" fill={C.fox} />
        <path d="M36 32 L34 22 L42 30 Z M76 32 L78 22 L70 30 Z" fill={C.tanukiDark} />
        <circle cx="56" cy="60" r="23" fill={C.fox} />
        <ellipse cx="56" cy="70" rx="13" ry="10" fill={C.cream} />
        <path d="M41 58 l6 3 M71 58 l-6 3" stroke="var(--color-shu)" strokeWidth="2" strokeLinecap="round" />
        <g data-part="eyes">
          {sleeping ? (
            <>
              <path d="M44 60 q4 3 8 0" fill="none" stroke={C.tanukiDark} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M60 60 q4 3 8 0" fill="none" stroke={C.tanukiDark} strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M44 61 q4 -4 8 0" fill="none" stroke={C.tanukiDark} strokeWidth="2.4" strokeLinecap="round" />
              <path d="M60 61 q4 -4 8 0" fill="none" stroke={C.tanukiDark} strokeWidth="2.4" strokeLinecap="round" />
            </>
          )}
        </g>
        <ellipse cx="56" cy="67" rx="3" ry="2.2" fill={C.tanukiDark} />
        <Accessory palette={palette} x={70} y={40} scale={0.85} />
      </g>

      {sleeping && (
        <g data-part="zzz" fontFamily="var(--font-serif)" fill="var(--color-mute)">
          <text x="80" y="40" fontSize="11">
            z
          </text>
          <text x="86" y="32" fontSize="13">
            z
          </text>
          <text x="93" y="22" fontSize="15">
            Z
          </text>
        </g>
      )}
    </svg>
  );
}

/** 狸 Pon — a round tanuki who guards the sake (mostly from himself) and drops fortune slips. */
export function Pon({
  palette,
  sleeping,
  className = "",
}: {
  palette: PaletteId;
  sleeping: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 130 130" className={`mascot ${className}`} role="img" aria-label="Pon the tanuki">
      {/* Fortune slip (drops when you draw an omikuji) */}
      <g data-part="slip">
        <rect x="16" y="56" width="12" height="26" rx="2" fill="#fffaf0" stroke="var(--color-shu)" strokeWidth="1" />
        <text x="22" y="74" textAnchor="middle" fontFamily="var(--font-serif)" fontSize="9" fill="var(--color-shu)">
          吉
        </text>
      </g>

      {/* Sake bottle */}
      <g data-part="bottle">
        <path
          d="M104 82 q-2 -8 2 -12 v-6 h8 v6 q4 4 2 12 q6 10 2 24 q-8 6 -16 0 q-4 -14 2 -24Z"
          fill="#fdf8ee"
          stroke="#d8c8a8"
          strokeWidth="1.2"
        />
        <rect x="102" y="92" width="18" height="6" fill="var(--color-shu)" opacity="0.85" />
        <rect x="106" y="60" width="10" height="4" rx="1.5" fill={C.tanukiDark} />
      </g>

      <g data-part="body">
        <ellipse cx="62" cy="94" rx="35" ry="32" fill={C.tanuki} />
        <ellipse cx="62" cy="102" rx="21" ry="20" fill={C.belly} />
        <path d="M54 100 q8 6 16 0" fill="none" stroke="#d9c39c" strokeWidth="1.4" />
        <ellipse cx="40" cy="124" rx="10" ry="4.5" fill={C.tanukiDark} />
        <ellipse cx="84" cy="124" rx="10" ry="4.5" fill={C.tanukiDark} />
        <ellipse cx="92" cy="98" rx="8" ry="10" fill={C.tanuki} />
      </g>

      <g data-part="head">
        <circle cx="42" cy="32" r="9" fill={C.tanuki} />
        <circle cx="82" cy="32" r="9" fill={C.tanuki} />
        <circle cx="42" cy="32" r="4.5" fill={C.tanukiDark} />
        <circle cx="82" cy="32" r="4.5" fill={C.tanukiDark} />
        <circle cx="62" cy="52" r="27" fill={C.tanuki} />
        <ellipse cx="62" cy="62" rx="15" ry="11" fill={C.belly} />
        {/* The tanuki "mask" across the eyes */}
        <path
          d="M38 50 q12 -10 24 0 q12 -10 24 0 q-2 10 -12 10 q-8 0 -12 -5 q-4 5 -12 5 q-10 0 -12 -10Z"
          fill={C.tanukiDark}
        />
        <g data-part="eyes">
          {sleeping ? (
            <>
              <path d="M44 53 q5 3 9 0" fill="none" stroke={C.belly} strokeWidth="2" strokeLinecap="round" />
              <path d="M71 53 q5 3 9 0" fill="none" stroke={C.belly} strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="49" cy="53" r="3" fill={C.belly} />
              <circle cx="75" cy="53" r="3" fill={C.belly} />
            </>
          )}
        </g>
        <ellipse cx="62" cy="60" rx="4.5" ry="3.2" fill={C.tanukiDark} />
        <path d="M58 67 q4 3 8 0" fill="none" stroke={C.tanukiDark} strokeWidth="1.6" strokeLinecap="round" />
        <Accessory palette={palette} x={48} y={28} scale={0.95} />
      </g>

      {sleeping && (
        <g data-part="zzz" fontFamily="var(--font-serif)" fill="var(--color-mute)">
          <text x="88" y="38" fontSize="11">
            z
          </text>
          <text x="94" y="30" fontSize="13">
            z
          </text>
          <text x="101" y="20" fontSize="15">
            Z
          </text>
        </g>
      )}
    </svg>
  );
}

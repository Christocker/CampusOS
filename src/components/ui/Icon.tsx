import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * CampusOS icon set. Each glyph has a translucent back layer and a solid
 * front layer, which reads as stacked glass at any size.
 *   b / f   = back / front filled shapes
 *   bs / s  = back / front strokes
 */
type Glyph = { b?: string; f?: string; bs?: string; s?: string };

const dot = (x: number, y: number, r = 1.2) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

const DISC = dot(12, 12, 9.5);

const GLYPHS = {
  home: {
    b: "M10.1 3.3a3 3 0 0 1 3.8 0l6 4.9A3 3 0 0 1 21 10.5V18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7.5a3 3 0 0 1 1.1-2.3z",
    f: "M9.2 21v-4.7a2.8 2.8 0 0 1 5.6 0V21z",
  },
  tasks: {
    b: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z",
    s: "m7.8 12.4 2.9 2.9 5.6-6",
  },
  book: {
    b: "M11.2 6.3C9.4 5 7.1 4.3 4.3 4.3A1.8 1.8 0 0 0 2.5 6v10.8c0 1 .8 1.8 1.8 1.8 2.7 0 5 .6 6.9 1.8z",
    f: "M12.8 6.3c1.8-1.3 4.1-2 6.9-2A1.8 1.8 0 0 1 21.5 6v10.8c0 1-.8 1.8-1.8 1.8-2.7 0-5 .6-6.9 1.8z",
  },
  calendar: {
    b: "M3 9.8h18v7.2a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z",
    f:
      "M7.5 2.3a1 1 0 0 1 1 1V4h7v-.7a1 1 0 1 1 2 0v.75A4 4 0 0 1 21 8v.3H3V8a4 4 0 0 1 3.5-3.95V3.3a1 1 0 0 1 1-1z" +
      dot(8, 13.6) + dot(12, 13.6) + dot(16, 13.6) + dot(8, 17.2) + dot(12, 17.2),
  },
  chart: {
    b: "M4.7 12.5h1.6A1.7 1.7 0 0 1 8 14.2v5.1A1.7 1.7 0 0 1 6.3 21H4.7A1.7 1.7 0 0 1 3 19.3v-5.1a1.7 1.7 0 0 1 1.7-1.7zM17.7 8h1.6A1.7 1.7 0 0 1 21 9.7v9.6a1.7 1.7 0 0 1-1.7 1.7h-1.6a1.7 1.7 0 0 1-1.7-1.7V9.7A1.7 1.7 0 0 1 17.7 8z",
    f: "M11.2 3h1.6a1.7 1.7 0 0 1 1.7 1.7v14.6a1.7 1.7 0 0 1-1.7 1.7h-1.6a1.7 1.7 0 0 1-1.7-1.7V4.7A1.7 1.7 0 0 1 11.2 3z",
  },
  users: {
    b: dot(17, 8.7, 3.1) + "M16.2 13.4c3.3-.2 5.8 1.9 5.8 4.9 0 .9-.7 1.6-1.6 1.6h-3z",
    f: dot(9, 7.8, 4) + "M9 13.4c4 0 7 2.3 7 5.2 0 1.1-.8 1.9-1.9 1.9H3.9c-1.1 0-1.9-.8-1.9-1.9 0-2.9 3-5.2 7-5.2z",
  },
  user: {
    b: "M12 13.8c4.7 0 8.2 2.4 8.2 5.5 0 1.2-.9 2.2-2.2 2.2H6c-1.3 0-2.2-1-2.2-2.2 0-3.1 3.5-5.5 8.2-5.5z",
    f: dot(12, 7.3, 4.8),
  },
  userPlus: {
    b: "M10 13.8c4.3 0 7.5 2.4 7.5 5.5 0 1.2-.9 2.2-2.2 2.2H4.7c-1.3 0-2.2-1-2.2-2.2 0-3.1 3.2-5.5 7.5-5.5z",
    f: dot(10, 7.3, 4.5),
    s: "M19 6v6M16 9h6",
  },
  calculator: {
    b: "M8 2.5h8a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-11a4 4 0 0 1 4-4z",
    f:
      "M8.5 5.5h7a1.3 1.3 0 0 1 1.3 1.3v1.7a1.3 1.3 0 0 1-1.3 1.3h-7a1.3 1.3 0 0 1-1.3-1.3V6.8a1.3 1.3 0 0 1 1.3-1.3z" +
      dot(8.5, 13.3) + dot(12, 13.3) + dot(15.5, 13.3) + dot(8.5, 17.2) + dot(12, 17.2) + dot(15.5, 17.2),
  },
  trophy: {
    b: "M4.5 4.5h15A1.5 1.5 0 0 1 21 6v1.5c0 3-2.3 5.5-5.3 5.5H8.3C5.3 13 3 10.5 3 7.5V6a1.5 1.5 0 0 1 1.5-1.5z",
    f: "M8.3 2.5h7.4A1.8 1.8 0 0 1 17.5 4.3V10a5.5 5.5 0 0 1-4.3 5.4v2.4h1.6a2.2 2.2 0 0 1 2.2 2.2 1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20a2.2 2.2 0 0 1 2.2-2.2h1.6v-2.4A5.5 5.5 0 0 1 6.5 10V4.3a1.8 1.8 0 0 1 1.8-1.8z",
  },
  shield: {
    b: "M11 2.7a3 3 0 0 1 2 0l5 1.8a2.3 2.3 0 0 1 1.5 2.2v4.6c0 4.6-2.7 8.1-6.5 10a2.3 2.3 0 0 1-2 0c-3.8-1.9-6.5-5.4-6.5-10V6.7A2.3 2.3 0 0 1 6 4.5z",
    s: "m8.5 12 2.5 2.5 4.5-5",
  },
  key: {
    b: dot(8, 15.7, 5.5),
    f: dot(8, 15.7, 1.9),
    s: "M12 11.7 20 3.7M16.3 7.4l3 3",
  },
  mail: {
    b: "M6.5 4.5h11a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-11a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z",
    s: "m6.3 9 4.3 3.3a2.3 2.3 0 0 0 2.8 0L17.7 9",
  },
  bell: {
    b: "M12 2.5a6.6 6.6 0 0 1 6.6 6.6v3.4l1.6 2.7a1.6 1.6 0 0 1-1.4 2.4H5.2a1.6 1.6 0 0 1-1.4-2.4l1.6-2.7V9.1A6.6 6.6 0 0 1 12 2.5z",
    f: "M8.9 19.1h6.2a3.1 3.1 0 0 1-6.2 0z",
  },
  sparkle: {
    b: "M18.6 2.6l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM18.2 15.4l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z",
    f: "M9.8 4.2l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9z",
  },
  send: {
    b: "M20.6 3.4 3.4 9.6c-1 .4-1 1.8 0 2.2l6.5 2.3z",
    f: "M20.6 3.4 14.4 20.6c-.4 1-1.8 1-2.2 0l-2.3-6.5z",
  },
  camera: {
    b: "M9.2 4h5.6a2 2 0 0 1 1.7.9l1 1.6H19a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9.5a3 3 0 0 1 3-3h1.5l1-1.6a2 2 0 0 1 1.7-.9z",
    f: dot(12, 12.8, 3.6),
  },
  image: {
    b: "M6.5 3.5h11a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17V7a3.5 3.5 0 0 1 3.5-3.5z",
    f: `M3 16.2l4.6-4.3a2 2 0 0 1 2.7 0l3 2.8 1.6-1.4a2 2 0 0 1 2.6 0l3.5 3v.7a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17z${dot(15.8, 8.6, 1.6)}`,
  },
  clock: { b: DISC, s: "M12 7v5l3.3 2.2" },
  inbox: {
    b: "M7.6 4h8.8a3 3 0 0 1 2.8 2l2.3 7v3.5a3.5 3.5 0 0 1-3.5 3.5H6a3.5 3.5 0 0 1-3.5-3.5V13l2.3-7a3 3 0 0 1 2.8-2z",
    f: "M2.5 13h4.6c.6 0 1.1.3 1.3.9l.4.9c.2.5.7.9 1.3.9h3.8c.6 0 1.1-.4 1.3-.9l.4-.9c.2-.6.7-.9 1.3-.9h4.6v3.5A3.5 3.5 0 0 1 18 20H6a3.5 3.5 0 0 1-3.5-3.5z",
  },
  crown: {
    b: "M5 18h14v1.2a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 19.2z",
    f: "M3.9 7.2 7.7 10l3.2-5.4a1.3 1.3 0 0 1 2.2 0L16.3 10l3.8-2.8c.8-.6 1.9.1 1.7 1.1L20.2 16.5H3.8L2.2 8.3c-.2-1 .9-1.7 1.7-1.1z",
  },
  trash: {
    b: "M5.3 8.3h13.4l-.8 10.3a3 3 0 0 1-3 2.9H9.1a3 3 0 0 1-3-2.9z",
    f: "M10 2.5h4a1.7 1.7 0 0 1 1.7 1.7v.6h4.1a1.1 1.1 0 1 1 0 2.2H4.2a1.1 1.1 0 1 1 0-2.2h4.1v-.6A1.7 1.7 0 0 1 10 2.5z",
  },
  pencil: {
    b: "M3.8 16.7 13.9 6.6l3.5 3.5L7.3 20.2H4.8a1 1 0 0 1-1-1z",
    f: "m15.2 5.3 1.3-1.3a2.2 2.2 0 0 1 3.1 0l.4.4a2.2 2.2 0 0 1 0 3.1l-1.3 1.3z",
  },
  logout: {
    b: "M7 3h4a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z",
    s: "M10 12h11M17.5 8.3 21.2 12l-3.7 3.7",
  },
  copy: {
    b: "M6 2.5h7A3.5 3.5 0 0 1 16.5 6H11a5 5 0 0 0-5 5v5.5A3.5 3.5 0 0 1 2.5 13V6A3.5 3.5 0 0 1 6 2.5z",
    f: "M11 8h7a3.5 3.5 0 0 1 3.5 3.5V18a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 7.5 18v-6.5A3.5 3.5 0 0 1 11 8z",
  },
  info: { b: DISC, f: dot(12, 7.8, 1.2), s: "M12 11.5v5" },
  moon: { f: "M20.9 14.6a9.3 9.3 0 1 1-11.5-11.5c.8-.2 1.4.6 1 1.3a7.2 7.2 0 0 0 9.2 9.2c.7-.4 1.5.2 1.3 1z" },
  sun: {
    f: dot(12, 12, 4.6),
    bs: "M12 2.2v1.6M12 20.2v1.6M2.2 12h1.6M20.2 12h1.6M5 5l1.2 1.2M17.8 17.8 19 19M19 5l-1.2 1.2M6.2 17.8 5 19",
  },
  refresh: { s: "M19.8 12a7.8 7.8 0 1 1-2.4-5.6L20 8.8M20.2 3.8v5h-5" },
  plus: { s: "M12 5v14M5 12h14" },
  check: { s: "m5 12.8 4.5 4.5L19 7.5" },
  x: { s: "m6.5 6.5 11 11M17.5 6.5l-11 11" },
  left: { s: "m14.5 5-7 7 7 7" },
  right: { s: "m9.5 5 7 7-7 7" },
  down: { s: "m5 9.5 7 7 7-7" },
} satisfies Record<string, Glyph>;

export type IconName = keyof typeof GLYPHS;

export function Icon({
  name,
  className,
  strokeWidth = 2.3,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  const g: Glyph = GLYPHS[name];
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("shrink-0", className ?? "size-5")}
      fill="none"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {g.b && <path d={g.b} fill="currentColor" opacity={0.42} />}
      {g.bs && <path d={g.bs} stroke="currentColor" opacity={0.55} />}
      {g.f && <path d={g.f} fill="currentColor" />}
      {g.s && <path d={g.s} stroke="currentColor" />}
    </svg>
  );
}

const TONES = {
  brand: ["#3DC583", "#00693A"],
  gold: ["#FFD84D", "#F5A300"],
  orange: ["#FFB057", "#F56A00"],
  red: ["#FF8279", "#E3262C"],
  pink: ["#FF86AE", "#EB2466"],
  purple: ["#C98BFF", "#8936DB"],
  blue: ["#63B8FF", "#0A6BEF"],
  teal: ["#5FDCE0", "#0A97A8"],
  gray: ["#B4B8C4", "#70747F"],
} as const;

export type Tone = keyof typeof TONES;

/** An app-icon style tile of tinted glass holding a white glyph. */
export function GlassIcon({
  name,
  tone = "brand",
  className = "size-9",
}: {
  name: IconName;
  tone?: Tone;
  className?: string;
}) {
  const [hi, lo] = TONES[tone];
  return (
    <span
      className={cn("glass-icon", className)}
      style={{ "--hi": hi, "--lo": lo } as CSSProperties}
    >
      <Icon name={name} className="" />
    </span>
  );
}

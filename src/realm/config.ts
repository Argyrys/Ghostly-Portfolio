// THE REALM OF DEATHLY CREATIONS — world configuration & journey types

export type RegionId =
  | "hub"
  | "story"
  | "skills"
  | "projects"
  | "experience"
  | "contact"
  | "archive"
  | "ending";

export type Phase = "loading" | "intro" | "flying" | "exploring" | "ending";

export type Focus =
  | { kind: "project"; id: string }
  | { kind: "skillGroup"; id: string }
  | { kind: "storyTab"; id: string }
  | null;

export type Vec3 = [number, number, number];

export type RegionDef = {
  id: RegionId;
  label: string;
  title: string;
  tagline: string;
  icon: "story" | "skills" | "projects" | "experience" | "contact" | "archive" | "threshold" | "crossroads";
  center: Vec3;
  camPos: Vec3;
  camLook: Vec3;
  fog: string;
  fogDensity: number;
  hue: string;
  wraithLine?: string;
};

export const COLORS = {
  void: "#010503",
  abyss: "#04120c",
  forest: "#06231a",
  emerald: "#2fe58f",
  spectral: "#63f5b4",
  mint: "#b8ffe0",
  pale: "#eafff4",
  fog: "#0a1f17",
};

/** Intro cinematic length in seconds (camera + title choreography). */
export const INTRO_DURATION = 11.5;

export const REGIONS: Record<RegionId, RegionDef> = {
  hub: {
    id: "hub",
    label: "Crossroads",
    title: "The Crossroads",
    tagline: "Five paths leave this place. Choose one.",
    icon: "crossroads",
    center: [0, 3, -8],
    camPos: [0, 3.6, 26],
    camLook: [0, 3.4, -8],
    fog: "#071811",
    fogDensity: 0.0145,
    hue: "#37e08c",
  },
  story: {
    id: "story",
    label: "My Story",
    title: "My Story",
    tagline: "The maker behind the portals.",
    icon: "story",
    center: [0, 8, -140],
    camPos: [0, 10, -116],
    camLook: [0, 9, -142],
    fog: "#08190f",
    fogDensity: 0.015,
    hue: "#37e08c",
    wraithLine: "Every world begins with its maker.",
  },
  skills: {
    id: "skills",
    label: "My Skills",
    title: "The Instrument Constellation",
    tagline: "The tools and ideas behind every creation.",
    icon: "skills",
    center: [130, 10, -60],
    camPos: [106, 13, -40],
    camLook: [132, 10, -62],
    fog: "#071a14",
    fogDensity: 0.014,
    hue: "#7dffc4",
    wraithLine: "Every creation begins with the tools and ideas behind it.",
  },
  projects: {
    id: "projects",
    label: "My Projects",
    title: "The Vault of Creations",
    tagline: "Worlds I've built, standing in the dark.",
    icon: "projects",
    center: [70, -4, 130],
    camPos: [70, 2, 104],
    camLook: [70, -2, 132],
    fog: "#06170f",
    fogDensity: 0.015,
    hue: "#22c9a0",
    wraithLine: "Beyond this portal lie the worlds I've created.",
  },
  experience: {
    id: "experience",
    label: "My Experience",
    title: "The Broken Bridge",
    tagline: "A path built plank by plank.",
    icon: "experience",
    center: [-130, 12, 70],
    camPos: [-110, 15, 57],
    camLook: [-142, 12, 76],
    fog: "#0a1c10",
    fogDensity: 0.017,
    hue: "#a4f7c9",
    wraithLine: "Follow the path of my journey.",
  },
  contact: {
    id: "contact",
    label: "Contact",
    title: "The Gate of Signals",
    tagline: "Where every journey leads.",
    icon: "contact",
    center: [-90, -4, -120],
    camPos: [-90, 0, -97],
    camLook: [-90, -4, -122],
    fog: "#06180f",
    fogDensity: 0.015,
    hue: "#1fbf7a",
    wraithLine: "Every journey leads to a new beginning.",
  },
  archive: {
    id: "archive",
    label: "The Archive",
    title: "The Hidden Archive",
    tagline: "A path the fog was hiding.",
    icon: "archive",
    center: [0, 26, 190],
    camPos: [0, 28, 167],
    camLook: [0, 26, 192],
    fog: "#0a2018",
    fogDensity: 0.013,
    hue: "#d9ffe9",
    wraithLine: "Some things are kept, not shown. This was kept.",
  },
  ending: {
    id: "ending",
    label: "The Threshold",
    title: "The Threshold",
    tagline: "The end of one journey, the start of another.",
    icon: "threshold",
    center: [0, 70, -30],
    camPos: [0, 73, 4],
    camLook: [0, 69, -34],
    fog: "#0b231a",
    fogDensity: 0.008,
    hue: "#eafff4",
    wraithLine: "Every creation begins somewhere. Perhaps yours begins here.",
  },
};

export const MAIN_PATHS: RegionId[] = ["story", "skills", "projects", "experience", "contact"];

/** Ground plane height per region — where doorways, forests and ruins stand. */
export const HUB_FLOOR_Y = -1.15;
export function floorYFor(region: RegionId): number {
  return region === "hub" ? HUB_FLOOR_Y : REGIONS[region].center[1] - 3.5;
}

/** Hub portal layout — gentle arc facing the arrival camera. */
export const HUB_PORTAL_POSITIONS: Vec3[] = [
  [-23, 3.4, -13],
  [-11.5, 3.9, -9.5],
  [0, 4.2, -8],
  [11.5, 3.9, -9.5],
  [23, 3.4, -13],
];

export const ARCHIVE_PORTAL_POSITION: Vec3 = [0, 13.5, -22];

export const DIALOGUE = {
  welcome: "Welcome, traveller. You've entered The Realm of Deathly Creations.",
  firstChoice: "Every path reveals something different. Where shall we begin?",
  projects: "Beyond this portal lie the worlds I've created.",
  skills: "Every creation begins with the tools and ideas behind it.",
  experience: "Follow the path of my journey.",
  contact: "Every journey leads to a new beginning.",
  story: "Every world begins with its maker.",
  archiveCall: "Hush — do you see it? A path the fog was hiding.",
  archive: "Some things are kept, not shown. This was kept.",
  thresholdOpen: "Four paths walked. The threshold is open to you.",
  ending: "Every creation begins somewhere. Perhaps yours begins here.",
};

export type QualityTier = "low" | "medium" | "high";

export function detectQuality(): QualityTier {
  if (typeof navigator === "undefined") return "medium";
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const small = Math.min(window.innerWidth, window.innerHeight) < 720;
  if (mem <= 2 || cores <= 2) return "low";
  if (mem >= 8 && cores >= 8 && !small) return "high";
  return "medium";
}

export const QUALITY_PRESETS: Record<QualityTier, { dpr: number; dust: number; debris: number; ghosts: number; islands: number; antialias: boolean }> = {
  low: { dpr: 1, dust: 420, debris: 40, ghosts: 6, islands: 16, antialias: false },
  medium: { dpr: 1.5, dust: 900, debris: 70, ghosts: 10, islands: 26, antialias: true },
  high: { dpr: 1.75, dust: 1500, debris: 110, ghosts: 16, islands: 38, antialias: true },
};

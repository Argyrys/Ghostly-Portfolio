export type NavItem = {
  id: string;
  label: string;
};

export type Project = {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  stack: string[];
  highlights: string[];
  href: string;
  accent: string;
  image?: string;
  imageAlt?: string;
  placeholder: string;
  placeholderLabel: string;
};

export type Skill = {
  name: string;
  note: string;
};

export type SkillGroup = {
  id: string;
  title: string;
  accent: string;
  skills: Skill[];
};

export type JourneyItem = {
  year: string;
  title: string;
  description: string;
  accent: string;
};

export type Environment = {
  id: string;
  name: string;
  detail: string;
  accent: string;
  visual: "planes" | "requests" | "neural" | "orbit";
  note: string;
};

export const profile = {
  name: "Rajat Sharma",
  role: "Full-Stack Developer",
  location: "India",
  email: "rs9876555@gmail.com",
  github: "https://github.com/Argyrys",
  linkedin: "https://www.linkedin.com/in/rajat-sharma-21b510415",
  githubLabel: "github.com/Argyrys",
  linkedinLabel: "rajat-sharma-21b510415",
  resume: "/assets/rajat-sharma-cv.pdf",
  tagline:
    "Full-stack developer building production apps across web, Android, and AI.",
  about: [
    "Full-stack developer building production apps across web, Android, and AI: a live reading platform with edge-cached delivery, a multimodal phishing detector, and a full-stack healthcare system built for Smart India Hackathon 2026.",
    "Owns the whole stack — React/Kotlin frontends, Node/FastAPI/Firebase backends, databases, and deployment. Backend & AI lead on a 4-person hackathon team; 11 public repos across Kotlin, JavaScript, Python, TypeScript, C#.",
  ],
};

export const navItems: NavItem[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
];

export const projects: Project[] = [
  {
    id: "anibinge",
    number: "01",
    title: "AniBinge",
    subtitle: "Production Reading Platform",
    description:
      "A full user-facing reading platform with session authentication, profiles, history, bookmarks, search, and an arena mini-game suite with leaderboards.",
    stack: [
      "Astro SSR",
      "TypeScript",
      "Node.js",
      "SQLite",
      "Cloudflare Workers",
      "Python pipeline",
    ],
    highlights: [
      "Layered caching with Cloudflare Cache Rules, CDN-Cache-Control, per-route Cache-Control, immutable images, and edge chapter rendering with per-user access gating.",
      "Logged-in HTML is never shared-cached.",
      "Zero-budget operations with atomic deploys, automatic rollback, and a scraping + WebP pipeline feeding a 700+ series catalog.",
    ],
    href: "https://github.com/evinvk/anibinge-web",
    accent: "#FF5F56",
    image: "/projects/anibinge.png",
    imageAlt: "AniBinge project mark",
    placeholder: "AB",
    placeholderLabel: "Project mark provided in workspace",
  },
  {
    id: "veritas-vision",
    number: "02",
    title: "Veritas Vision",
    subtitle: "Multimodal Phishing Detector",
    description:
      "Backend and AI lead on a four-person hackathon team building a three-layer phishing detection system.",
    stack: [
      "Python",
      "FastAPI",
      "Google Gemini API",
      "Playwright",
      "Chrome Extension (MV3)",
    ],
    highlights: [
      "Lexical URL fast-tier blocks homoglyph, punycode, and lookalike-domain forgeries with zero AI quota spend.",
      "Ambiguous cases receive a headless-Chromium screenshot read by Gemini with structured JSON verdicts.",
      "Multi-key Gemini rotation with automatic 429 retirement, exponential backoff, Pydantic ThreatVerdict schema, replay history, and offline unit tests.",
    ],
    href: "https://github.com/Argyrys/grievingsouls-GGH",
    accent: "#8D7CFF",
    placeholder: "VV",
    placeholderLabel: "Visual preview placeholder",
  },
  {
    id: "ai-health-companion",
    number: "03",
    title: "AI Health Companion",
    subtitle: "Smart India Hackathon 2026",
    description:
      "A two-component healthcare platform with an Android patient app and a Doctor Dashboard web app.",
    stack: [
      "Kotlin (Android)",
      "React 19",
      "Vite",
      "Tailwind CSS",
      "Firebase",
      "Vercel",
    ],
    highlights: [
      "Android patient app with Hilt DI, repository pattern, CameraX eye screening, FCM push, AlarmManager reminders, and PDF reports.",
      "Phone-OTP auth, per-doctor patient scoping, and Firestore security rules enforcing per-user data access.",
      "Doctor Dashboard web app built alongside the Android experience; 110 commits.",
    ],
    href: "https://github.com/Argyrys/health-companion",
    accent: "#65E0FF",
    placeholder: "AI",
    placeholderLabel: "Visual preview placeholder",
  },
  {
    id: "movievault",
    number: "04",
    title: "MovieVault",
    subtitle: "Netflix-Style Streaming Platform",
    description:
      "A full-stack streaming application with filtered discovery, title detail pages, playback resume, and database-driven home rows.",
    stack: [
      "React 18",
      "Node/Express",
      "PostgreSQL",
      "Docker",
      "TMDB API",
      "HLS",
      "Vercel",
    ],
    highlights: [
      "Filtered catalog with live search, season and episode navigation, playback resume, and DB-driven home rows.",
      "Streaming backend with provider registry, stream cache, circuit breaker, and SSRF-guarded proxy.",
      "Migrations and seed pipeline, JWT admin authentication, and rate limiting.",
    ],
    href: "https://github.com/Argyrys/MovieVault",
    accent: "#F6C66B",
    image: "/projects/movievault.png",
    imageAlt: "MovieVault project mark",
    placeholder: "MV",
    placeholderLabel: "Project mark provided in workspace",
  },
  {
    id: "vc-cabin",
    number: "05",
    title: "VC Cabin",
    subtitle: "AI Face Recognition Entry System",
    description:
      "A real-time detect, recognize, log, and notify pipeline with consent-gated enrollment and a Flask dashboard.",
    stack: ["Python", "OpenCV", "YuNet + SFace ONNX", "SQLite", "Flask"],
    highlights: [
      "Real-time detect → recognize → log → notify pipeline with consent-gated enrollment.",
      "Flask dashboard for reviewing activity and enrollment state.",
      "Evaluation harness produces accuracy, precision, recall, and F1 metrics to CSV.",
    ],
    href: "https://github.com/Argyrys/Face-Recognition-System",
    accent: "#7EE0B8",
    placeholder: "VC",
    placeholderLabel: "Visual preview placeholder",
  },
];

export const skillGroups: SkillGroup[] = [
  {
    id: "languages",
    title: "Languages",
    accent: "#65E0FF",
    skills: [
      { name: "Kotlin", note: "Android apps and Kotlin-first product surfaces." },
      { name: "JavaScript", note: "Web interfaces and Node.js services." },
      { name: "TypeScript", note: "Typed React and Astro application code." },
      { name: "Python", note: "FastAPI backends, AI pipelines, and automation." },
      { name: "C#", note: "Unity and game-system development." },
      { name: "SQL", note: "Relational data modeling and queries." },
    ],
  },
  {
    id: "frontend",
    title: "Frontend",
    accent: "#8D7CFF",
    skills: [
      { name: "React 18/19", note: "Web interfaces across streaming, health, and content products." },
      { name: "Vite", note: "Fast modern build workflows." },
      { name: "Tailwind CSS", note: "Utility-first interface styling." },
      { name: "Astro SSR", note: "Server-rendered production web application delivery." },
      { name: "Jetpack Compose + XML", note: "Native Android interface systems." },
      { name: "Expo / React Native", note: "Cross-platform mobile experiences." },
    ],
  },
  {
    id: "backend",
    title: "Backend",
    accent: "#7EE0B8",
    skills: [
      { name: "Node.js / Express", note: "APIs, services, and streaming backends." },
      { name: "FastAPI", note: "Python APIs and AI endpoints." },
      { name: "Firebase", note: "Auth, Firestore, and storage-backed products." },
      { name: "REST", note: "Service contracts and integrations." },
      { name: "WebSockets", note: "Real-time client communication." },
      { name: "Session / JWT auth", note: "Authentication flows and protected access." },
      { name: "Rate limiting", note: "API protection and operational stability." },
    ],
  },
  {
    id: "mobile",
    title: "Mobile",
    accent: "#F6C66B",
    skills: [
      { name: "Hilt DI", note: "Dependency injection for Android architecture." },
      { name: "CameraX", note: "Camera-powered screening experiences." },
      { name: "FCM", note: "Push notification delivery." },
      { name: "AlarmManager", note: "Scheduled reminders and local notifications." },
      { name: "iTextPDF", note: "Report generation on Android." },
      { name: "ExoPlayer", note: "Media playback experiences." },
      { name: "Repository pattern", note: "Clear separation between data and UI layers." },
      { name: "Offline-first", note: "Resilient mobile data flows." },
    ],
  },
  {
    id: "ai-data",
    title: "AI & Data",
    accent: "#8D7CFF",
    skills: [
      { name: "Google Gemini API", note: "Multimodal analysis with structured output." },
      { name: "OpenCV", note: "Face detection and recognition pipelines." },
      { name: "TMDB API", note: "Catalog and metadata integration." },
      { name: "SQLite", note: "Lightweight application data storage." },
      { name: "PostgreSQL", note: "Relational production data storage." },
    ],
  },
  {
    id: "devops",
    title: "DevOps",
    accent: "#65E0FF",
    skills: [
      { name: "Docker", note: "Reproducible local and deployment environments." },
      { name: "Vercel", note: "Frontend deployment and previews." },
      { name: "Cloudflare", note: "Workers, KV, cache rules, and tunnels." },
      { name: "Git", note: "Version control and collaborative workflows." },
      { name: "Gradle", note: "Android build automation." },
    ],
  },
];

export const environments: Environment[] = [
  {
    id: "interfaces",
    name: "Interfaces",
    detail: "React · Compose · Astro",
    accent: "#65E0FF",
    visual: "planes",
    note: "Surfaces people actually touch — web apps, Android screens, and server-rendered products shaped around clarity.",
  },
  {
    id: "services",
    name: "Services",
    detail: "Node · FastAPI · Firebase",
    accent: "#7EE0B8",
    visual: "requests",
    note: "APIs and backends that hold up: sessions, auth, rate limits, streaming, and data flows that stay predictable.",
  },
  {
    id: "intelligence",
    name: "Intelligence",
    detail: "Gemini · OpenCV · pipelines",
    accent: "#8D7CFF",
    visual: "neural",
    note: "Models where they earn their place — multimodal verdicts, face pipelines, and structured outputs with fallbacks.",
  },
  {
    id: "platform",
    name: "Platform",
    detail: "Docker · Cloudflare · Vercel",
    accent: "#F6C66B",
    visual: "orbit",
    note: "The layer underneath: builds, deploys, caching rules, tunnels, and zero-budget systems that run themselves.",
  },
];

export const journey: JourneyItem[] = [
  {
    year: "2023",
    title: "Higher Secondary completed",
    description: "Raipur, Chhattisgarh.",
    accent: "#9AA7C2",
  },
  {
    year: "2026",
    title: "Bachelor of Computer Applications completed",
    description: "Raipur, Chhattisgarh.",
    accent: "#65E0FF",
  },
  {
    year: "2026",
    title: "Smart India Hackathon 2026",
    description:
      "Built AI Health Companion with a Kotlin Android patient app and React Doctor Dashboard.",
    accent: "#8D7CFF",
  },
  {
    year: "2026",
    title: "Veritas Vision hackathon build",
    description:
      "Backend and AI lead on a four-person team building a multimodal phishing detector.",
    accent: "#F6C66B",
  },
  {
    year: "2026 – Present",
    title: "Master's Degree in progress",
    description: "Rungta International Skills University, Bhilai.",
    accent: "#7EE0B8",
  },
  {
    year: "Ongoing",
    title: "Production work",
    description:
      "Selected systems include AniBinge, MovieVault, and VC Cabin across web, Android, and AI.",
    accent: "#EAF0FF",
  },
];

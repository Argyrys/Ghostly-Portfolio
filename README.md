# THE REALM OF DEATHLY CREATIONS

An immersive, cinematic 3D portfolio for **Rajat Sharma** — an interactive
branching adventure through a supernatural dimension of emerald light: tall
rectangular doorways of pure sparkling particle light framed by carved stone,
hanging vines and wet flagstones, weathered gothic ruins and broken arcades
half-swallowed by a dark mossy forest, still black pools mirroring the gates,
mountain silhouettes in the haze, shattered temple debris adrift on energy
arcs, ruined towers, floating islands, spectral forests, and drifting storm
clouds.
Five destinations hold the full real content; a recurring signature character,
**The Signal Wraith**, guides the journey.

**Live:** https://rajat-sharma-portfolio-ten.vercel.app

---

## The experience

| Region | Content |
|---|---|
| **MY STORY** | Introduction, about, background, how I build, the four preserved concepts (Interfaces · Services · Intelligence · Platform), GitHub + résumé |
| **MY SKILLS** | The interactive Skill Constellation — all 37 real skills across 6 clusters, filterable, with per-skill readouts |
| **MY PROJECTS** | All five real projects (AniBinge, Veritas Vision, VC Cabin, AI Health Companion, MovieVault) with real descriptions, stacks, highlights, images, GitHub/live links, full-screen dossiers, technology filters, ◀▶ stepping |
| **MY EXPERIENCE** | The complete real timeline + journey history |
| **CONTACT** | Real email, LinkedIn, GitHub, résumé, copy-to-clipboard, message |
| **THE HIDDEN ARCHIVE** | Secret region, revealed by **Wraith's Call** after exploring 3 regions — a complete index of everything |
| **THE THRESHOLD** | Cinematic ending: contact + return/restart, reached after exploration or any time |

**Hidden discoveries:** Wraith's Call energy-wave revealing a sixth portal;
return-gates inside every region; a quick-access dock; journey map; progress
tracking; backtracking; restart; secret "Every path reveals something different"
choices.

---

## The Signal Wraith

An original recurring character — a hooded spectral entity with a void-black
hood, a faceted emerald chest gem, open outstretched palms, a long flowing
robe hung with vine tendrils, and a huge aurora of green flame blooming above
the hood from a white-hot core, particle emission, supernatural aura.
Procedural 3D + custom shaders; no external model. Nine animation states:
**materializing · idle · guiding · interaction · calling · portal · revelation ·
flight · dissolving** (+ hidden). Cinematic dialogue at meaningful moments.

---

## Technical architecture

```
src/realm/
├── RealmRoot.tsx      # orchestrator: loading, intro, phase routing, Wraith's Call, sound, classic
├── RealmScene.tsx     # Canvas, lazy 3D, fog, lighting, PBR environment, cinematic post, camera wiring
├── World.tsx          # forest floors, dense tall forests, ground mist, fireflies, god rays, clouds, sky lightning, shattered debris realm, temples, islands, towers, rivers, bridges, ghosts, debris, dust
├── Ruins.tsx          # gothic cathedral ruins, arcades, stone paths, mountains, reflective pools, rubble fields
├── materials.ts       # procedural PBR texture library (stone, ground, bark, metal, water) + emerald PMREM sky
├── Portals.tsx        # tall rectangular particle-light doorways: shader surface, glowing frame, vine/foliage frame, runes, arcs, carved stonework, wet threshold, floor pool + reflection, light shaft
├── SignalWraith.tsx   # procedural Wraith + custom cloak shader + particles + gestures
├── CameraRig.tsx      # first-person cinematic flight, easing, banking, portal dive (wall-clock)
├── RegionContent.tsx  # holographic panels per region + crossroads (reuses SkillConstellation, CaseStudy, ProjectCard)
├── ClassicMode.tsx    # conventional accessible portfolio, same real content
├── Chrome.tsx         # loading, intro, HUD, journey map, settings, quick access
├── Hologram.tsx       # panel chrome + wraith subtitles
├── Ending.tsx         # threshold ending
├── store.tsx          # journey engine: phase, region, history, visited, branching, wraith
├── config.ts          # world map, region layout, dialogue, palette, quality tiers
├── audio.ts           # procedural Web Audio: ambient drone, wind, portal, call, chimes (muted default)
└── realm.css          # realm design system + responsive + reduced-motion
```

| Layer | Choice |
|---|---|
| Framework | Vite 8 + React 18 + TypeScript (strict) |
| 3D | Three.js r169 + React Three Fiber 8 (lazy-loaded `RealmScene` chunk) |
| Look | Procedural PBR materials (albedo/normal/roughness, no texture downloads), PMREM emerald night-sky reflections, per-destination emerald soul-lights, ACES tone mapping, half-float MSAA composer with thresholded bloom, PCF soft shadows, exponential fog |
| Motion | Framer Motion |
| Scroll | n/a (first-person realm); GSAP remains in deps for classic effects |
| Content | Real CV-derived data in `src/data.ts` — nothing invented |
| Audio | Web Audio API, fully procedural, no audio assets |

### Journey phases
`loading → intro → flying → exploring → ending`. Navigation stack with
**back**, **restart**, **history**, **visited**, progress. Region hubs:
`hub · story · skills · projects · experience · contact · archive · ending`.

### Keyboard & accessibility
Keyboard-navigable portals/panels, visible focus, `Esc` closes, `◀/▶`
project stepping, screen-reader labels, dialog semantics, contrast, reduced
motion. **Classic Mode** renders the same content in a conventional layout.
**No-WebGL** fallback. Mobile/touch supported, reduced rendering quality on
lower-powered devices (`detectQuality`), DPR caps, instanced rendering, fog.

### Reduced motion
Skips intro + warp; minimal canvas animation; content + Classic Mode remain;
all CSS animation killed; transitions still complete.

### Performance
Code-split 3D; lazy chunks; shared materials and cached procedural textures;
merged ruin geometry; instancing; controlled particles; frustum culling;
disposal; `requestAnimationFrame`-driven; adaptive quality; paused rendering
when hidden; no external 3D assets; self-hosted fonts; no third-party runtime
requests. The low tier skips shadows and the post-processing composer.

### Audio (muted default)
Ambient supernatural drone + spectral wind, portal activation, energy pulses,
Wraith's Call chimes, interaction sounds, volume + on/off, user-gesture unlock,
browser autoplay compliant, never required for content.

---

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build
npm run preview    # serve dist/ at http://localhost:4173
npm run typecheck
```

## Deployment

```bash
npx vercel deploy --prod   # from portfolio/
```

## Content integrity
All factual content — name, role, location, contacts, socials, résumé,
projects, images, links, skills, services, experience, timeline — comes from
the original portfolio's real data (`src/data.ts`, sourced from the résumé in
the workspace). **No invented projects, skills, achievements, qualifications,
or statistics.** Projects without a real screenshot use clearly labeled
placeholders. Created by **Rajat Sharma**.

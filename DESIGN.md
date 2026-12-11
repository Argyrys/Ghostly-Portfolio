# Portfolio Design System

## Creative direction

**Concept: The Signal Field**

The portfolio is treated as a dark digital observatory. Rajat's work appears as signals, instruments, and transmissions inside an atmospheric field of light. The experience is connected by one visual idea: information emerges from darkness, locks into focus, and leads the visitor deeper.

This direction is intentionally distinct from Harry Potter, fantasy crests, Slytherin branding, and the reference site's theme.

## Visual language

- Dark, cinematic, premium, minimal.
- Light behaves like a signal: glows, streaks, refractions, lens flares, and soft depth.
- Content feels discovered through movement rather than presented like a template.
- Typography is large, restrained, and editorial.
- Interaction is tactile: magnetic buttons, cursor states, tilt, hover light, and smooth section travel.

## Color palette

| Token | Value | Purpose |
|---|---|---|
| Obsidian | `#050711` | Deepest background |
| Carbon | `#0A1020` | Elevated surfaces |
| Fog | `#EAF0FF` | Primary text |
| Mist | `#9AA7C2` | Secondary text |
| Signal Cyan | `#65E0FF` | Primary accent and interactive states |
| Solar Amber | `#F6C66B` | Warm accent and journey markers |
| Iris | `#8D7CFF` | Secondary accent for AI and depth |
| Mint | `#7EE0B8` | Supporting accent |

## Typography

- Display: `Space Grotesk Variable`
- Body: `Inter Variable`
- Fallbacks: `Segoe UI`, `system-ui`, sans-serif
- Display scale uses tight tracking and large optical contrast.
- Body text remains readable with generous line height.

## Animation language

Three repeated motion verbs:

1. **Reveal** — masked lines, staggered words, and content emerging from depth.
2. **Drift** — ambient fields, parallax layers, and pointer-responsive light.
3. **Lock** — magnetic controls, active navigation, cards settling into focus.

Motion hierarchy:

- Micro-interactions: `150–220ms`
- Section reveals: `650–900ms`
- Navigation and modal transitions: `700–1100ms`
- Intro warp: `900ms`

## Interaction system

- Custom cursor on fine-pointer devices only.
- Magnetic CTA buttons and skill chips.
- Floating navigation with animated active state.
- Scroll-triggered reveals and section progress.
- Project cards use pointer tilt and glow.
- Project details open in an immersive modal.
- Internal navigation uses a short warp transition.
- Reduced-motion mode removes warp, cursor, parallax, and continuous animation.

## Content rules

All factual content comes from `cv/rajat-sharma-cv.html`.

- No invented employment history.
- No invented skill percentages.
- No invented awards, metrics, or client work.
- Missing project imagery is marked as a visual placeholder.
- Only existing workspace assets are used for project previews.

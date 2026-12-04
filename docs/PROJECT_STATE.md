# IsleFront — Project State Ledger

**Project**: IsleFront (Real-time territory conquest for YouTube Playables via Playgama)  
**GitHub Remote**: `https://github.com/landsmiles-blip/isle-front.git` (`main`)  
**Active Letter**: `LETTER-D-004` -> Completed with `LETTER-A-004`  
**Tech Stack**: Vite + TypeScript + HTML5 2D Canvas + Procedural Web Audio API (zero runtime dependencies, zero external network calls)

## Milestone Status
- **M1 (Core Vertical Slice)**: `PASS` (`dist/` 32.0 KB, 0 external URLs, 0 errors in `390x844` & `1280x720`)
- **M2 (10-Level Archipelago Campaign)**: `SUPERSEDED` by M3 State.io Deep-Dive Overhaul
- **M3 (Full 15-Minute State.io Deep-Dive Overhaul)**: `PASS` (`dist/` 74,271 bytes, `URL_MATCHES=0`)
- **M4 (First-3s Anti-Bounce, Macro-Continent Silhouettes, Sawtooth Balance, Win Streak & GitHub Push)**: `PASS`
  - `npm run build` (`tsc --noEmit && vite build`): `0` errors
  - `dist/` exact byte size: `79,039` bytes (`77.2 KB`: `index.html` 534 B, CSS 7,901 B, JS 70,604 B)
  - Recursive `https?://` scan across `dist/`: `URL_MATCHES=0`
  - Live Browser QA (`390x844` & `1280x720`): `0` console errors, `0` page errors, `2.83s` Level 1 first capture (`p1` `10` -> adjacent `n1` `4`, drag-ghost hides immediately on drag start), `0.25s` polygon capture ripple, macro-continent background silhouettes (conquered faded Blue + upcoming pale Gray) + `300ms` intro zoom settle + Region Hub full-continent SVG silhouette, sawtooth regional AI regen (`1.00 / 1.12 / 1.25`) + softened Produce Speed (`Lv1=1.00, Lv2=1.15, Lv3=1.30, Lv4=1.40, Lv5=1.50`), Harbor dashed ring / Fortress double-border ring / Citadel golden halo, Win Streak multiplier (`x1.0 -> x1.2 -> x1.5`, verified `+200` -> `+336` -> `+540`, reset to `0` on Defeat with consolation coins preserved).

## Locked M4 Architecture & Parameters
- **Simulation (`src/game/simulation.ts`, `src/game/types.ts`, `src/game/geometry.ts`)**:
  - Fixed timestep: `1/60s`, `UNIT_SPEED = 0.11`, Harbor `1.3x`, Fortress `1.35x` toughness, Citadel `1.25x` regen.
  - 100% drain-to-zero dispatch in 3-wide marching phalanxes (`0.18s`/row, `PHALANX_SPACING = 0.014`), mid-lane 1-for-1 head-on cancellation (`COLLISION_RADIUS = 0.024`).
  - Sawtooth AI Regen: Region 1 (*Arcadia*, Lvls 1–3) = `1.00/s`; Region 2 (*Solaria*, Lvls 4–6) = `1.12/s`; Region 3 (*Veridia*, Lvls 7–10) = `1.25/s`.
  - Softened Player Produce Speed: `1.00/s` (Lv 1), `+0.15/s` (Lv 2–3 -> `1.15/s, 1.30/s`), `+0.10/s` (Lv 4+ -> `1.40/s, 1.50/s...`).
  - Level 1 `< 3s` Hook: Adjacent Neutral `n1` (`4` troops) at `(0.27, 0.52)` vs Player `p1` (`10` troops) at `(0.24, 0.74)` (`2.83s` measured gesture-to-capture).
- **Visuals (`src/render/canvasRenderer.ts`, `src/game/levels.ts`)**:
  - `REGION_CONTINENTS` defines interlocking regional slices behind active sub-maps (conquered `rgba(96, 165, 250, 0.28)`, upcoming `rgba(156, 163, 175, 0.25)`), `300ms` intro zoom-in settle, `0.25s` capture-ripple pulse, animated floating pointer ghost on Level 1 pre-drag.
  - Peripheral tactical rings: Harbor dashed circular outer ring + anchor pip; Fortress double-border outer shield ring + shield pip; Boss Citadel golden halo + crown pip.
- **Win Streak Meta-Loop (`src/game/storage.ts`, `src/ui/hud.ts`, `src/main.ts`)**:
  - `winStreak` persisted in `localStorage` (`islefront_progress_v2`), increments `+1` on Victory, resets to `0` on Defeat.
  - Victory multiplier: Streak 1 = `x1.0`, Streak 2 = `x1.2`, Streak 3+ = `x1.5`; vibrant `STREAK x1.2` / `STREAK x1.5` pill shown exclusively on Victory modal.

## File Map
- `AGENTS.md` — Antigravity Engineer Constitution
- `docs/PROJECT_STATE.md` — Synchronized local project state
- `docs/letters/` — Formal Engineer reply letters (`LETTER-A-003.md`, `LETTER-A-004.md`)
- `index.html` — Viewport shell, `data:,` icon, root mount (`#game-canvas`, `#hud-root`)
- `src/style.css` — `#DCE4EA` full-bleed layout, minimal HUD, Victory streak pill & meta-loop cards
- `src/main.ts` — Boot, fixed-step loop, meta-loop & win streak orchestration, `window.__ISLEFRONT__` QA accessor
- `src/game/types.ts` — Core types, macro-continent slice types, viewport transforms, skin & upgrade definitions
- `src/game/geometry.ts` — Voronoi tessellation, polygon clipping, bounding-box affine mapping & hit-testing
- `src/game/storage.ts` — `localStorage` persistence (`islefront_progress_v2`), regional AI regen, softened speed & streak coin math
- `src/game/simulation.ts` — Slow-motion sim, 100% drain-to-zero dispatch, 3-wide phalanx, mid-lane collisions, capture ripple
- `src/game/ai.ts` — Fair deliberate AI with opening grace & non-dogpiling
- `src/game/levels.ts` — 10 handcrafted interlocking fictional continents + 3 `REGION_CONTINENTS` macro definitions
- `src/input/pointerController.ts` — Mouse + touch drag, chain-drag, polygon + pin hit-testing
- `src/render/canvasRenderer.ts` — Macro-continent background silhouettes, 300ms settle, peripheral pin rings, drag ghost, capture ripple
- `src/audio/soundEngine.ts` — Zero-music ASMR procedural Web Audio SFX
- `src/ui/hud.ts` — Minimal HUD, Region Hub full-continent silhouette SVG & 4-beat meta-loop + streak pill

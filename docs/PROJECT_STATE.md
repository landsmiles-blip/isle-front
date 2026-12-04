# IsleFront — Project State Ledger

**Project**: IsleFront (Real-time territory conquest for YouTube Playables via Playgama)  
**GitHub Repository**: `https://github.com/landsmiles-blip/isle-front.git` (Branch: `main`)  
**Latest Verified M4 Code Commit**: `33bcbd1`  
**NotebookLM Master Memory**: `State.io-Inspired YouTube Playable (Playgama + Antigravity)` (ID: `2cfa98ec-6012-4717-94cd-b0303b7b9df4`)  
**Active Letter**: `LETTER-D-004B` (Machine-Switch Checkpoint — synced with NotebookLM source `14_CHECKPOINT_M4_HANDOFF_FOR_NEW_MACHINE.md`)  
**Tech Stack**: Vite + TypeScript + HTML5 2D Canvas + Procedural Web Audio API (zero runtime dependencies, zero external network calls)

## Complete Milestone Ledger
- **Phase 0 (Setup)**: `PASS` — Director skill + NotebookLM Master Memory + Playgama/YouTube Playables Compliance Spec locked (`00`–`03`).
- **Milestone 1 (`LETTER-D-001` / `LETTER-A-001`)**: `PASS` — Bootable Vite + TypeScript + HTML5 Canvas vertical slice (`dist/` 32.0 KB, 0 external URLs, 0 console errors in `390x844` & `1280x720`).
- **Milestone 2 (`LETTER-D-002`)**: `SUPERSEDED` — 10-level floating-island build; playtested via video (`20261203-0843-43.1574554.mp4`) and overhauled in M3.
- **Milestone 3 (`LETTER-D-003` / `09_LETTER-A-003.md`)**: `PASS` — Slow-motion State.io pacing (`1.0/s` base regen, `4.31s` marches, `100%` drain-to-0 dispatch in 3-wide phalanxes, mid-lane 1-for-1 collisions, 4-beat meta-loop, `AGENTS.md` + `docs/PROJECT_STATE.md`).
- **Milestone 4 (`LETTER-D-004` / `12_LETTER-A-004.md`)**: `PASS` (`33bcbd1`, `dist/` `79,039` bytes / `77.2 KB`, `URL_MATCHES=0`, `0` console/page errors across `390x844` & `1280x720`) — First-3s drag ghost + `0.25s` capture ripple (`2.83s` Level 1 first capture), macro-continent background silhouettes, regional AI regen (`1.00 / 1.12 / 1.25`), softened Produce Speed (`+0.15/s` Lv 2–3, `+0.10/s` Lv 4+), peripheral Harbor dashed / Fortress double-border / Citadel golden halo rings, Win Streak (`x1.0 -> x1.2 -> x1.5`, reset on loss), GitHub repo push (`33bcbd1`).
- **Milestone 4B (`LETTER-D-004B`)**: `PASS` — Machine-switch housekeeping checkpoint (`README.md`, `docs/PROJECT_STATE.md`, clean `git status`, `origin/main` synced, `15_LETTER-A-004B_CHECKPOINT_CONFIRMED.md` uploaded).

## Locked Next Milestone: Milestone 4.5 (`LETTER-D-005`) — "Living World & Real Tension"
Locked from `13_M4_Video_Autopsy_and_Organic_World_Plan.md` and `14_CHECKPOINT_M4_HANDOFF_FOR_NEW_MACHINE.md` (execute BEFORE Playgama SDK):
1. **True Organic Procedural Coastlines + Continuous Full-Viewport Macro-Continent Silhouettes**: Replace rigid geometric polygon silhouettes (octagons, bowties, 3x3 grids) and cutout background slices with organic curved/jagged coastlines (bays, peninsulas, irregular provinces, 10–15 provinces on mid/late maps) where the active region is seamlessly carved out of a giant continuous continent stretching across the sea.
2. **Warmer Pawn-Style Troops + Low-Pass Filtered Woody/Liquid Audio**: Slightly larger, rounded, vibrant faction pawns moving in a lively organic cluster; replace 8-bit chiptune arpeggios with soft low-pass filtered marimba/water-drop plucks.
3. **Real Sawtooth Tension Curve**: Rebalance upgrade cost curve & Region 2–3 / Boss starting armies so Peak & Boss stages genuinely challenge players (~60% win rate instead of 10-for-10 undefeated steamroll), plus bump `UNIT_SPEED` `0.11 -> 0.12` (Antigravity's accepted M4 counter-proposal #1) for guaranteed `<2.5s` Level 1 capture even on slow mobile thumbs.
4. **Full-Screen Continent Hub**: Replace the cramped white popup modal with a spacious full-canvas Continent Conquest hub + `TAP TO PLAY` + 3 bold colorful Upgrade Cards at the bottom.

## Deferred Milestone: Milestone 5 (`LETTER-D-006`) — Playgama Bridge SDK v2 & Sandbox Certification
- Vendor/bundle Playgama Bridge SDK v2 locally inside Vite's bundle (preserving `URL_MATCHES=0` per Antigravity's accepted M4 counter-proposal #2).
- Wire `GameReady`, Pause/Resume, Mute/Unmute, Cloud Save, safe ad checks, and package verified `< 30 MB` ZIP for Playgama Sandbox.

## Locked M4 Architecture & Parameters
- **Simulation (`src/game/simulation.ts`, `src/game/types.ts`, `src/game/geometry.ts`)**:
  - Fixed timestep: `1/60s`, `UNIT_SPEED = 0.11`, Harbor `1.3x`, Fortress `1.35x` toughness, Citadel `1.25x` regen.
  - 100% drain-to-zero dispatch in 3-wide marching phalanxes (`0.18s`/row, `PHALANX_SPACING = 0.014`), mid-lane 1-for-1 head-on cancellation (`COLLISION_RADIUS = 0.024`).
  - Sawtooth AI Regen: Region 1 (*Arcadia*, Lvls 1–3) = `1.00/s`; Region 2 (*Solaria*, Lvls 4–6) = `1.12/s`; Region 3 (*Veridia*, Lvls 7–10) = `1.25/s`.
  - Softened Player Produce Speed: `1.00/s` (Lv 1), `+0.15/s` (Lv 2–3 -> `1.15/s, 1.30/s`), `+0.10/s` (Lv 4+ -> `1.40/s, 1.50/s...`).
- **Win Streak Meta-Loop (`src/game/storage.ts`, `src/ui/hud.ts`, `src/main.ts`)**:
  - `winStreak` persisted in `localStorage` (`islefront_progress_v2`), increments `+1` on Victory, resets to `0` on Defeat.
  - Victory multiplier: Streak 1 = `x1.0`, Streak 2 = `x1.2`, Streak 3+ = `x1.5`; vibrant `STREAK x1.2` / `STREAK x1.5` pill shown exclusively on Victory modal.

## File Map
- `README.md` — Repository overview, quick start, and new-machine handoff pointers
- `AGENTS.md` — Antigravity Engineer Constitution
- `docs/PROJECT_STATE.md` — Synchronized local project state & milestone ledger
- `docs/letters/` — Formal Engineer reply letters (`LETTER-A-003.md`, `LETTER-A-004.md`, `LETTER-A-004B.md`)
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

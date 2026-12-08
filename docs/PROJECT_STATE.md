# IsleFront — Project State Ledger

**Project**: IsleFront (Real-time territory conquest for YouTube Playables via Playgama)  
**GitHub Repository**: `https://github.com/landsmiles-blip/isle-front.git` (Branch: `main`)  
**Latest Verified Code Milestone**: Milestone 4.5 (`LETTER-A-005`) — Living World & Real Tension  
**NotebookLM Master Memory**: `State.io-Inspired YouTube Playable (Playgama + Antigravity)` (ID: `2cfa98ec-6012-4717-94cd-b0303b7b9df4`)  
**Active Letter**: `LETTER-A-005` (Milestone 4.5 Executed & Verified — synced with NotebookLM `13`, `14`, and `16`)  
**Tech Stack**: Vite + TypeScript + HTML5 2D Canvas + Procedural Web Audio API (zero runtime dependencies, zero external network calls)

## Complete Milestone Ledger
- **Phase 0 (Setup)**: `PASS` — Director skill + NotebookLM Master Memory + Playgama/YouTube Playables Compliance Spec locked (`00`–`03`).
- **Milestone 1 (`LETTER-D-001` / `LETTER-A-001`)**: `PASS` — Bootable Vite + TypeScript + HTML5 Canvas vertical slice (`dist/` 32.0 KB, 0 external URLs, 0 console errors in `390x844` & `1280x720`).
- **Milestone 2 (`LETTER-D-002`)**: `SUPERSEDED` — 10-level floating-island build; playtested via video (`20261203-0843-43.1574554.mp4`) and overhauled in M3.
- **Milestone 3 (`LETTER-D-003` / `09_LETTER-A-003.md`)**: `PASS` — Slow-motion State.io pacing (`1.0/s` base regen, `4.31s` marches, `100%` drain-to-0 dispatch in 3-wide phalanxes, mid-lane 1-for-1 collisions, 4-beat meta-loop, `AGENTS.md` + `docs/PROJECT_STATE.md`).
- **Milestone 4 (`LETTER-D-004` / `12_LETTER-A-004.md`)**: `PASS` (`33bcbd1`, `dist/` `79,039` bytes / `77.2 KB`, `URL_MATCHES=0`, `0` console/page errors across `390x844` & `1280x720`) — First-3s drag ghost + `0.25s` capture ripple, macro-continent silhouettes, peripheral Harbor/Fortress/Citadel rings, Win Streak multiplier.
- **Milestone 4B (`LETTER-D-004B` / `15_LETTER-A-004B_CHECKPOINT_CONFIRMED.md`)**: `PASS` — Machine-switch housekeeping checkpoint (`README.md`, `docs/PROJECT_STATE.md`, clean `git status`, `origin/main` synced).
- **Milestone 4.5 (`13_M4_Video_Autopsy_and_Organic_World_Plan.md` / `16_LETTER-A-005.md`)**: `PASS` (`dist/` `87,883` bytes / `85.8 KB`, `URL_MATCHES=0`, `108/108` province geometry audit clean `bad: []`, `firstCaptureSeconds: 2.08s < 2.5s`, `0` console/page errors across `390x844` & `1280x720`) — Organic procedural coastlines (`7–15` provinces) + continuous full-viewport macro-continent silhouettes, warmer rounded bobbing pawn troops + `1150 Hz` low-pass woody/liquid SFX, Sawtooth economy/AI tension rebalance (`UNIT_SPEED = 0.12`, `100 * 2^(lvl-1)` upgrades, `1.00 / 1.15 / 1.30` regional AI regen, `22s` early grace in Regions 2–3), and Full-Screen Continent Hub.

## Locked Next Milestone: Milestone 5 (`LETTER-D-006`) — Playgama Bridge SDK v2 & Sandbox Certification
- Vendor/bundle Playgama Bridge SDK v2 locally inside Vite's bundle (strictly preserving `URL_MATCHES=0` per peer debate & compliance gate, with graceful standalone fallback when `window.bridge` is absent).
- Wire `gameReady`, `gameplayStart` / `gameplayStop`, platform pause/resume, `audio.isAudioEnabled` mute sync, Cloud Save adapter, safe rewarded/interstitial hooks, and package verified `< 30 MB` ZIP for Playgama Sandbox & YouTube Playables certification.

## Locked M4.5 Architecture & Parameters
- **Simulation & Organic Geometry (`src/game/simulation.ts`, `src/game/geometry.ts`, `src/game/levels.ts`, `src/game/types.ts`)**:
  - Fixed timestep: `1/60s`, `UNIT_SPEED = 0.12`, Harbor `1.3x`, Fortress `1.35x` toughness, Citadel `1.25x` regen.
  - 100% drain-to-zero dispatch in 3-wide marching phalanxes (`0.18s`/row, `PHALANX_SPACING = 0.015`), mid-lane 1-for-1 head-on cancellation (`COLLISION_RADIUS = 0.025`).
  - Canonical-edge deterministic organic subdivision (`hashEdgeSigned`, `subdivideOrganicPolygon`, `buildOrganicContinentSlices`, `computeOrganicLevelVoronoi`) across `7–15` provinces (`[7, 8, 9, 10, 11, 12, 11, 13, 14, 15]`) carved seamlessly from continuous region continents (*Arcadia*, *Solaria*, *Veridia*).
  - Warmer rounded bobbing pawns (`TroopUnit.jitterX`, `jitterY`, `bobPhase`) rendered with drop shadow, vibrant faction rim, and top gloss highlight.
- **Sawtooth Economy & AI Tension (`src/game/storage.ts`, `src/game/ai.ts`)**:
  - Upgrade cost: `100 * 2^(lvl-1)` (`100 -> 200 -> 400 -> 800...`).
  - Player Start Units: `10, 12, 14, 16, +1` (`getPlayerStartUnits`).
  - Player Produce Speed: `1.00/s` (Lv 1), `1.15/s` (Lv 2), `1.30/s` (Lv 3), `1.40/s` (Lv 4), `1.50/s` (Lv 5), `+0.08/s` (Lv 6+).
  - Sawtooth AI Regen: Region 1 (*Arcadia*, Lvls 1–3) = `1.00/s`; Region 2 (*Solaria*, Lvls 4–6) = `1.15/s`; Region 3 (*Veridia*, Lvls 7–10) = `1.30/s`.
  - Early-game fairness window: `35s` in Region 1, `22s` in Regions 2–3 (`earlyGameSeconds` param in `AIController.update`), `effectiveDefense + 4` coordinated capture threshold, boosted Region 2–3 & Boss Citadel starting garrisons.
  - Win Streak Meta-Loop: `winStreak` persisted in `localStorage` (`islefront_progress_v2`), `x1.0` (Streak 1) / `x1.2` (Streak 2) / `x1.5` (Streak 3+), resets to `0` on Defeat.
- **Audio (`src/audio/soundEngine.ts`)**:
  - Master `1150 Hz` low-pass `BiquadFilterNode` smoothing warm E4–G5 pentatonic marimba/water-drop sine plucks + soft `115 -> 58 Hz` capture thump.
- **Full-Screen Continent Hub (`src/render/canvasRenderer.ts`, `src/ui/hud.ts`, `src/style.css`, `src/main.ts`)**:
  - Interactive continent overview rendered directly on `#game-canvas` (`renderContinentHub`), hiding gameplay `#hud-top-bar` (`.is-hidden`), framed by a floating top coins/stage/skin pill (`.hub-fs-top`) and bottom `TAP TO PLAY` + 3 color-coded upgrade cards (`.is-blue`, `.is-green`, `.is-amber`).

## File Map
- `README.md` — Repository overview, quick start, and project pointers
- `AGENTS.md` — Antigravity Engineer Constitution
- `docs/PROJECT_STATE.md` — Synchronized local project state & milestone ledger
- `docs/letters/` — Formal Engineer reply letters (`LETTER-A-003.md`, `LETTER-A-004.md`, `LETTER-A-004B.md`, `LETTER-A-005.md`)
- `index.html` — Viewport shell, `data:,` icon, root mount (`#game-canvas`, `#hud-root`)
- `src/style.css` — `#DCE4EA` full-bleed layout, minimal HUD, Full-Screen Continent Hub, Victory streak pill & color-coded upgrade cards
- `src/main.ts` — Boot, fixed-step loop, Full-Screen Hub canvas switching, meta-loop & win streak orchestration, `window.__ISLEFRONT__` QA accessor
- `src/game/types.ts` — Core types, `regionSeed` continent defs, pawn `jitterX`/`jitterY`/`bobPhase`, viewport transforms
- `src/game/geometry.ts` — Canonical-edge organic coastlines (`subdivideOrganicPolygon`, `buildOrganicContinentSlices`, `computeOrganicLevelVoronoi`), affine transforms & hit-testing
- `src/game/storage.ts` — `localStorage` persistence (`islefront_progress_v2`), `100 * 2^(lvl-1)` upgrade math, regional AI regen (`1.00 / 1.15 / 1.30`), Sawtooth speed & streak coin math
- `src/game/simulation.ts` — Slow-motion sim (`UNIT_SPEED = 0.12`), 100% drain-to-zero dispatch, 3-wide phalanx (`PHALANX_SPACING = 0.015`), mid-lane collisions (`COLLISION_RADIUS = 0.025`), capture ripple
- `src/game/ai.ts` — Fair deliberate AI with configurable `earlyGameSeconds` grace (`35s` R1 / `22s` R2–3) & non-dogpiling
- `src/game/levels.ts` — 10 organic levels (`7–15` provinces) carved continuously from 3 `REGION_CONTINENTS` (*Arcadia*, *Solaria*, *Veridia*)
- `src/input/pointerController.ts` — Mouse + touch drag, chain-drag, polygon + pin hit-testing
- `src/render/canvasRenderer.ts` — Continuous organic macro-continent backgrounds, `renderContinentHub`, `300ms` settle, warm rounded bobbing pawns, peripheral pin rings, drag ghost, capture ripple
- `src/audio/soundEngine.ts` — Zero-music `1150 Hz` low-pass filtered woody/liquid procedural Web Audio SFX
- `src/ui/hud.ts` — Minimal HUD, Full-Screen Continent Hub overlay (`is-hub-fullscreen`), 4-beat meta-loop + streak pill

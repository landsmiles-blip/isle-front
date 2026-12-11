# IsleFront — Project State Ledger

**Project**: IsleFront (Real-time territory conquest for YouTube Playables via Playgama)  
**GitHub Repository**: `https://github.com/landsmiles-blip/isle-front.git` (Branch: `main`)  
**Live Playable Build**: `https://landsmiles-blip.github.io/isle-front/` (`gh-pages`)  
**Latest Verified Code Milestone**: Milestone 5 (`LETTER-D-006` / `LETTER-A-006`) — Playgama Bridge SDK v2 Certification, Gift Redesign, Fly-Zoom & Sandbox ZIP  
**Playgama Sandbox Package**: `release/islefront-playgama-rc1.zip` (`142,672` bytes / `139.3 KB`, flat-root `index.html`, `URL_MATCHES=0`)  
**NotebookLM Master Memory**: `State.io-Inspired YouTube Playable (Playgama + Antigravity)` (ID: `2cfa98ec-6012-4717-94cd-b0303b7b9df4`)  
**Active Letter**: `LETTER-A-006` (Milestone 5 Executed & Verified — synced with NotebookLM `18_LETTER-D-006_Playgama_SDK_Gift_Redesign_and_FlyZoom.md` and `19_LETTER-A-006.md`)  
**Tech Stack**: Vite + TypeScript + HTML5 2D Canvas + Procedural Web Audio API + Local `@playgama/bridge@2.5.2` SDK (zero external network calls)

## Complete Milestone Ledger
- **Phase 0 (Setup)**: `PASS` — Director skill + NotebookLM Master Memory + Playgama/YouTube Playables Compliance Spec locked (`00`–`03`).
- **Milestone 1 (`LETTER-D-001` / `LETTER-A-001`)**: `PASS` — Bootable Vite + TypeScript + HTML5 Canvas vertical slice (`dist/` 32.0 KB, 0 external URLs, 0 console errors in `390x844` & `1280x720`).
- **Milestone 2 (`LETTER-D-002`)**: `SUPERSEDED` — 10-level floating-island build; playtested via video (`20261203-0843-43.1574554.mp4`) and overhauled in M3.
- **Milestone 3 (`LETTER-D-003` / `09_LETTER-A-003.md`)**: `PASS` — Slow-motion State.io pacing (`1.0/s` base regen, `4.31s` marches, `100%` drain-to-0 dispatch in 3-wide phalanxes, mid-lane 1-for-1 collisions, 4-beat meta-loop, `AGENTS.md` + `docs/PROJECT_STATE.md`).
- **Milestone 4 (`LETTER-D-004` / `12_LETTER-A-004.md`)**: `PASS` (`33bcbd1`, `dist/` `79,039` bytes / `77.2 KB`, `URL_MATCHES=0`, `0` console/page errors across `390x844` & `1280x720`) — First-3s drag ghost + `0.25s` capture ripple, macro-continent silhouettes, peripheral Harbor/Fortress/Citadel rings, Win Streak multiplier.
- **Milestone 4B (`LETTER-D-004B` / `15_LETTER-A-004B_CHECKPOINT_CONFIRMED.md`)**: `PASS` — Machine-switch housekeeping checkpoint (`README.md`, `docs/PROJECT_STATE.md`, clean `git status`, `origin/main` synced).
- **Milestone 4.5 (`13_M4_Video_Autopsy_and_Organic_World_Plan.md` / `16_LETTER-A-005.md`)**: `PASS` (`b18d642`, `dist/` `87,883` bytes / `85.8 KB`, `URL_MATCHES=0`, `108/108` province geometry audit clean `bad: []`, `firstCaptureSeconds: 2.08s`, `0` console/page errors) — Organic procedural coastlines (`7–15` provinces) + continuous full-viewport macro-continent silhouettes, warmer rounded bobbing pawn troops + `1150 Hz` low-pass woody/liquid SFX, Sawtooth economy/AI tension rebalance, and Full-Screen Continent Hub.
- **Milestone 5 (`18_LETTER-D-006_Playgama_SDK_Gift_Redesign_and_FlyZoom.md` / `19_LETTER-A-006.md`)**: `PASS` (`dist/` `513,451` bytes / `501.4 KB` including local sanitized `@playgama/bridge@2.5.2`, `release/islefront-playgama-rc1.zip` = `142,672` bytes / `139.3 KB`, `URL_MATCHES=0`, `0` external HTTP/HTTPS requests, `0` console/page errors across `390x844` & `1280x720`) — `BridgeAdapter`, redesigned Gift Box (dark skin silhouette tease + gold Scaled War Chest `+1,200` dynamic reward), `450ms` Hub-to-Level cubic ease-out fly-zoom, active-drag dashed sea-bridge arc, and `npm run package:playgama`.

## Locked Next Phase: Playgama Sandbox Upload & YouTube Playables Curation
- Upload `release/islefront-playgama-rc1.zip` (`142,672` B) via Playgama Developer Portal Sandbox (`npm run package:playgama` rebuilds cleanly at any time).
- Monitor Sandbox telemetry (`>= 5:00` avg session graduation target toward `8:00–10:00` YouTube Playables curation).

## Locked M5 Architecture & Parameters
- **Platform Integration (`vite.config.ts`, `public/playgama-bridge-config.json`, `src/platform/bridgeAdapter.ts`)**:
  - `@playgama/bridge@2.5.2` bundled locally into `dist/playgama-bridge.js` (`410,606` B) via Vite plugin; all `44` raw `http(s)://` strings neutralized (`URL_MATCHES=0`) and internal `<script>` loader `R$` guarded against empty strings.
  - `public/playgama-bridge-config.json` sets `{"disableLoadingLogo": true}` to prevent Playgama's 700ms default splash screen from obscuring the instant playable canvas.
  - `BridgeAdapter` wires `initialize()`, `game_ready` (after first canvas render), `gameplay_started` / `gameplay_stopped`, `level_started` / `level_completed` / `level_failed`, `platform.language`, `AUDIO_STATE_CHANGED`, `PAUSE_STATE_CHANGED` / `visibilitychange` / `blur`, cloud `storage.get` / `storage.set` + `localStorage` sync, and YouTube Playables ad guards (`isInterstitialSupported = false`, `isRewardedSupported = false`).
- **Audio & Pause Handling (`src/audio/soundEngine.ts`, `src/main.ts`)**:
  - Split `userMuted` vs `platformMuted` plus `setSuspended(paused)` cleanly calling `AudioContext.suspend()/resume()` without losing player mute preference, while freezing `Simulation.step` and resetting `lastTimestamp` on resume.
- **Gift Box Redesign (`src/ui/hud.ts`, `src/style.css`, `src/game/storage.ts`)**:
  - Locked skins track renders dark `#1E293B` skin silhouette inside `.gift-silhouette-stage` with `?` mystery badge + `"Next Skin at 4/4"`.
  - Post-skin infinite loop renders warm gold/amber War Chest (`getScaledWarChestCoins = Math.max(300, round50(cheapestUpgradeCost * 1.5))`).
- **Camera Fly-Zoom & Active-Drag Sea-Bridge Arc (`src/render/canvasRenderer.ts`)**:
  - `triggerHubFlyZoom(level)` lerps Hub `1.0x` overview to active sub-map playfield viewport over `450ms` cubic ease-out while `.is-hub-exiting` fades Hub DOM out (`180ms`).
  - `drawDragOverlay` draws animated dashed quadratic Bézier sea-lane arcs toward offshore Harbors (`landmassIndex > 0`) strictly while actively dragging (`0` idle clutter).
- **Simulation, Organic Geometry & Economy**:
  - Fixed timestep `1/60s`, `UNIT_SPEED = 0.12`, `PHALANX_SPACING = 0.015`, `COLLISION_RADIUS = 0.025`, `108` organic provinces (`[7, 8, 9, 10, 11, 12, 11, 13, 14, 15]`), regional AI regen `[1.00, 1.15, 1.30]`, `35s`/`22s` early grace, upgrade cost `100 * 2^(lvl-1)`, Win Streak `x1.0 / x1.2 / x1.5`.

## File Map
- `README.md` — Repository overview, quick start, and project pointers
- `AGENTS.md` — Antigravity Engineer Constitution
- `docs/PROJECT_STATE.md` — Synchronized local project state & milestone ledger
- `docs/letters/` — Formal Engineer reply letters (`LETTER-A-003.md` .. `LETTER-A-006.md`)
- `public/playgama-bridge-config.json` — Local Playgama Bridge runtime config (`{"disableLoadingLogo": true}`)
- `scripts/package-playgama.mjs` — Pure Node ZIP packager + `URL_MATCHES=0` + `node --check` verifier (`release/islefront-playgama-rc1.zip`)
- `vite.config.ts` — Local Playgama Bridge Vite plugin + zero-URL sanitizer
- `index.html` — Viewport shell, `data:,` icon, root mount (`#game-canvas`, `#hud-root`)
- `src/platform/bridgeAdapter.ts` — Playgama Bridge SDK v2 adapter with YouTube ad guards, audio/pause events, cloud storage & standalone fallback
- `src/style.css` — `#DCE4EA` full-bleed layout, minimal HUD, Full-Screen Continent Hub fade transition, Gift silhouette & gold War Chest styles
- `src/main.ts` — Async boot, Bridge lifecycle orchestration, pause freeze, fixed-step loop, meta-loop & win streak, `window.__ISLEFRONT__` QA accessor
- `src/game/types.ts` — Core types, `regionSeed` continent defs, pawn `jitterX`/`jitterY`/`bobPhase`, viewport transforms
- `src/game/geometry.ts` — Canonical-edge organic coastlines (`subdivideOrganicPolygon`, `buildOrganicContinentSlices`, `computeOrganicLevelVoronoi`), affine transforms & hit-testing
- `src/game/storage.ts` — `localStorage` + shared cloud save sanitization, `getScaledWarChestCoins`, upgrade/regen/streak math
- `src/game/simulation.ts` — Slow-motion sim (`UNIT_SPEED = 0.12`), 100% drain-to-zero dispatch, 3-wide phalanx, mid-lane collisions, capture ripple
- `src/game/ai.ts` — Fair deliberate AI with configurable `earlyGameSeconds` grace & non-dogpiling
- `src/game/levels.ts` — 10 organic levels (`7–15` provinces) carved continuously from 3 `REGION_CONTINENTS` (*Arcadia*, *Solaria*, *Veridia*)
- `src/input/pointerController.ts` — Mouse + touch drag, chain-drag, polygon + pin hit-testing
- `src/render/canvasRenderer.ts` — Continuous organic macro-continent backgrounds, `renderContinentHub`, `450ms` fly-zoom, active-drag dashed sea-bridge arcs, warm pawns, peripheral rings
- `src/audio/soundEngine.ts` — Zero-music `1150 Hz` low-pass filtered woody/liquid Web Audio SFX with split user/platform mute & suspension
- `src/ui/hud.ts` — Minimal HUD, Full-Screen Continent Hub + fade exit, Gift silhouette tease + gold Scaled War Chest

# IsleFront — Project State Ledger

**Project**: IsleFront (Real-time territory conquest for YouTube Playables via Playgama)  
**GitHub Repository**: `https://github.com/landsmiles-blip/isle-front.git` (Branch: `main`)  
**Live Playable Build**: `https://landsmiles-blip.github.io/isle-front/` (`gh-pages`)  
**Latest Verified Code Milestone**: Milestone 6 (`LETTER-D-007` / `LETTER-A-007`) — Living-Continent Continuity, `LVL X` Pill, Borealis Continent 4, World Tour Tier II+ & Mercy Nudge  
**Playgama Sandbox Package**: `release/islefront-playgama-rc2.zip` (`145,066` bytes / `141.7 KB`, flat-root `index.html`, `URL_MATCHES=0`)  
**NotebookLM Master Memory**: `State.io-Inspired YouTube Playable (Playgama + Antigravity)` (ID: `2cfa98ec-6012-4717-94cd-b0303b7b9df4`)  
**Active Letter**: `LETTER-A-007` (Milestone 6 Executed & Verified — synced with NotebookLM `20_M6_Retention_AntiChurn_and_LETTER-D-007.md` and `21_LETTER-A-007.md`)  
**Tech Stack**: Vite + TypeScript + HTML5 2D Canvas + Procedural Web Audio API + Local `@playgama/bridge@2.5.2` SDK (zero external network calls)

## Complete Milestone Ledger
- **Phase 0 (Setup)**: `PASS` — Director skill + NotebookLM Master Memory + Playgama/YouTube Playables Compliance Spec locked (`00`–`03`).
- **Milestone 1 (`LETTER-D-001` / `LETTER-A-001`)**: `PASS` — Bootable Vite + TypeScript + HTML5 Canvas vertical slice (`dist/` 32.0 KB, 0 external URLs, 0 console errors in `390x844` & `1280x720`).
- **Milestone 2 (`LETTER-D-002`)**: `SUPERSEDED` — 10-level floating-island build; playtested via video (`20261203-0843-43.1574554.mp4`) and overhauled in M3.
- **Milestone 3 (`LETTER-D-003` / `09_LETTER-A-003.md`)**: `PASS` — Slow-motion State.io pacing (`1.0/s` base regen, `4.31s` marches, `100%` drain-to-0 dispatch in 3-wide phalanxes, mid-lane 1-for-1 collisions, 4-beat meta-loop, `AGENTS.md` + `docs/PROJECT_STATE.md`).
- **Milestone 4 (`LETTER-D-004` / `12_LETTER-A-004.md`)**: `PASS` (`33bcbd1`, `dist/` `79,039` bytes / `77.2 KB`, `URL_MATCHES=0`, `0` console/page errors across `390x844` & `1280x720`) — First-3s drag ghost + `0.25s` capture ripple, macro-continent silhouettes, peripheral Harbor/Fortress/Citadel rings, Win Streak multiplier.
- **Milestone 4B (`LETTER-D-004B` / `15_LETTER-A-004B_CHECKPOINT_CONFIRMED.md`)**: `PASS` — Machine-switch housekeeping checkpoint (`README.md`, `docs/PROJECT_STATE.md`, clean `git status`, `origin/main` synced).
- **Milestone 4.5 (`13_M4_Video_Autopsy_and_Organic_World_Plan.md` / `16_LETTER-A-005.md`)**: `PASS` (`b18d642`, `dist/` `87,883` bytes / `85.8 KB`, `URL_MATCHES=0`, `108/108` province geometry audit clean `bad: []`, `firstCaptureSeconds: 2.08s`, `0` console/page errors) — Organic procedural coastlines (`7–15` provinces) + continuous full-viewport macro-continent silhouettes, warmer rounded bobbing pawn troops + `1150 Hz` low-pass woody/liquid SFX, Sawtooth economy/AI tension rebalance, and Full-Screen Continent Hub.
- **Milestone 5 (`18_LETTER-D-006_Playgama_SDK_Gift_Redesign_and_FlyZoom.md` / `19_LETTER-A-006.md`)**: `PASS` (`8612025`, `release/islefront-playgama-rc1.zip` = `142,672` bytes / `139.3 KB`, `URL_MATCHES=0`, `0` external HTTP/HTTPS requests, `0` console/page errors) — Local `@playgama/bridge@2.5.2` `BridgeAdapter`, redesigned Gift Box (dark skin silhouette + gold Scaled War Chest `+1,200`), `450ms` Hub-to-Level fly-zoom, active-drag dashed sea-bridge arc, and `npm run package:playgama`.
- **Milestone 6 (`20_M6_Retention_AntiChurn_and_LETTER-D-007.md` / `21_LETTER-A-007.md`)**: `PASS` (`dist/` `528,468` bytes / `516.1 KB`, `release/islefront-playgama-rc2.zip` = `145,066` bytes / `141.7 KB`, `URL_MATCHES=0`, `0` external requests, `0` console/page errors across `390x844` & `1280x720`, `14/14` levels / `162` provinces clean `bad: []`, `firstCaptureSeconds: 1.88s`) — Minimal `LVL X` pill beneath balance bar, bold `0.52`/`0.45` State.io conquered-Blue / upcoming-Gray continent silhouettes (`PLAYFIELD_DST_BOUNDS` `[0.13..0.87]`) + `550ms` cubic ease-in-out inter-slice camera pan, Continent 4 **Borealis** (`Levels 11–14`, `1.35/s` AI regen), seamless **World Tour Tier II+** (`+10%` AI regen/tier, Hub `T2` suffix), and invisible **Adaptive Mercy Nudge** (`+2.0s` extra AI grace after 2 consecutive same-level defeats, resetting on win).

## Locked Next Phase: Playgama Sandbox Upload & YouTube Playables Curation
- Upload `release/islefront-playgama-rc2.zip` (`145,066` B / `141.7 KB`) via Playgama Developer Portal Sandbox (`npm run package:playgama` rebuilds cleanly at any time).
- Monitor Sandbox telemetry (`>= 5:00` avg session graduation target toward `8:00–10:00` YouTube Playables curation).

## Locked M6 Architecture & Parameters
- **Platform Integration (`vite.config.ts`, `public/playgama-bridge-config.json`, `src/platform/bridgeAdapter.ts`)**:
  - `@playgama/bridge@2.5.2` bundled locally into `dist/playgama-bridge.js` (`410,606` B) via Vite plugin (`URL_MATCHES=0`, `R$` `<script>` loader guarded, `disableLoadingLogo: true`).
  - `BridgeAdapter` awaits `initialize()` (`4000ms` timeout) and guards `isInitialized`/`connected` before touching `platform` or `advertisement` getters (`0` `SDK_NOT_INITIALIZED` errors even under rapid navigation). Wires `game_ready`, `gameplay_started` / `gameplay_stopped`, `level_started` / `level_completed` / `level_failed`, `language`, `AUDIO_STATE_CHANGED`, `PAUSE_STATE_CHANGED` / `visibilitychange` / `blur`, cloud `storage.get` / `storage.set`, and YouTube ad guards (`false`).
- **HUD, Continents & Camera Continuity (`src/ui/hud.ts`, `src/render/canvasRenderer.ts`, `src/game/levels.ts`, `src/game/types.ts`)**:
  - `computeViewport` uses `topPad = Math.max(76, safeH * 0.095)` cleanly accommodating `.hud-level-pill` (`LVL X`, `21px` tall) below `#hud-top-bar` (hidden inside Full-Screen Hub).
  - `PLAYFIELD_DST_BOUNDS = [0.13..0.87]` keeps conquered Blue (`rgba(96, 165, 250, 0.52)`) and upcoming Gray (`rgba(148, 163, 184, 0.45)`) continent slices visible around the active battlefield across both `390x844` and `1280x720`.
  - `triggerHubFlyZoom` (`450ms` cubic ease-out on Hub `TAP TO PLAY`) and `triggerInterSlicePan` (`550ms` cubic ease-in-out on same-continent `CONTINUE`).
  - **4 Continents (`14` Levels, `162` Organic Provinces)**: *Arcadia* (Lvls 1–3, western sweep), *Solaria* (Lvls 4–6, southern-tapered Africa vibe), *Veridia* (Lvls 7–10, eastern sprawl + offshore islands), *Borealis* (Lvls 11–14, northern peninsulas & maritime archipelago, Boss Citadel `50` at Lvl 14).
- **Anti-Churn Economy & Mercy Tuning (`src/game/storage.ts`, `src/game/ai.ts`, `src/game/simulation.ts`, `src/main.ts`)**:
  - Regional base AI regen: Arcadia `1.00/s`, Solaria `1.15/s`, Veridia `1.30/s`, Borealis `1.35/s` — scaled by `1 + (worldTourTier - 1) * 0.1` (`+10%` per tier).
  - After Level 14 victory: `worldTourTier` increments (`+1`), `currentLevel` loops back to `1`, preserving coins, upgrades, skins, giftProgress, and winStreak (`T2+` shown on Hub).
  - Invisible **Adaptive Mercy Nudge**: `consecutiveLossesOnLevel >= 2` on the same level grants `+2.0s` extra AI initial delay on retry; resets to `0` on win.

## File Map
- `README.md` — Repository overview, quick start, and project pointers
- `AGENTS.md` — Antigravity Engineer Constitution
- `docs/PROJECT_STATE.md` — Synchronized local project state & milestone ledger
- `docs/letters/` — Formal Engineer reply letters (`LETTER-A-003.md` .. `LETTER-A-007.md`)
- `public/playgama-bridge-config.json` — Local Playgama Bridge runtime config (`{"disableLoadingLogo": true}`)
- `scripts/package-playgama.mjs` — Pure Node ZIP packager + `URL_MATCHES=0` + `node --check` verifier (`release/islefront-playgama-rc2.zip`)
- `vite.config.ts` — Local Playgama Bridge Vite plugin + zero-URL sanitizer
- `index.html` — Viewport shell, `data:,` icon, root mount (`#game-canvas`, `#hud-root`)
- `src/platform/bridgeAdapter.ts` — Playgama Bridge SDK v2 adapter with YouTube ad guards, audio/pause events, cloud storage & standalone fallback
- `src/style.css` — `#DCE4EA` full-bleed layout, minimal HUD + `.hud-level-pill`, Full-Screen Continent Hub fade transition, Gift silhouette & gold War Chest styles
- `src/main.ts` — Async boot, Bridge lifecycle orchestration, pause freeze, World Tour Tier II+ rollover, Adaptive Mercy grace, camera transition dispatch, `window.__ISLEFRONT__` QA accessor
- `src/game/types.ts` — Core types (`RegionId`, `RegionName`), `regionSeed` continent defs, pawn jitter/bob, safe `topPad` viewport transform
- `src/game/geometry.ts` — Canonical-edge organic coastlines (`subdivideOrganicPolygon`, `buildOrganicContinentSlices`, `computeOrganicLevelVoronoi`), affine transforms & hit-testing
- `src/game/storage.ts` — `localStorage` + shared cloud save sanitization, `worldTourTier`, `consecutiveLossesOnLevel`, `getScaledWarChestCoins`, upgrade/regen/streak math
- `src/game/simulation.ts` — Slow-motion sim (`UNIT_SPEED = 0.12`), 100% drain-to-zero dispatch, 3-wide phalanx, mid-lane collisions, tiered AI regen & Mercy delay pass-through
- `src/game/ai.ts` — Fair deliberate AI with configurable `earlyGameSeconds` & Mercy `extraGraceSeconds`
- `src/game/levels.ts` — 14 organic levels (`162` provinces) carved continuously from 4 `REGION_CONTINENTS` (*Arcadia*, *Solaria*, *Veridia*, *Borealis*) with `[0.13..0.87]` framing margin
- `src/input/pointerController.ts` — Mouse + touch drag, chain-drag, polygon + pin hit-testing
- `src/render/canvasRenderer.ts` — Bold `0.52`/`0.45` living-continent backgrounds, `renderContinentHub`, `450ms` Hub fly-zoom, `550ms` inter-slice camera pan, active-drag dashed sea-bridge arcs, warm pawns, peripheral rings
- `src/audio/soundEngine.ts` — Zero-music `1150 Hz` low-pass filtered woody/liquid Web Audio SFX with split user/platform mute & suspension
- `src/ui/hud.ts` — Minimal HUD + `LVL X` pill, Full-Screen Continent Hub (`T2` tier suffix), Gift silhouette tease + gold Scaled War Chest

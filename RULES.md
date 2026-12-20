# Chess Maxx Rules Book

Single source of truth for the visual language, interaction rules, chess engine architecture, and UX standards of **Chess Maxx**. Keep every new feature and theme aligned with these rules.

---

## 1. Brand & Identity
- **Official name**: `Chess Maxx` (always two `x`s).
- **Wordmark**: `Chess Ma` followed by the inline `<FaintedXX />` vector (two tilted rounded `× ×` eyes with a tiny wavy fainted mouth underneath).
- **Logo mark**: Symmetrical floating 3-point crown cradling a pawn head (`public/logo_chessmaxx.svg` white, `public/logo_chessmaxx_green.svg` green).
  - **Main menu**: White mark centered inside the `72×72` green 3D rounded square badge (`.brand-badge`).
  - **In-game header**: Green mark sitting **freely without a box** beside the `22px` title, sized to match text height (`24×24`).
- **Copy rule**: Never use em dashes (`—`) anywhere in UI copy, tooltips, dialogs, or docs.

## 2. Visual Language & Theme Rules
- **Theme tokens**: All colors, radii, lips, arrow hues, and cursors live exclusively in `src/styles/theme.css` (`[data-theme="duolingo-meadow"]`). New themes must override those tokens rather than hardcoding colors in components.
- **No flat outlined transparent boxes**: Never render full-opacity colored borders around transparent/pastel-tinted rectangles. Use **solid elevated 3D cards** with crisp darker bottom shadow lips (`box-shadow: 0 4px 0 <lip>`).
- **Squircle geometry everywhere**: Board frame, buttons, badges, trays, chess pieces, cursors, arrows, and destination diamonds all use continuous rounded squircle corners rather than harsh sharp spikes or bubbly circles.
- **Clean chrome**: No top navbar or sidebar. The main menu displays the board beside the logo, `Play`, `Vs Player`, `Game Logs`, and `Settings`. The in-game header shows only the logo, `Chess Maxx`, and the `Settings` gear icon.

## 3. Chess Pieces
- **Style**: Duolingo-inspired 3D satin-clay squircle figurines (`src/components/ChessPiece.tsx`).
- **Symmetry of rendering**: White (porcelain-ice) and Black (obsidian-slate) share the exact same thin harmonic outline weight (`2.2px`) with soft top-left highlights. Never put thick bright chalk outlines on Black pieces.
- **Knight**: Clean dot-free silhouette (no eye or nostril dots).

## 4. Board, Trays & Controls
- **Solo mode auto-flip**: Flips immediately after every move (and Undo) so the active side faces the bottom. Every flip replays the last moved piece smoothly **once** (never remount `.app-stage` or `.board-shell` via dynamic `key` props).
- **Fallen piece racks**:
  - Group identical captured pieces into **at most 5 unique slots** (`q`, `r`, `b`, `n`, `p`) with a solid count badge (`2`, `3`, `8`, etc.) so **no scrollbar ever appears**, even if only the King remains.
  - Render each captured piece as a **cracked/broken two-half icon**.
  - Track captures strictly from `chess.history({ verbose: true })`, never from missing-piece diffs.
  - Header shows only `×N` (plus `+N` when leading). No thin energy bar beneath `×N`.
  - Fade the inactive player's tray smoothly (`.pile-turn-inactive`).
- **Minimal turn badge**: Between the two trays, show only a snug `48×48` inverted King square (dark square for White King, white square for Black King; red on Check, green on win, gold on draw). No text label or mini bar. The large status banner appears only on Check or Game Over.
- **Action bar**: Icon-only `Undo`, `Flip`, and Solo-only `Guidance` lightbulb buttons beside compact `New` and solid 3D red `Resign` buttons. Every definitive action (`New`, `Resign`, `Clear` logs, `Reset <Effect>`) uses `<ActionButton confirm={...}>` routed through the centralized `ConfirmProvider` (`src/context/ConfirmContext.tsx`).
- **Main menu utilities**: `Game Logs` (saved locally in `localStorage` under `chess-maxx-game-logs`, max 50 games, showing winner, reason, `×N` scores, and a unified dark 3D summary bar with **Crown**, **Skull**, and **Trophy** icons from `src/components/StatIcons.tsx`) stays on the main menu only. `Settings` (tabs: **`General`** for `Sound`, `Special Effects`, `Move Guidance`; **`Effects`** for per-effect customization, custom text, sliders, and live preview, all saved locally under `chess-maxx-prefs` and `chess-maxx-fx-config-v2`) is available on both the main menu and in-game header.
- **Slanted Bottom-Right Streak Banner**: On the main menu only (`src/components/CornerStreakBadge.tsx`), a slanted horizontal corner banner (`skewX(-18deg)`) auto-expands leftwards and scales cleanly for 1-, 2-, 3-, and 4+ digit streaks. Displays the streak number with its matching icon on the right (**Skull** + reusable per-digit Lottie blood drips in `public/lotties/` for Loss Streak; **Crown** + radiant gold digit for Win Streak), and the opposite counter + **Trophy** best-streak counter cleanly aligned along the bottom strip.

## 5. Chess Engine, Move Grading & Guidance Arrows
- **Single source of truth**: Official open-source **Stockfish 19 Lite WASM** (`public/stockfish-19-lite-single.js` + `.wasm`, GPLv3) running in an isolated Web Worker via standard UCI messaging. Zero hardcoded openings or fabricated move logic.
- **License hygiene**: Keep the Stockfish 19 (GPLv3) attribution link inside `SettingsModal.tsx` and publish a GPLv3 source/license link when hosting publicly.
- **Consistent analysis**:
  - Each position `fen` is analyzed **once** at **depth 11, `MultiPV 5`**, clearing shallower depth lines whenever depth advances and deduplicating strictly by UCI sorted descending by real centipawn score.
  - Both Guidance arrows and move grading read from that exact same cached snapshot. Moves outside the top 5 are scored via `go depth 11 searchmoves <uci>` on the exact same `fenBefore` and depth.
- **5-tier color & escalating dopamine ladder**:
  - `Best` (**Blue** `#1cb0f6`): Heaviest burst (40 sparks, light sweep, blue aurora wash, ascending chord, `BEST MOVE!` stamp).
  - `Excellent` (**Gold** `#f5b400`): Heavy golden burst (26 sparks, gleam, gold wash, chime, `EXCELLENT!` stamp).
  - `Good` (**Green** `#58cc02`): Light pleasant burst (12 sparks, soft emerald pulse, `GOOD` stamp).
  - `Miss` (**Yellow** `#ffe033`): Quick yellow edge flash, gentle shake, `MISS!` stamp (used when missing a forced mate or big win while staying equal/winning).
  - `Blunder` (**Red** `#e6192e`): Full-screen blood-red wash, heavy shake, `BLUNDER!!` stamp, buzzer.
  - `Default`: Completely quiet (no wash, sparks, stamp, or banner).
- **Guidance arrows (Solo mode toggle)**:
  - Vivid non-faded colors: Blue = Best, Gold = Excellent (`1..45cp` loss).
  - Unified tapered shafts (thin tail flaring into wider neck) strictly **beneath** pieces (`z-index: 2`).
  - Seamless borderless rounded squircle arrowheads strictly **above** pieces (`z-index: 9`) with zero contrasting seam line.
  - Filled rounded squircle diamonds with persistent breathing glow strictly on **empty** destination squares (`z-index: 2`), omitted on occupied capture squares.
  - Collinear arrows sharing the same origin square and direction (`dot > 0.985`) automatically split into parallel lanes (`34px` apart) so no shaft pierces another arrowhead or diamond.

## 6. Capture Effects & Sound
- **No lingering ghost pieces**: On capture, clear the old piece immediately and burst 8 radial sparks (`380ms`).
- **Audio**: Hybrid engine (`src/sound.ts`) plays optional MP3s from `public/sounds/` and falls back cleanly to synthesized wood-click foley. Always guard `fetch` checks against `text/html` SPA fallbacks.

## 7. Custom Cursors & Micro-Motion
- Minimal, featherlight `24×24` / `28×28` SVG cursors with zero SVG blur/shadow filters so pointer tracking stays instantaneous and unforced (`public/cursors/`):
  - `default.svg`: Clean dotless rounded-squircle dark-slate arrow with crisp white rim.
  - `pointer.svg`: Clean minimalist white pointing hand (slightly angled `-18°`, slightly shorter finger) with thin `#2b3629` outline.
  - `grab.svg`: Clean open white hand over draggable chess pieces.
  - `grabbing.svg`: Clean closed white hand strictly while dragging chess pieces (buttons keep `pointer` while pressing smoothly downward).
- Use `--ease-smooth` (`cubic-bezier(0.22, 1, 0.36, 1)`) for gentle `-1px` button lifts, soft piece hover lifts (`translateY(-2px) scale(1.035)`), and unforced target dot swells.

## 8. End Screens, Streaks & Modular Seasons
- **Full-screen End Screen (`src/components/EndScreen.tsx`)**: Triggered smoothly on **Resign** or **Checkmate / Draw**, fading smoothly in and waiting for the player to click **`Continue`** (or press `Enter`/`Escape`) before fading back to the main menu. Never auto-teleports away.
  - **`DEFEAT`**: Deep obsidian-crimson backdrop with per-letter **`Nosifer`** red text and reusable Lottie animated blood drips (`public/lotties/blood-drip-*.json` via `src/components/BloodLottie.tsx`) anchored individually under each letter (no horizontal bar line, zero drift). Shown on Resign (`You resigned`).
  - **`VICTORY`**: Deep royal-blue backdrop with rotating golden sunbeams, radiant glow, and rising sparks from the active season palette. Shown as a single clean screen on Solo checkmate.
  - **`DRAW`**: Calm deep warm-slate backdrop with shimmering golden glow.
  - Context-aware quotes come from `src/utils/endQuotes.ts` (reacting to reason, move count, score margin, and streak).
  - Match metrics sit cleanly along the viewport edges (scores top-left, active streak bottom-left, all-time Crown/Skull/Trophy record bottom-right), leaving the center hero pure and uncluttered.
- **Per-Effect Customization (`Settings -> Effects`)**: Players can individually customize all move effects (`Best`, `Excellent`, `Good`, `Miss`, `Blunder`, `Check`, `Checkmate`) and end screens (`Victory`, `Defeat`, `Draw`) using `src/utils/fxConfig.ts` (`chess-maxx-fx-config-v2`) and `src/components/EffectControls.tsx`: custom display text, scale, height, wash intensity, duration, camera shake, spark count/size, blood drip length/speed, victory rays, and fade transitions. Saved locally via **`Save`** (no JSON export needed).
- **End Screen Preview Hamburger**: When previewing `Victory`, `Defeat`, or `Draw` from Settings, controls start collapsed into a compact top-right hamburger icon button so the full-screen animation stays completely unobstructed.
- **Win/Lose Streaks (`src/utils/streaks.ts`)**: Persisted under `chess-maxx-streaks` (`currentWinStreak`, `currentLoseStreak`, `bestWinStreak`, `totalWins`, `totalLosses`, `totalDraws`). Displayed on the diagonal bottom-right main-menu ribbon, `EndScreen`, and `GameLogsModal`.
- **Seasonal Theme Registry (`src/config/seasons.ts`)**: Define future seasonal themes (Christmas, Halloween, etc.) by adding a `[data-theme="<id>"]` token override block in `src/styles/theme.css` and registering a `SeasonConfig` entry with a date `window` (`MM-DD`, year-wrap supported). `applyActiveSeasonTheme()` runs at startup in `src/main.tsx` and automatically resets back to `DEFAULT_SEASON` (`duolingo-meadow`) when a season window ends.

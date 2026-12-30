# Chess Maxx Rules Book

Single source of truth for the visual language, interaction rules, chess engine architecture, and UX standards of **Chess Maxx**. Keep every new feature and theme aligned with these rules.

---

## 1. Brand & Identity
- **Official name**: `Chess Maxx` (always two `x`s).
- **Wordmark**: `Chess Ma` followed by the inline `<FaintedXX />` vector (two tilted rounded `× ×` eyes with a tiny wavy fainted mouth underneath).
- **Logo mark**: Minimal geometric 3-point crown with a floating pawn-head orb above the center peak (`public/logo_chessmaxx.svg`).
  - **Main menu**: White mark centered inside the `72×72` theme-accented rounded square badge (`.brand-badge`), darkened to ink via `filter: brightness(0.08)` on **Manga**.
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
- **Action bar**: Icon-only `Undo`, `Flip`, and Solo-only `Guidance` lightbulb buttons beside compact `New` and solid 3D red `Resign` buttons. Every definitive, destructive, or session-ending action (`New`/`Restart`, `Resign`, `Offer Draw`, `Cancel Room`, `Leave Room`, `Back` inside a PvP room, `Clear` logs, `Clear All Data`, `Reset <Effect>`, unsaved `Skin Lab` close/cancel, and `Sign out`) uses `<ActionButton confirm={...}>` routed through the centralized `ConfirmProvider` (`src/context/ConfirmContext.tsx`). Never wire crucial actions directly to raw `<button onClick>`.
- **Main menu utilities**: `Game Logs` (saved locally in `localStorage` under `chess-maxx-game-logs`, max 50 games, showing winner, reason, `×N` scores, and a unified dark 3D summary bar with **Crown**, **Skull**, and **Trophy** icons from `src/components/StatIcons.tsx`, no count bubble on the button), **`Skin Lab`** (palette icon button, main menu only, `src/components/SkinLabModal.tsx` with `Effects`, `Themes`, and `Sets` tabs; draft-first editing with explicit `Save` and dirty `Cancel` confirmation), and **`Settings`** (`Sound`, `Special Effects`, `Move Guidance` persisted under `chess-maxx-prefs`). Only **`Settings`** appears in the in-game header.
- **Slanted Bottom-Right Streak Banner**: On the main menu only (`src/components/CornerStreakBadge.tsx`), a slanted horizontal corner banner (`skewX(-18deg)`) auto-expands leftwards and scales cleanly for 1-, 2-, 3-, and 4+ digit streaks. Displays the streak number with its matching icon on the right (**Skull** + `Nosifer` digit for Loss Streak; **Crown** + radiant gold digit for Win Streak), and the opposite counter + **Trophy** best-streak counter cleanly aligned along the bottom strip with no horizontal separator line.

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
  - **`DEFEAT`**: Deep obsidian-crimson backdrop with **`Nosifer`** red text using its built-in drips. Shown on Resign (`You resigned`).
  - **`VICTORY`**: Deep royal-blue backdrop with rotating golden sunbeams, radiant glow, and rising sparks from the active season palette. Shown as a single clean screen on Solo checkmate.
  - **`DRAW`**: Calm deep warm-slate backdrop with shimmering golden glow.
  - Context-aware quotes come from `src/utils/endQuotes.ts` (reacting to reason, move count, score margin, and streak).
  - **Unified centered layout** across all three screens: score chips directly above the title, kicker + quote below the title, `Continue` button, and active streak + all-time Crown/Skull/Trophy record grouped cleanly beneath `Continue`.
- **Per-Effect Customization (`Skin Lab -> Effects`)**: Main-menu-only `SkinLabModal` (`src/components/SkinLabModal.tsx` + `src/utils/fxConfig.ts` + `src/components/EffectControls.tsx`). All changes stay in memory as a draft (including live End Screen hamburger preview edits, which return straight back to Skin Lab on `Close Preview`) until the player explicitly clicks **`Save`**. Resetting an effect or discarding unsaved changes prompts confirmation via `<ActionButton>`.
- **End Screen Preview Hamburger**: When previewing `Victory`, `Defeat`, or `Draw` from Settings, controls start collapsed into a compact top-right hamburger icon button so the full-screen animation stays completely unobstructed.
- **Win/Lose Streaks (`src/utils/streaks.ts`)**: Persisted under `chess-maxx-streaks` (`currentWinStreak`, `currentLoseStreak`, `bestWinStreak`, `totalWins`, `totalLosses`, `totalDraws`). Displayed on the diagonal bottom-right main-menu ribbon, `EndScreen`, and `GameLogsModal`.
- **Seasonal Theme Registry (`src/config/seasons.ts`)**: Define future seasonal themes (Christmas, Halloween, etc.) by adding a `[data-theme="<id>"]` token override block in `src/styles/theme.css` and registering a `SeasonConfig` entry with a date `window` (`MM-DD`, year-wrap supported). `applyActiveSeasonTheme()` runs at startup in `src/main.tsx` and automatically resets back to `DEFAULT_SEASON` (`duolingo-meadow`) when a season window ends.

## 9. Living User Preferences (Updated v.1)
- **Single consistent UI font**: Always use the app font (`Nunito`, `var(--font-main)`) everywhere across menus, modals, PvP lobby, player chips, and the `VS` face-off screen. Do not swap to cartoon or condensed fonts on UI chrome (only `Nosifer` stays on the dripping `DEFEAT` headline / loss-streak glyph).
- **Plain simple copy**: Keep all non-dramatic UI copy at **Hemingway grade below 7** with zero jargon and zero em dashes. Keep End Screen dramatic quotes expressive.
- **No floating or cramped UI**: Every element needs comfortable padding, aligned edges, symmetric grids, and full readable names with zero truncation. Never leave curved border slivers clipping inside rounded pills.
- **Build & credits**: Current release tag is `version v.1` (top-left, tucked bottom-left during full-bleed play). Footer credit inside Settings reads `built by joydev`.
- **Streak banner**: Keep the original slanted bottom-right banner with **4 compact hexagons** for the last 4 PvP matches and **no horizontal or vertical separator lines**.
- **Move FX overlays**: Show dramatic overlays **only** for `excellent`, `miss`, `blunder`, `check`, and `checkmate` (no `best` or `good` full-screen overlays). Audio plays strictly for `click`, `game-start`, `excellent`, `blunder`, `victory`, and `defeat`.
- **3D board & shading**: Universal locked orthographic 3D diorama with pure flat 2-band cel-shading (zero sheen or glossy glare), full-bleed `100vw × 100dvh` during active play and end screens so zoom never clips corners. Main menu and PvP lobby preview boards stay strictly isometric, non-zoomable, and slowly auto-rotate in 360° (`0.08 rad/s`, gentle span compensation at `0.84 rad` pitch) until a match starts. Each of the 8 themes mounts unique sculpted 3D side and corner props (`src/three/themeProps.ts`) on solid fused wing pedestals plus matching light perimeter atmospheric effects (`src/three/themeAtmosphere.ts`), disposed cleanly on switch: Classic Sunrise (Knight statues + warm sunlit pollen), Modern Midnight (brushed-steel arch orb sculptures + corner monolith lanterns + sky-blue bokeh), Anime (vermilion Torii Shinto gates + sakura trees + silky curved travelling wind gusts and drifting petals), Manga (white and black sculpted oni masks + subtle monochrome ink flecks and faint wind arcs), Cartoon (googly-eyed bobbing ghosts + floating pastel bubbles), Synth Neon (spinning DJ disco balls + twinkling retro star glints), Iceland Tactics (iron fire braziers + diagonal falling hailstones), Christmas Vibe (fairy-lit tiered trees + 6-point crystalline falling snowflakes).
- **PvP lobby & switcher**: Keep the lobby matching the main menu side-rail aesthetic, with **no Skin Lab icon** and **no Auto-flip toggle** inside the lobby (board theme and piece set switch via `<  Name  >` arrow pills centered below the 3D board; Auto-flip lives in the in-game dock). Place the **Back (`Menu`) button floating outside the card** at top-left (with `version v.1` tucked bottom-left) so the menu stays uncrowded with timers. Enforce player names at **up to 8 characters (`A-Z`, `a-z`, `_`, `*`, `-`, `@` only)**.
- **Default PFPs & HD piece icons**: Offer **10 collectible HD 3D chess avatars** (`public/avatars/*.jpg`) inside Profile alongside custom image upload, and use them as `VS` face-off fallbacks. Replace all 2D line-art piece SVGs inside UI chrome with `<PieceIcon />` (HD vinyl-clay King/Queen PNG cutouts + cached real 3D WebGL snapshots).
- **Calm UI, scrollbars & zoom lock**: Block browser-level trackpad pinch-zoom (`ctrl+wheel` / Safari gesture events) and overscroll bounce everywhere (`overscroll-behavior: none`), keeping zoom strictly inside active gameplay boards. Use global ultra-thin (`4px`), low-opacity, theme-matched scrollbars everywhere. Never draw loud colored border outlines or colored bottom/side lips around selected/active cards or buttons: use soft tonal surface shifts, clean solid fills (`--on-*` contrast ink), or subtle checkmarks with soft ambient shadows instead.
- **Victory & Brawl end screens**: `VICTORY` uses a dark midnight-navy and champagne-gold stage with dotted matrix, breathing golden halo rings, floating crown emblem, golden flare divider, and rising gold dust motes (no diagonal circus rays or square confetti). Every Brawl run (including Resign, clearing score without overwriting best) triggers the End Screen, backed by the refreshed quote base (`src/utils/endQuotes.ts`).
- **One-time PvP room codes**: Every 6-letter room code works once only. As soon as a guest joins, the code cannot be reused. As soon as either player exits (Cancel, New Game, Menu, route change, reload, or tab close), the room permanently expires (`connected: false`, `status: 'finished'`), rematch disables with `Code Expired`, `?room=` clears from the URL, and any attempt to join again is blocked.
- **PvP `VS` face-off screen**: Same fixed charcoal/cyan/orange look across all 8 themes, with home-screen dotted matrix and circular ring accents, tapered cyan lightning bolts getting thinner toward the center, an animated multi-tongue flame with embers, `Nunito` text, circular top-corner avatars, and an aligned 3-column player/VS grid.
- **PvP end screen**: Show the **exact final 3D board** full-bleed behind the translucent `EndScreen`, displaying **Victor**, **Moves**, **Time**, and solid 3D elevated **Rematch**, **New Game**, and **Menu** buttons.
- **Google Auth & profiles**: Backed by Supabase (`chess-maxx` project, `public.profiles` + `avatars` bucket scoped per user folder). Support display name, avatar upload/Google photo, unique `@handle`, and synced streak stats.

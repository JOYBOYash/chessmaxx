# Chess Maxx Agent Instructions

Always read `RULES.md` before changing UI, copy, gameplay, or 3D assets. Keep `RULES.md` updated whenever user preferences change.

## Non-Negotiable Rules
1. **Confirmation system everywhere**: Every crucial, destructive, or session-ending action MUST use `<ActionButton confirm={...}>` (`src/components/ActionButton.tsx`) or `useConfirm()` (`src/context/ConfirmContext.tsx`). Never call these directly from a raw `<button onClick>`:
   - `Sign out`
   - `Resign` / `New` / `Restart` run or match
   - `Offer Draw`, `Cancel Room`, `Leave Room`, or `Back` while inside a PvP room
   - `Clear` logs, `Clear All Data`
   - `Reset <Effect>`, closing/canceling dirty `Skin Lab`
   - Reload/navigation out of an active game
2. **Copy & typography**: Zero em dashes anywhere. Keep non-dramatic UI copy at Hemingway grade below 7. Use `Nunito` (`var(--font-main)`) everywhere on menus, modals, PvP, and `VS` (`Nosifer` only on dripping `DEFEAT`/loss streak glyph; `Bangers` only on `ScreenFX` stamps).
3. **Calm UI & browser locks**: No loud colored border outlines or bottom/side lips on selected/active cards or buttons. Keep global `4px` low-opacity theme-matched scrollbars and trackpad pinch-zoom/overscroll locks outside active gameplay boards.
4. **3D board & themes**: Keep all 8 themes' side props solidly grounded on fused stone wing pedestals (`src/three/themeProps.ts`) and keep atmospheric particles and wind ribbons strictly outside the board footprint (`src/three/themeAtmosphere.ts`) appearing only fleetingly.
5. **Mode invariants**: One-time PvP room codes expire as soon as either player leaves. Brawl never affects the main Win/Loss streak counter.
6. **Build & Git**: Never stage `.env.local` or stale tracked `dist/index.html` unless explicitly requested. Verify changes with `node ./node_modules/typescript/bin/tsc --noEmit` and `node ./node_modules/vite/bin/vite.js build`.
7. **Mobile & low-end perf**: Keep `src/three/deviceTier.ts` driving DPR, shadow size, FPS cap, and Stockfish depth; keep `shadowMap.autoUpdate = false`, no unused `RoomEnvironment`/`PMREMGenerator`, shared indicator/spark geometries, and no `backdrop-filter: blur` over WebGL on mobile/coarse-pointer devices.

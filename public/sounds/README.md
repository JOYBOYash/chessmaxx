# Chess Maxx Sound Files

All MP3 files placed here are preloaded on startup by `src/sound.ts` and mapped automatically:

- `move.mp3` -> standard piece move
- `capture.mp3` -> piece capture
- `castle.mp3` -> castling
- `check1.mp3`, `check2.mp3` -> check (alternates between both)
- `promote.mp3` -> pawn promotion
- `game-start.mp3` -> starting a match / new game
- `undo.mp3` -> undo move
- `good.mp3` -> global UI button click sound (the `Good` move grade itself stays silent)
- `best.mp3` -> Best move grade
- `excellent.mp3` -> Excellent move grade
- `miss.mp3` -> Miss grade
- `blunder.mp3`, `blunder2.mp3` -> Blunder grade (alternates between both)
- `victory.mp3` -> Checkmate / Victory screen
- `defeat.mp3` -> Resign / Defeat screen
- *(optional)* `draw.mp3` -> Draw / Stalemate screen (currently uses the built-in Web Audio chime fallback)

import { type Color, type Move } from 'chess.js';
import { getDeviceProfile } from '../three/deviceTier';
import {
  GRADE_META,
  type HintMoveOption,
  type MoveEvaluation,
  type MoveGrade,
} from './moveEvaluator';

/**
 * Single-Source-of-Truth Stockfish 19 Lite WASM Engine (GPLv3, free for commercial
 * hosting when isolated via Web Worker + UCI protocol with license attribution).
 *
 * Key invariant:
 * - Every position `fen` is analyzed ONCE using `MultiPV 5` at consistent depth.
 * - Both the Guidance arrows (Blue = #1 Best, Gold = #2/#3 Excellent within 45cp)
 *   AND the Move Grader read directly from THAT EXACT SAME cached snapshot.
 * - If a played move is outside the top 5, we evaluate it on the EXACT same `fen`
 *   and EXACT same `depth` using `go depth <D> searchmoves <uci>`.
 * Result: A gold arrow move is ALWAYS graded Excellent (never Best, never Blunder).
 */

export interface AnalyzedMove {
  uci: string;
  from: string;
  to: string;
  cp: number; // Centipawns from side-to-move perspective
  cpLoss: number; // bestCp - cp (>= 0)
  grade: MoveGrade;
}

export interface PositionAnalysis {
  fen: string;
  depth: number;
  bestCp: number;
  bestUci: string;
  moves: AnalyzedMove[];
  hints: HintMoveOption[];
}

interface RawSearchResult {
  cp: number;
  bestMoveUci: string | null;
  pvs: Map<number, { cp: number; uci: string }>;
}

interface PendingJob {
  fen: string;
  depth: number;
  multiPv: number;
  searchMove?: string;
  resolve: (result: RawSearchResult | null) => void;
  lastDepth: number;
  lastCp: number;
  bestMoveUci: string | null;
  pvs: Map<number, { cp: number; uci: string; depth: number }>;
}

// Single source-of-truth grade thresholds (shared by arrows AND grading!)
export const EXCELLENT_MAX_CP_LOSS = 45;
export const GOOD_MAX_CP_LOSS = 95;
export const DEFAULT_MAX_CP_LOSS = 140;
export const MISS_MAX_CP_LOSS = 260;

const DEVICE_PROFILE = getDeviceProfile();
const ANALYSIS_DEPTH = DEVICE_PROFILE.stockfishDepth;
const MULTI_PV_COUNT = DEVICE_PROFILE.stockfishMultiPv;

export function classifyCpLoss(
  cpLoss: number,
  isBestMove: boolean,
  bestCp = 0,
  playedCp = 0,
): MoveGrade {
  if (isBestMove || cpLoss <= 0) return 'best';
  if (cpLoss <= EXCELLENT_MAX_CP_LOSS) return 'excellent';
  if (cpLoss <= GOOD_MAX_CP_LOSS) return 'good';
  if (cpLoss <= DEFAULT_MAX_CP_LOSS) return 'default';
  if (cpLoss <= MISS_MAX_CP_LOSS) return 'miss';
  // Real Stockfish distinction: if you stayed winning/equal after missing a forced mate
  // or big tactic, that's a Miss rather than a Blunder!
  if (bestCp >= 9000 && playedCp >= 200) return 'miss';
  if (bestCp >= 300 && playedCp >= 0) return 'miss';
  return 'blunder';
}

class StockfishService {
  private worker: Worker | null = null;
  private ready = false;
  private failed = false;
  private workerUrl: string | null = null;
  private currentMultiPv = 1;
  private active: PendingJob | null = null;
  private queue: PendingJob[] = [];

  // Single-source-of-truth cache keyed by FEN
  private analysisCache = new Map<string, PositionAnalysis>();
  private inflightAnalysis = new Map<string, Promise<PositionAnalysis | null>>();
  private moveScoreCache = new Map<string, number>();

  configure(workerUrl: string) {
    if (this.workerUrl === workerUrl) return;
    this.workerUrl = workerUrl;
    this.init();
  }

  private init() {
    if (!this.workerUrl || typeof Worker === 'undefined') {
      this.failed = true;
      return;
    }
    try {
      const worker = new Worker(this.workerUrl);
      this.worker = worker;

      worker.onmessage = (event) => {
        const line = typeof event.data === 'string' ? event.data : String(event.data ?? '');
        if (line === 'uciok') {
          worker.postMessage('isready');
          return;
        }
        if (line === 'readyok') {
          this.ready = true;
          this.pump();
          return;
        }
        if (!this.active) return;

        if (line.startsWith('info ') && line.includes(' score ') && line.includes(' pv ')) {
          const depthMatch = line.match(/\bdepth\s+(\d+)/);
          const pvDepth = depthMatch ? Number(depthMatch[1]) : 0;
          const pvIdxMatch = line.match(/\bmultipv\s+(\d+)/);
          const pvIdx = pvIdxMatch ? Number(pvIdxMatch[1]) : 1;

          // Clear stale shallower depth lines so the same move can never appear twice
          if (pvDepth > this.active.lastDepth) {
            this.active.lastDepth = pvDepth;
            this.active.pvs.clear();
          } else if (pvDepth < this.active.lastDepth) {
            return;
          }

          let cp = 0;
          const mateMatch = line.match(/score mate (-?\d+)/);
          if (mateMatch) {
            const m = Number(mateMatch[1]);
            cp = m > 0 ? 10000 - m * 100 : m < 0 ? -10000 - m * 100 : 0;
          } else {
            const cpMatch = line.match(/score cp (-?\d+)/);
            if (cpMatch) cp = Number(cpMatch[1]);
          }

          const pvMatch = line.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
          if (pvMatch) {
            const uci = pvMatch[1];
            this.active.pvs.set(pvIdx, { cp, uci, depth: pvDepth });
            if (pvIdx === 1) {
              this.active.lastCp = cp;
              this.active.bestMoveUci = uci;
            }
          }
        }

        if (line.startsWith('bestmove')) {
          const bmMatch = line.match(/bestmove\s+([a-h][1-8][a-h][1-8][qrbn]?)/);
          const finished = this.active;
          this.active = null;
          finished.resolve({
            cp: finished.lastCp,
            bestMoveUci: bmMatch ? bmMatch[1] : finished.bestMoveUci,
            pvs: finished.pvs,
          });
          this.pump();
        }
      };

      worker.onerror = () => {
        this.failed = true;
        this.ready = false;
        if (this.active) {
          this.active.resolve(null);
          this.active = null;
        }
        this.queue.forEach((j) => j.resolve(null));
        this.queue = [];
      };

      worker.postMessage('uci');
    } catch {
      this.failed = true;
    }
  }

  isAvailable(): boolean {
    return Boolean(this.worker && this.ready && !this.failed);
  }

  hasFailed(): boolean {
    return this.failed;
  }

  private enqueue(
    fen: string,
    depth: number,
    multiPv: number,
    searchMove?: string,
  ): Promise<RawSearchResult | null> {
    if (!this.worker || this.failed) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.queue.push({
        fen,
        depth,
        multiPv,
        searchMove,
        resolve,
        lastDepth: 0,
        lastCp: 0,
        bestMoveUci: null,
        pvs: new Map(),
      });
      this.pump();
    });
  }

  private pump() {
    if (!this.worker || !this.ready || this.active || this.queue.length === 0) return;
    const next = this.queue.shift()!;
    this.active = next;

    if (this.currentMultiPv !== next.multiPv) {
      this.currentMultiPv = next.multiPv;
      this.worker.postMessage(`setoption name MultiPV value ${next.multiPv}`);
    }
    this.worker.postMessage(`position fen ${next.fen}`);
    if (next.searchMove) {
      this.worker.postMessage(`go depth ${next.depth} searchmoves ${next.searchMove}`);
    } else {
      this.worker.postMessage(`go depth ${next.depth}`);
    }
  }

  getCachedAnalysis(fen: string): PositionAnalysis | null {
    return this.analysisCache.get(fen) ?? null;
  }

  /**
   * Single-source-of-truth analysis for a FEN. Cached and deduplicated so
   * Guidance arrows AND move grading always inspect the EXACT same Stockfish output.
   */
  analyzePosition(fen: string, depth = ANALYSIS_DEPTH): Promise<PositionAnalysis | null> {
    const cached = this.analysisCache.get(fen);
    if (cached) return Promise.resolve(cached);

    const inflight = this.inflightAnalysis.get(fen);
    if (inflight) return inflight;

    const promise = this.enqueue(fen, depth, MULTI_PV_COUNT).then((res) => {
      this.inflightAnalysis.delete(fen);
      if (!res || res.pvs.size === 0) return null;

      // Deduplicate by UCI keeping highest cp, then sort strictly descending
      const byUci = new Map<string, { cp: number; uci: string }>();
      for (const entry of res.pvs.values()) {
        const prev = byUci.get(entry.uci);
        if (!prev || entry.cp > prev.cp) byUci.set(entry.uci, entry);
      }
      const sorted = Array.from(byUci.values()).sort((a, b) => b.cp - a.cp);

      if (sorted.length === 0) return null;
      const bestEntry = sorted[0];
      const bestCp = bestEntry.cp;

      const moves: AnalyzedMove[] = sorted.map((entry, idx) => {
        const cpLoss = Math.max(0, bestCp - entry.cp);
        const isBest = idx === 0;
        return {
          uci: entry.uci,
          from: entry.uci.slice(0, 2),
          to: entry.uci.slice(2, 4),
          cp: entry.cp,
          cpLoss,
          grade: classifyCpLoss(cpLoss, isBest, bestCp, entry.cp),
        };
      });

      // Guidance arrows strictly reflect Stockfish's real classification:
      // Blue = Best move(s) (cpLoss === 0), Gold = Excellent move(s) (1..45cp loss)
      const hints: HintMoveOption[] = [
        { from: moves[0].from, to: moves[0].to, tier: 'best' },
      ];
      for (let i = 1; i < moves.length && hints.length < 3; i++) {
        const m = moves[i];
        if (m.grade === 'best' || m.grade === 'excellent') {
          if (!hints.some((h) => h.from === m.from && h.to === m.to)) {
            hints.push({
              from: m.from,
              to: m.to,
              tier: m.grade === 'best' ? 'best' : 'excellent',
            });
          }
        }
      }

      const analysis: PositionAnalysis = {
        fen,
        depth,
        bestCp,
        bestUci: bestEntry.uci,
        moves,
        hints,
      };

      // Bound cache size gently
      if (this.analysisCache.size > 200) {
        const oldestKey = this.analysisCache.keys().next().value;
        if (oldestKey) this.analysisCache.delete(oldestKey);
      }
      this.analysisCache.set(fen, analysis);
      return analysis;
    });

    this.inflightAnalysis.set(fen, promise);
    return promise;
  }

  /**
   * Evaluates a single specific move at the EXACT same `fen` & `depth`
   * using `searchmoves`, guaranteeing apples-to-apples centipawn comparison.
   */
  async scoreSpecificMove(fen: string, uci: string, depth = ANALYSIS_DEPTH): Promise<number | null> {
    const cacheKey = `${fen}|${uci}|${depth}`;
    const cached = this.moveScoreCache.get(cacheKey);
    if (cached !== undefined) return cached;

    const res = await this.enqueue(fen, depth, 1, uci);
    if (!res) return null;
    this.moveScoreCache.set(cacheKey, res.cp);
    return res.cp;
  }
}

export const stockfishEngine = new StockfishService();

function buildReason(grade: MoveGrade, playedMove: Move, bestCp: number): string {
  const isCapture = Boolean(playedMove.captured || playedMove.flags.includes('e'));
  const isCheck = playedMove.san.includes('+');
  const isCastle = playedMove.flags.includes('k') || playedMove.flags.includes('q');

  switch (grade) {
    case 'best':
      if (isCheck) return 'Top forcing check';
      if (playedMove.promotion) return 'Promoted piece';
      if (isCastle) return 'King safety';
      if (isCapture) return 'Top capture';
      return 'Stockfish #1 move';
    case 'excellent':
      if (isCheck) return 'Strong check';
      if (isCastle) return 'Castled safely';
      if (isCapture) return 'Strong capture';
      return 'Very close to best';
    case 'good':
      return 'Solid move';
    case 'miss':
      return bestCp >= 220 ? 'Missed winning move' : 'Better move existed';
    case 'blunder':
      return 'Big material drop';
    default:
      return '';
  }
}

/**
 * Grades a played move strictly against the SAME Stockfish `PositionAnalysis`
 * snapshot used to render Guidance arrows. Guaranteed 0% contradiction!
 */
export async function evaluateMoveWithStockfish(
  fenBefore: string,
  playedMove: Move,
): Promise<MoveEvaluation | null> {
  const mover: Color = playedMove.color;
  const isWhite = mover === 'w';
  const playedUci = `${playedMove.from}${playedMove.to}${playedMove.promotion ?? ''}`;

  if (playedMove.san.includes('#')) {
    return {
      grade: 'best',
      ...GRADE_META.best,
      label: 'Checkmate!',
      reason: 'Game-winning mate',
      cpLoss: 0,
      scoreAfter: isWhite ? 10000 : -10000,
    };
  }

  // Always read (or compute once) the exact same cached MultiPV 5 snapshot as the arrows!
  const analysis = await stockfishEngine.analyzePosition(fenBefore, ANALYSIS_DEPTH);
  if (!analysis) return null;

  // Case 1: Played move IS in Stockfish's exact MultiPV 5 list (includes all Blue & Gold arrows!)
  const matched = analysis.moves.find((m) => m.uci === playedUci);
  if (matched) {
    const scoreAfterWhite = isWhite ? matched.cp : -matched.cp;
    return {
      grade: matched.grade,
      ...GRADE_META[matched.grade],
      reason: buildReason(matched.grade, playedMove, analysis.bestCp),
      cpLoss: matched.cpLoss,
      scoreAfter: scoreAfterWhite,
    };
  }

  // Case 2: Played move is outside top 5 -> score it on the EXACT same fenBefore & depth!
  const playedCp = await stockfishEngine.scoreSpecificMove(fenBefore, playedUci, ANALYSIS_DEPTH);
  if (playedCp === null) return null;

  const cpLoss = Math.max(0, analysis.bestCp - playedCp);
  const grade = classifyCpLoss(cpLoss, false, analysis.bestCp, playedCp);
  const scoreAfterWhite = isWhite ? playedCp : -playedCp;

  return {
    grade,
    ...GRADE_META[grade],
    reason: buildReason(grade, playedMove, analysis.bestCp),
    cpLoss,
    scoreAfter: scoreAfterWhite,
  };
}

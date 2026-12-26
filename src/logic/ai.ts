/** ذكاء الكمبيوتر: التقييم والبحث (minimax مع قص ألفا-بيتا) */
import type { ChessLike, Move, PieceType } from "./types";

export const PIECE_VALUES: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export interface AIContext {
  /** اللوحة الحالية (تتغير مع كل مباراة، لذلك تُقرأ عبر دالة) */
  chess(): ChessLike;
  /** مربع الجندي المنتظر في النمط السحري، وإلا null */
  waitingSquare(): string | null | undefined;
  /** هل ما زالت المباراة التي بدأ فيها البحث مستمرة؟ */
  inGame(): boolean;
}

const MATE = 1e5;
const SLICE_MS = 10;

/** ترتيب الأسر أولاً يجعل قص ألفا-بيتا أسرع */
const captureFirst = (x: string, y: string): number =>
  (y.indexOf("x") >= 0 ? 1 : 0) - (x.indexOf("x") >= 0 ? 1 : 0);

export function createAI(ctx: AIContext) {
  function evaluateBoard(): number {
    let score = 0;
    for (const row of ctx.chess().board()) {
      for (const piece of row) {
        if (!piece) continue;
        const value = PIECE_VALUES[piece.type] || 0;
        score += piece.color === "w" ? value : -value;
      }
    }
    return score;
  }

  function legalMoves(): Move[] {
    const moves = ctx.chess().moves({ verbose: true });
    const waiting = ctx.waitingSquare();
    return waiting ? moves.filter((m) => m.from !== waiting) : moves;
  }

  function minimax(depth: number, alpha: number, beta: number, maximizing: boolean): number {
    const chess = ctx.chess();
    if (chess.isCheckmate()) return chess.turn() === "w" ? -MATE : MATE;
    if (chess.isDraw()) return 0;
    if (depth === 0) return evaluateBoard();

    const moves = legalMoves().map((m) => m.san);
    if (moves.length > 2) moves.sort(captureFirst);

    let best = maximizing ? -Infinity : Infinity;
    for (const move of moves) {
      chess.move(move);
      let score: number;
      try {
        score = minimax(depth - 1, alpha, beta, !maximizing);
      } finally {
        chess.undo();
      }
      if (maximizing) {
        best = Math.max(best, score);
        alpha = Math.max(alpha, score);
      } else {
        best = Math.min(best, score);
        beta = Math.min(beta, score);
      }
      if (beta <= alpha) break;
    }
    return best;
  }

  function scoreMove(move: Move, depth: number, isWhite: boolean, bestScore: number): number {
    const chess = ctx.chess();
    chess.move(move);
    try {
      return isWhite
        ? minimax(depth - 1, bestScore, Infinity, false)
        : minimax(depth - 1, -Infinity, bestScore, true);
    } finally {
      chess.undo();
    }
  }

  function findBestMove(depth: number): Move | null {
    const moves = legalMoves();
    if (!moves.length) return null;
    const isWhite = ctx.chess().turn() === "w";
    let bestMove = moves[0]!;
    let bestScore = isWhite ? -Infinity : Infinity;
    for (const move of moves) {
      const score = scoreMove(move, depth, isWhite, bestScore);
      if (isWhite ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }

  /**
   * نفس البحث لكن على دفعات حتى لا تتجمد الواجهة.
   * النتيجة: null لا توجد حركة، undefined أُلغي البحث (تغيرت اللوحة).
   */
  function findBestMoveAsync(depth: number): Promise<Move | null | undefined> {
    return new Promise((resolve) => {
      const moves = legalMoves();
      if (!moves.length) {
        resolve(null);
        return;
      }
      const startFen = ctx.chess().fen();
      const isWhite = ctx.chess().turn() === "w";
      let bestMove = moves[0]!;
      let bestScore = isWhite ? -Infinity : Infinity;
      let i = 0;
      const step = (): void => {
        if (!ctx.inGame() || !ctx.chess() || ctx.chess().fen() !== startFen) {
          resolve(undefined);
          return;
        }
        const t0 = performance.now();
        try {
          while (i < moves.length) {
            const move = moves[i++]!;
            const score = scoreMove(move, depth, isWhite, bestScore);
            if (isWhite ? score > bestScore : score < bestScore) {
              bestScore = score;
              bestMove = move;
            }
            if (performance.now() - t0 > SLICE_MS) break;
          }
        } catch (error) {
          console.error("AI search error:", error);
          resolve(bestMove);
          return;
        }
        if (i >= moves.length) resolve(bestMove);
        else setTimeout(step, 0);
      };
      step();
    });
  }

  /** المستوى المتوسط: يأسر أثمن قطعة ممكنة */
  function findGreedyMove(): Move | null {
    const value = (m: Move): number => (m.captured ? PIECE_VALUES[m.captured] : 0);
    return legalMoves().sort((a, b) => value(b) - value(a))[0] ?? null;
  }

  return { legalMoves, evaluateBoard, minimax, findBestMove, findBestMoveAsync, findGreedyMove };
}

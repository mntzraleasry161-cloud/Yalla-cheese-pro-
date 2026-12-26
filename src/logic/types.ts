export type Color = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
export interface Piece { color: Color; type: PieceType; }

export interface Move {
  from: string;
  to: string;
  san: string;
  flags: string;
  captured?: PieceType;
  promotion?: PieceType;
}

/** الجزء الذي نستعمله من chess.js */
export interface ChessLike {
  board(): (Piece | null)[][];
  moves(options: { verbose: true }): Move[];
  move(move: Move | string): unknown;
  undo(): unknown;
  turn(): Color;
  fen(): string;
  isCheckmate(): boolean;
  isDraw(): boolean;
}

export interface MagicState {
  waitingPawns?: Partial<Record<Color, string | null>>;
  promotedPieces?: Partial<Record<Color, Partial<Record<PieceType, number>>>>;
}

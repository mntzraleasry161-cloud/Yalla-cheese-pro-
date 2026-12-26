/** إحصاءات اللاعب عند نهاية المباريات */
import type { Color, PieceType, Piece } from "./types";
import type { Result } from "./levels";

export interface OnlineStats {
  seen?: string[];
  day?: string;
  today?: Record<string, number>;
  longGames?: number;
  wins?: number;
  streak?: number;
  best?: number;
  blackWins?: number;
  quickWins?: number;
  noQueenWins?: number;
  beaten?: string[];
  rivals?: number;
}

export interface PlayerStats {
  trophies?: number;
  gamesPlayed?: number;
  gamesWon?: number;
  gamesLost?: number;
  gamesDrawn?: number;
  currentWinStreak?: number;
  bestWinStreak?: number;
  achWins?: number;
  achStreak?: number;
  achBestStreak?: number;
  missionDate?: string;
  missionProgress?: Record<string, number>;
  claimedMissions?: string[];
  onlineStats?: OnlineStats;
}

/** مهام اليوم تُصفَّر مع بداية يوم جديد */
export function refreshMissionDay(p: PlayerStats, today: string): void {
  if (p.missionDate === today) return;
  p.missionDate = today;
  p.missionProgress = { games: 0, wins: 0, moves: 0 };
  p.claimedMissions = [];
}

/** إنجازات اللعب ضد الكمبيوتر (المتوسط والصعب فقط) */
export function trackAiAchievement(p: PlayerStats, result: Result, difficulty: string | undefined): void {
  if (difficulty !== "medium" && difficulty !== "hard") return;
  if (result === "win") {
    p.achWins = (p.achWins || 0) + 1;
    p.achStreak = (p.achStreak || 0) + 1;
    p.achBestStreak = Math.max(p.achBestStreak || 0, p.achStreak);
  } else p.achStreak = 0;
}

/** تحديث سجل المباريات بعد مباراة ضد الكمبيوتر */
export function recordAiGame(p: PlayerStats, result: Result): void {
  if (result === "win") {
    p.gamesWon = (p.gamesWon || 0) + 1;
    p.currentWinStreak = (p.currentWinStreak || 0) + 1;
    p.bestWinStreak = Math.max(p.bestWinStreak || 0, p.currentWinStreak);
    p.missionProgress!.wins = (p.missionProgress!.wins || 0) + 1;
  } else if (result === "loss") {
    p.gamesLost = (p.gamesLost || 0) + 1;
    p.currentWinStreak = 0;
    p.trophies = Math.max(0, (p.trophies || 0) - 5);
  } else {
    p.gamesDrawn = (p.gamesDrawn || 0) + 1;
    p.currentWinStreak = 0;
  }
}

export interface OnlineGame {
  match: { id: unknown; moves?: unknown[]; black_player?: unknown; white_player?: unknown };
  color: Color;
  plies: number;
  draw?: boolean;
  winnerColor?: Color | null;
  board(): (Piece | null)[][];
}

const MIN_PLIES = 10;
const LONG_GAME_PLIES = 119;
const QUICK_WIN_MOVES = 25;
const PER_OPPONENT_DAILY = 5;
const QUEEN: PieceType = "q";

/** إنجازات الأونلاين. تُرجع true إذا احتُسبت المباراة ويجب الحفظ */
export function trackOnlineAchievement(p: PlayerStats, game: OnlineGame): boolean {
  const { match, color, plies } = game;
  if (plies < MIN_PLIES) return false;
  const s = (p.onlineStats = p.onlineStats || {});
  const seen = (s.seen = s.seen || []);
  if (seen.includes(String(match.id))) return false;
  seen.push(String(match.id));
  if (seen.length > 200) seen.shift();

  const other = String((color === "w" ? match.black_player : match.white_player) || "");
  const day = new Date().toDateString();
  if (s.day !== day) { s.day = day; s.today = {}; }
  if (other) {
    s.today![other] = (s.today![other] || 0) + 1;
    if (s.today![other]! > PER_OPPONENT_DAILY) return false;
  }

  const add = (k: "longGames" | "wins" | "streak" | "blackWins" | "quickWins" | "noQueenWins"): void => {
    s[k] = (s[k] || 0) + 1;
  };
  if (plies >= LONG_GAME_PLIES) add("longGames");
  if (!game.draw && game.winnerColor === color) {
    add("wins");
    add("streak");
    s.best = Math.max(s.best || 0, s.streak!);
    if (color === "b") add("blackWins");
    if (Math.ceil(plies / 2) <= QUICK_WIN_MOVES) add("quickWins");
    if (!game.board().some((row) => row.some((x) => x && x.type === QUEEN && x.color === color))) add("noQueenWins");
    const beaten = (s.beaten = s.beaten || []);
    if (other && !beaten.includes(other) && beaten.length < 50) beaten.push(other);
    s.rivals = beaten.length;
  } else s.streak = 0;
  return true;
}

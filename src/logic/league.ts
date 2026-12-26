/** بطولة الدوري: الجدول ونتائج الجولات والمكافآت */
import type { Result } from "./levels";

export const LEAGUE_ROUNDS = 7;

export interface Standing { name: string; played: number; wins: number; draws: number; losses: number; points: number; }
export interface Rival extends Standing { seed: number; }
export interface League {
  season: number;
  round: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  history: { round: number; opponent: string; result: string; points: number; date: string }[];
  finished: boolean;
  rivals: Rival[];
}
export interface SeasonPrize { coins: number; trophies: number; xp: number; message: string; }

export function defaultLeague(names: readonly string[]): League {
  return {
    season: 1, round: 0, points: 0, wins: 0, draws: 0, losses: 0, history: [], finished: false,
    rivals: names.map((name, i) => ({ name, played: 0, wins: 0, draws: 0, losses: 0, points: 0, seed: i })),
  };
}

export function leagueDifficulty(round: number): "easy" | "medium" | "hard" {
  return round < 2 ? "easy" : round < 5 ? "medium" : "hard";
}

export function leagueTable(l: League): (Standing & { me?: boolean })[] {
  const me = { name: "أنت", points: l.points, played: l.round, wins: l.wins, draws: l.draws, losses: l.losses, me: true };
  return [me, ...l.rivals].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name, "ar"),
  );
}

/** يسجل نتيجة اللاعب ثم يحرك نتائج المنافسين لنفس الجولة */
export function playRound(l: League, result: Result, names: readonly string[]): void {
  const round = l.round + 1;
  const opponent = names[(round - 1) % names.length]!;
  const points = result === "win" ? 3 : result === "draw" ? 1 : 0;
  l.round++;
  l.points += points;
  if (result === "win") l.wins++;
  else if (result === "draw") l.draws++;
  else l.losses++;
  l.history.push({
    round, opponent,
    result: result === "win" ? "فوز" : result === "draw" ? "تعادل" : "خسارة",
    points,
    date: new Date().toISOString(),
  });
  l.rivals.forEach((rival, i) => {
    if (rival.played >= l.round) return;
    rival.played++;
    const outcome = (round * 7 + i * 11 + l.season * 3) % 10;
    if (outcome < 4) { rival.wins++; rival.points += 3; }
    else if (outcome < 7) { rival.draws++; rival.points++; }
    else rival.losses++;
  });
}

export function seasonPrize(place: number): SeasonPrize {
  const xp = place === 1 ? 200 : place <= 3 ? 120 : 60;
  if (place === 1) return { xp, coins: 500, trophies: 100, message: "👑 بطل الدوري! +500 عملة و+100 كأس" };
  if (place <= 3) return { xp, coins: 250, trophies: 50, message: "🥉 إنجاز رائع! مكافأة المركز الأول إلى الثالث" };
  return { xp, coins: 100, trophies: 0, message: "🏅 اكتمل الموسم! +100 عملة مشاركة" };
}

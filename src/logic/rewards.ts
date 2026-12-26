/** استلام الهدية اليومية والإنجازات والمهام */

export type Currency = "coins" | "gems";
export interface Wallet { coins?: number; gems?: number; }

export interface DailyPlayer extends Wallet {
  lastClaimDate?: string;
  lastSeenDate?: string;
  dailyStreak?: number;
}
export interface DailyReward { icon: string; value: number; type: string; }

function addCurrency(p: Wallet, type: string, value: number): void {
  if (type === "coins") p.coins = (p.coins || 0) + value;
  else p.gems = (p.gems || 0) + value;
}

/**
 * الهدية اليومية. تُرجع الجائزة، أو null إذا استُلمت اليوم.
 * rescue تُستدعى عند انقطاع السلسلة (تجميد السلسلة).
 */
export function claimDaily(
  p: DailyPlayer,
  rewards: readonly DailyReward[],
  today: string,
  yesterday: string,
  rescue: (last: string) => boolean | undefined,
): DailyReward | null {
  if (p.lastClaimDate === today) return null;
  if (p.lastClaimDate && p.lastClaimDate !== yesterday && !rescue(p.lastClaimDate)) p.dailyStreak = 0;
  const reward = rewards[(p.dailyStreak || 0) % rewards.length]!;
  addCurrency(p, reward.type, reward.value);
  p.dailyStreak = (p.dailyStreak || 0) + 1;
  p.lastClaimDate = today;
  p.lastSeenDate = today;
  return reward;
}

export interface Achievement { id: string; target: number; type: string; value: number; get(): number; }

/** تُرجع رسالة الرفض، أو null بعد منح الجائزة */
export function claimAchievement(p: Wallet & { claimedAchievements?: string[] }, a: Achievement): string | null {
  if ((p.claimedAchievements || []).includes(a.id)) return "تم استلام هذه الجائزة سابقاً";
  if (a.get() < a.target) return "أكمل الإنجاز أولاً";
  p.claimedAchievements!.push(a.id);
  addCurrency(p, a.type, a.value);
  return null;
}

export interface Mission { id: string; target: number; reward: number; rewardType: string; }
export interface MissionPlayer extends Wallet {
  claimedMissions?: string[];
  missionProgress?: Record<string, number>;
}

export function claimMission(p: MissionPlayer, m: Mission): string | null {
  if ((p.claimedMissions || []).includes(m.id)) return "استلمت هذه المهمة اليوم";
  if ((p.missionProgress![m.id] || 0) < m.target) return "المهمة لم تكتمل بعد";
  p.claimedMissions!.push(m.id);
  addCurrency(p, m.rewardType, m.reward);
  return null;
}

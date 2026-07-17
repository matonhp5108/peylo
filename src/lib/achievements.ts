import type { AchievementContext, AchievementDef } from "./types";

export const achievementDefs: AchievementDef[] = [
  {
    id: "first-deposit",
    title: "First Deposit",
    detail: "Complete your first lesson",
    icon: "banknote",
    color: "#98C379",
    check: (ctx) => ctx.completedLessons.length >= 1,
  },
  {
    id: "week-strong",
    title: "Week Strong",
    detail: "Reach a 7 day streak",
    icon: "flame",
    color: "#E5C07B",
    check: (ctx) => ctx.streak >= 7,
  },
  {
    id: "budget-boss",
    title: "Budget Boss",
    detail: "Master the Foundations unit",
    icon: "crown",
    color: "#61AFEF",
    check: (ctx) =>
      ["money", "needs", "saving", "budgeting", "foundations-review", "foundations-checkpoint"].every(
        (id) => ctx.completedLessons.includes(id),
      ),
  },
  {
    id: "credit-climber",
    title: "Credit Climber",
    detail: "Finish all Banking lessons",
    icon: "chart",
    color: "#C678DD",
    check: (ctx) =>
      ["debit", "credit", "interest", "credit-score"].every((id) =>
        ctx.completedLessons.includes(id),
      ),
  },
  {
    id: "market-mind",
    title: "Market Mind",
    detail: "Complete 10 investing lessons",
    icon: "sparkles",
    color: "#56B6C2",
    check: (ctx) =>
      ["stocks", "etfs", "index-funds", "diversification"].filter((id) =>
        ctx.completedLessons.includes(id),
      ).length >= 4,
  },
  {
    id: "money-marathon",
    title: "Money Marathon",
    detail: "Earn 10,000 total XP",
    icon: "trophy",
    color: "#E06C75",
    check: (ctx) => ctx.totalXp >= 10000,
  },
];

export function getUnlockedAchievements(ctx: AchievementContext) {
  return achievementDefs.map((def) => ({
    ...def,
    unlocked: def.check(ctx) || ctx.unlockedIds.has(def.id),
  }));
}

export function countUnlocked(ctx: AchievementContext) {
  return getUnlockedAchievements(ctx).filter((a) => a.unlocked).length;
}

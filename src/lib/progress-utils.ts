import type { Lesson } from "./curriculum";
import type { Progress } from "./types";

export const XP_PER_LEVEL = 500;

export function levelFromXp(xp: number) {
  return Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
}

export function xpProgressInLevel(xp: number) {
  const level = levelFromXp(xp);
  const xpInLevel = xp - (level - 1) * XP_PER_LEVEL;
  return { level, xpInLevel, xpNeeded: XP_PER_LEVEL, percent: (xpInLevel / XP_PER_LEVEL) * 100 };
}

export function getLessonState(
  lesson: Lesson,
  completed: string[],
  allLessons: Lesson[],
): "complete" | "current" | "locked" {
  if (completed.includes(lesson.id)) return "complete";

  const lessonIndex = allLessons.findIndex((l) => l.id === lesson.id);
  if (lessonIndex <= 0) return "current";

  const prev = allLessons[lessonIndex - 1];
  if (completed.includes(prev.id)) return "current";
  return "locked";
}

export function emptyProgress(): Progress {
  return { xp: 0, streak: 0, hearts: 10, completedLessons: [] };
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function computeStreak(
  lastActivityDate: string | null,
  currentStreak: number,
  missedDaysBeforeExpiry = 1,
) {
  if (!lastActivityDate) return 0;
  const today = todayKey();
  const todayDate = new Date(`${today}T00:00:00Z`);
  const lastActivity = new Date(`${lastActivityDate}T00:00:00Z`);
  const daysSinceActivity = Math.round(
    (todayDate.getTime() - lastActivity.getTime()) / 86_400_000,
  );

  return daysSinceActivity <= missedDaysBeforeExpiry ? currentStreak : 0;
}

export function initials(name: string | null | undefined) {
  if (!name) return "??";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

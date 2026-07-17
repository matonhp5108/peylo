import type { QuestMetric } from "./types";

export type QuestTemplate = {
  id: string;
  title: string;
  description: string;
  metric: QuestMetric;
  target: number;
};

export const questPool: QuestTemplate[] = [
  { id: "complete-2-lessons", title: "Lesson pair", description: "Complete 2 lessons", metric: "lessons_completed", target: 2 },
  { id: "complete-3-lessons", title: "Lesson sprint", description: "Complete 3 lessons", metric: "lessons_completed", target: 3 },
  { id: "earn-100-xp", title: "XP builder", description: "Earn 100 XP", metric: "xp_earned", target: 100 },
  { id: "earn-250-xp", title: "XP explorer", description: "Earn 250 XP", metric: "xp_earned", target: 250 },
  { id: "answer-20-correct", title: "Sharp answers", description: "Answer 20 questions correctly", metric: "correct_answers", target: 20 },
  { id: "accuracy-90", title: "Precision", description: "Finish a lesson with at least 90% accuracy", metric: "high_accuracy_lessons", target: 1 },
  { id: "complete-review", title: "Review day", description: "Complete a review", metric: "reviews_completed", target: 1 },
  { id: "calculator-question", title: "Number sense", description: "Complete a calculator question", metric: "calculator_questions", target: 1 },
  { id: "learn-concept", title: "New territory", description: "Learn a new concept", metric: "new_concepts", target: 1 },
  { id: "maintain-streak", title: "Keep it going", description: "Maintain your streak", metric: "streak_maintained", target: 1 },
  { id: "unit-review", title: "Unit check", description: "Complete a unit review", metric: "unit_reviews", target: 1 },
  { id: "master-weak-concept", title: "Comeback", description: "Master a weak concept", metric: "weak_concepts_mastered", target: 1 },
  { id: "practice-10-minutes", title: "Focused practice", description: "Practice for 10 minutes", metric: "practice_minutes", target: 10 },
  { id: "challenge-lesson", title: "Take the challenge", description: "Complete a challenge lesson", metric: "challenge_lessons", target: 1 },
  { id: "no-heart-loss", title: "Clean run", description: "Finish a lesson without losing a heart", metric: "no_heart_loss_lessons", target: 1 },
];

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function hash(value: string) {
  let result = 2166136261;
  for (const character of value) {
    result ^= character.charCodeAt(0);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export function selectDailyQuestTemplates(userId: string, date = localDateKey()) {
  const pool = [...questPool];
  let seed = hash(`${userId}:${date}`);
  for (let index = pool.length - 1; index > 0; index -= 1) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0;
    const swapIndex = seed % (index + 1);
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }
  return pool.slice(0, 3);
}

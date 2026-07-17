import type {
  QuestionResult,
  StoredQuestion,
} from "./types";

export const PASSING_ACCURACY = 85;

export function scoreResults(results: QuestionResult[]) {
  if (results.length === 0) return 0;
  const correct = results.filter((result) => result.correct).length;
  return Math.round((correct / results.length) * 100);
}

export function composeAdaptiveLesson({
  current,
  recent,
  review,
  count = 10,
}: {
  current: StoredQuestion[];
  recent: StoredQuestion[];
  review: StoredQuestion[];
  count?: number;
}) {
  const unique = new Map<string, StoredQuestion>();
  const take = (questions: StoredQuestion[], amount: number) => {
    for (const question of questions) {
      if (unique.size >= count || amount <= 0) break;
      if (!unique.has(question.id)) {
        unique.set(question.id, question);
        amount -= 1;
      }
    }
  };

  take(current, Math.ceil(count * 0.6));
  take(recent, Math.floor(count * 0.3));
  take(review, Math.floor(count * 0.1));
  take([...current, ...recent, ...review], count - unique.size);
  return [...unique.values()];
}

export function nextReviewDate({
  accuracy,
  difficulty,
  previousMastery,
}: {
  accuracy: number;
  difficulty: number;
  previousMastery: number;
}) {
  const performance = accuracy >= 90 ? 1.6 : accuracy >= 75 ? 1 : 0.35;
  const masteryFactor = 1 + previousMastery / 50;
  const difficultyFactor = Math.max(0.5, 1.4 - difficulty * 0.15);
  const days = Math.max(1, Math.round(performance * masteryFactor * difficultyFactor));
  const next = new Date();
  next.setDate(next.getDate() + days);
  return next.toISOString();
}

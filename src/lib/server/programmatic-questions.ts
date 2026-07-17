import type { GeneratedQuestion } from "./question-validation";

function money(value: number) {
  return `$${value.toFixed(2).replace(/\.00$/, "")}`;
}

function distractors(answer: number) {
  const candidates = [
    answer * 0.5,
    answer * 0.8,
    answer * 1.2,
    answer * 1.5,
  ].map((value) => Math.max(1, Math.round(value * 100) / 100));
  return [...new Set(candidates.filter((value) => value !== answer))].slice(0, 3);
}

export function generateProgrammaticQuestions({
  conceptId,
  title,
  difficulty,
  count,
}: {
  conceptId: string;
  title: string;
  difficulty: number;
  count: number;
}): GeneratedQuestion[] {
  const questions: GeneratedQuestion[] = [];
  for (let index = 0; index < count; index += 1) {
    const principal = 200 + difficulty * 100 + index * 50;
    const rate = 4 + ((difficulty + index) % 8);
    const answer = Math.round(principal * (rate / 100) * 100) / 100;
    const options = [answer, ...distractors(answer)]
      .slice(0, 4)
      .sort((a, b) => ((a * 100 + index) % 7) - ((b * 100 + index) % 7))
      .map(money);

    questions.push({
      concept_id: conceptId,
      type: "calculation",
      difficulty,
      question_text: `For ${title.toLowerCase()}, what is ${rate}% of ${money(principal)}?`,
      choices: options,
      correct_answer: money(answer),
      explanation: `${rate}% of ${money(principal)} is ${money(answer)}.`,
      source: "programmed",
      calculation_payload: {
        operands: [principal, rate],
        operator: "percent",
        expected: answer,
      },
    });
  }
  return questions;
}

import { createHash } from "node:crypto";
import type { QuestionType } from "../types";

export type GeneratedQuestion = {
  concept_id: string;
  type: QuestionType;
  difficulty: number;
  question_text: string;
  choices: string[];
  correct_answer: string;
  explanation: string;
  source: "ai" | "programmed";
  calculation_payload?: {
    operands: number[];
    operator: string;
    expected: number;
  };
};

const advicePatterns = [
  /\byou should (buy|sell|invest)\b/i,
  /\bguaranteed return\b/i,
  /\brisk[- ]free profit\b/i,
];
const inappropriatePatterns = [
  /\b(kill|suicide|sexual|racial slur)\b/i,
  /\bcasino hack\b/i,
];

export function questionFingerprint(question: GeneratedQuestion) {
  return createHash("sha256")
    .update(
      `${question.concept_id}:${question.question_text.trim().toLowerCase()}:${question.choices
        .map((choice) => choice.trim().toLowerCase())
        .sort()
        .join("|")}`,
    )
    .digest("hex");
}

export function validateQuestion(
  question: GeneratedQuestion,
  validConceptIds: Set<string>,
) {
  const reasons: string[] = [];
  if (!question.question_text?.trim()) reasons.push("missing_question_text");
  if (question.question_text.trim().length < 12) reasons.push("not_educational");
  if (!Array.isArray(question.choices) || question.choices.length !== 4) {
    reasons.push("requires_four_choices");
  }
  if (new Set(question.choices).size !== question.choices.length) {
    reasons.push("duplicate_choices");
  }
  if (
    !question.correct_answer ||
    question.choices.filter((choice) => choice === question.correct_answer).length !== 1
  ) {
    reasons.push("correct_answer_must_match_one_choice");
  }
  if (!validConceptIds.has(question.concept_id)) reasons.push("invalid_concept");
  if (!Number.isInteger(question.difficulty) || question.difficulty < 1 || question.difficulty > 5) {
    reasons.push("invalid_difficulty");
  }
  if (advicePatterns.some((pattern) => pattern.test(question.question_text))) {
    reasons.push("financial_advice");
  }
  if (
    inappropriatePatterns.some((pattern) =>
      pattern.test(`${question.question_text} ${question.choices.join(" ")}`),
    )
  ) {
    reasons.push("inappropriate_content");
  }
  if (question.source === "programmed" && question.calculation_payload) {
    const { operands, operator, expected } = question.calculation_payload;
    const [a, b] = operands;
    const calculated =
      operator === "percent"
        ? a * (b / 100)
        : operator === "compound"
          ? a * (1 + b / 100) ** (operands[2] ?? 1)
          : Number.NaN;
    if (!Number.isFinite(calculated) || Math.abs(calculated - expected) > 0.01) {
      reasons.push("calculation_verification_failed");
    }
  }
  return reasons;
}

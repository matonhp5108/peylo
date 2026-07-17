import { loadEnvConfig } from "@next/env";
import {
  AiProviderExhaustedError,
  getAiProvider,
} from "../src/lib/server/ai-provider";
import { getAdminDb } from "../src/lib/server/admin-db";
import { generateProgrammaticQuestions } from "../src/lib/server/programmatic-questions";
import {
  questionFingerprint,
  type GeneratedQuestion,
  validateQuestion,
} from "../src/lib/server/question-validation";

loadEnvConfig(process.cwd());

type LessonReadinessRow = {
  id: string;
  unit_id: string;
  status: string;
  target_question_count: number;
  approved_question_count: number;
};

function flag(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const db = getAdminDb();
  const dryRun = process.argv.includes("--dry-run");
  const limit = Number(flag("limit") ?? 10);
  let query = db
    .from("lessons")
    .select("id, concept_id, unit_id, title, kind, target_question_count, approved_question_count, position, concepts(id, title, difficulty, tags), units(position)")
    .in("status", ["needs_questions", "failed"])
    .order("position");

  const lessonId = flag("lessonId");
  const unitId = flag("unitId");
  const conceptId = flag("conceptId");
  if (lessonId) query = query.eq("id", lessonId);
  if (unitId) query = query.eq("unit_id", unitId);
  if (conceptId) query = query.eq("concept_id", conceptId);

  const { data: lessonRows, error } = await query;
  if (error) throw error;
  const { data: allLessonRows, error: allLessonError } = await db
    .from("lessons")
    .select("id, unit_id, status, target_question_count, approved_question_count");
  if (allLessonError) throw allLessonError;

  const unitGapCounts = new Map<string, number>();
  const unitMissingQuestionCounts = new Map<string, number>();
  for (const row of (allLessonRows ?? []) as LessonReadinessRow[]) {
    const missing = Math.max(
      0,
      row.target_question_count - row.approved_question_count,
    );
    const unfinished = row.status !== "ready" || missing > 0;
    if (!unfinished) continue;

    unitGapCounts.set(row.unit_id, (unitGapCounts.get(row.unit_id) ?? 0) + 1);
    unitMissingQuestionCounts.set(
      row.unit_id,
      (unitMissingQuestionCounts.get(row.unit_id) ?? 0) + missing,
    );
  }

  const lessons = (lessonRows ?? [])
    .sort((a, b) => {
      const aUnit = Array.isArray(a.units) ? a.units[0] : a.units;
      const bUnit = Array.isArray(b.units) ? b.units[0] : b.units;
      const aGapCount = unitGapCounts.get(a.unit_id) ?? Number.MAX_SAFE_INTEGER;
      const bGapCount = unitGapCounts.get(b.unit_id) ?? Number.MAX_SAFE_INTEGER;
      const aMissingQuestions =
        unitMissingQuestionCounts.get(a.unit_id) ?? Number.MAX_SAFE_INTEGER;
      const bMissingQuestions =
        unitMissingQuestionCounts.get(b.unit_id) ?? Number.MAX_SAFE_INTEGER;
      return (
        aGapCount - bGapCount ||
        aMissingQuestions - bMissingQuestions ||
        (aUnit?.position ?? Number.MAX_SAFE_INTEGER) -
          (bUnit?.position ?? Number.MAX_SAFE_INTEGER) ||
        a.position - b.position ||
        a.id.localeCompare(b.id)
      );
    })
    .slice(0, limit);

  if (!lessons.length) {
    console.log("No lessons need questions.");
    return;
  }

  const provider = dryRun ? null : getAiProvider();
  for (const lesson of lessons) {
    const concept = Array.isArray(lesson.concepts) ? lesson.concepts[0] : lesson.concepts;
    if (lesson.kind === "concept" && !concept) {
      throw new Error(`Lesson ${lesson.id} has no related concept`);
    }
    const { data: unitConceptRows, error: unitConceptError } =
      lesson.kind === "review"
        ? await db
            .from("concepts")
            .select("id, title, difficulty, tags")
            .eq("unit_id", lesson.unit_id)
            .order("position")
        : { data: concept ? [concept] : [], error: null };
    if (unitConceptError) throw unitConceptError;
    const unitConcepts = unitConceptRows ?? [];
    if (!unitConcepts.length) {
      throw new Error(`Lesson ${lesson.id} has no concepts available for generation`);
    }
    const missing = Math.max(
      0,
      lesson.target_question_count - lesson.approved_question_count,
    );
    if (!missing) continue;

    console.log(`${dryRun ? "[dry-run] " : ""}Generating ${missing} for ${lesson.id}`);
    if (dryRun) continue;

    const { data: job, error: jobError } = await db
      .from("generation_jobs")
      .insert({
        lesson_id: lesson.id,
        status: "running",
        requested_count: missing,
        attempts: 1,
        locked_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (jobError?.code === "23505") continue;
    if (jobError) throw jobError;
    await db.from("lessons").update({ status: "generating" }).eq("id", lesson.id);

    try {
      const primaryConcept = unitConcepts[0];
      const calculationCount = Math.min(
        missing,
        lesson.kind === "concept" &&
        primaryConcept.tags?.some((tag: string) =>
          ["math", "interest", "inflation", "roi", "tax", "loan", "mortgage", "budget"].includes(tag),
        )
          ? Math.ceil(missing * 0.3)
          : 0,
      );
      const programmed =
        lesson.kind === "concept"
          ? generateProgrammaticQuestions({
              conceptId: primaryConcept.id,
              title: primaryConcept.title,
              difficulty: primaryConcept.difficulty,
              count: calculationCount,
            })
          : [];
      const aiCount = missing - programmed.length;
      const conceptPrompt =
        lesson.kind === "review"
          ? `Unit review concepts:\n${unitConcepts
              .map(
                (item) =>
                  `- ${item.id}: ${item.title} (difficulty ${item.difficulty})`,
              )
              .join("\n")}
Generate a balanced review across these concepts. Every question's concept_id must be one of the listed IDs and its type must be "review".`
          : `Concept: ${primaryConcept.title}
Concept ID: ${primaryConcept.id}
Difficulty: ${primaryConcept.difficulty}`;
      const questionMix =
        lesson.kind === "review"
          ? "Use a balanced mix of recognition, understanding, application, and scenario-style questions, all with type \"review\"."
          : "Generate questions across recognition, understanding, application, scenario, challenge, and review.";
      const generated =
        aiCount > 0
          ? await provider!.generateJson<{ questions: GeneratedQuestion[] }>([
              {
                role: "system",
                content:
                  "Generate educational multiple-choice finance questions only. No lessons, articles, tutorials, or financial advice. Return strict JSON.",
              },
              {
                role: "user",
                content: `${conceptPrompt}
Generate ${aiCount} questions. ${questionMix}
Every question must have exactly four plausible options and one correct answer.
Return {"questions":[{"concept_id":"${primaryConcept.id}","type":"${lesson.kind === "review" ? "review" : "recognition"}","difficulty":${primaryConcept.difficulty},"question_text":"","choices":["","","",""],"correct_answer":"","explanation":"","source":"ai"}]}.`,
              },
            ])
          : { questions: [] };

      const candidates = [...programmed, ...generated.questions].map((question) => ({
        ...question,
        concept_id:
          lesson.kind === "concept" ? primaryConcept.id : question.concept_id,
        type: lesson.kind === "review" ? "review" : question.type,
        source: question.source === "programmed" ? "programmed" : "ai",
      })) as GeneratedQuestion[];
      const validConceptIds = new Set(unitConcepts.map((item) => item.id));
      const rows = candidates.map((question) => {
        const reasons = validateQuestion(question, validConceptIds);
        return {
          ...question,
          lesson_id: lesson.id,
          fingerprint: questionFingerprint(question),
          validation_status: reasons.length ? "rejected" : "approved",
          rejection_reasons: reasons,
        };
      });

      await db.from("questions").upsert(rows, { onConflict: "fingerprint", ignoreDuplicates: true });
      const approved = rows.filter((row) => row.validation_status === "approved").length;
      const nextApproved = lesson.approved_question_count + approved;
      await db
        .from("lessons")
        .update({
          approved_question_count: nextApproved,
          status: nextApproved >= lesson.target_question_count ? "ready" : "needs_questions",
          updated_at: new Date().toISOString(),
        })
        .eq("id", lesson.id);
      await db
        .from("generation_jobs")
        .update({
          status: "completed",
          generated_count: approved,
          completed_at: new Date().toISOString(),
        })
        .eq("id", job.id);
    } catch (generationError) {
      const message =
        generationError instanceof Error ? generationError.message : String(generationError);
      await Promise.all([
        db.from("lessons").update({ status: "failed" }).eq("id", lesson.id),
        db.from("generation_jobs").update({ status: "failed", last_error: message }).eq("id", job.id),
      ]);
      console.error(`${lesson.id}: ${message}`);
      if (generationError instanceof AiProviderExhaustedError) {
        throw generationError;
      }
    }
  }
}

async function start() {
  const watch = process.argv.includes("--watch");
  do {
    await main();
    if (watch) {
      console.log("Waiting 30 seconds for more generation work...");
      await new Promise((resolve) => setTimeout(resolve, 30_000));
    }
  } while (watch);
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

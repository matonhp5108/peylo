import { loadEnvConfig } from "@next/env";
import { getAdminDb } from "../src/lib/server/admin-db";
import curriculumData from "./curriculum.json";

loadEnvConfig(process.cwd());

type Curriculum = {
  units: {
    id: string;
    category: string;
    title: string;
    description: string;
    position: number;
    difficulty: number;
    concepts: {
      id: string;
      title: string;
      difficulty: number;
      prerequisites: string[];
      tags: string[];
      position: number;
    }[];
  }[];
};

async function main() {
  const db = getAdminDb();
  const { count } = await db.from("concepts").select("*", { count: "exact", head: true });
  if ((count ?? 0) > 0 && !process.argv.includes("--expand")) {
    console.log(`Curriculum already contains ${count} concepts. Use --expand to add more.`);
    return;
  }

  const curriculum: Curriculum = curriculumData;

  const units = curriculum.units.map((unit) => ({
    id: unit.id,
    category: unit.category,
    title: unit.title,
    description: unit.description,
    position: unit.position,
    difficulty: unit.difficulty,
    is_review_required: true,
  }));
  const concepts = curriculum.units.flatMap((unit) =>
    unit.concepts.map((concept) => ({
      ...concept,
      unit_id: unit.id,
      category: unit.category,
    })),
  );
  if (concepts.length < 300 || concepts.length > 500) {
    throw new Error(
      `curriculum.json contains ${concepts.length} concepts; expected 300-500`,
    );
  }

  const { error: unitError } = await db.from("units").upsert(units);
  if (unitError) throw unitError;
  const { error: conceptError } = await db.from("concepts").upsert(concepts);
  if (conceptError) throw conceptError;

  const lessons = concepts.map((concept) => ({
    id: concept.id,
    concept_id: concept.id,
    unit_id: concept.unit_id,
    title: concept.title,
    kind: "concept",
    status: "needs_questions",
    target_question_count: 10,
    position: concept.position,
  }));
  const reviews = units.map((unit) => ({
    id: `${unit.id}-review`,
    concept_id: null,
    unit_id: unit.id,
    title: `${unit.title} review`,
    kind: "review",
    status: "needs_questions",
    target_question_count: 15,
    position: 999,
  }));
  const { error: lessonError } = await db.from("lessons").upsert([...lessons, ...reviews]);
  if (lessonError) throw lessonError;
  console.log(`Stored ${units.length} units and ${concepts.length} concepts.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

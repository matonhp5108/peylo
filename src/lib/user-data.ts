import { getSupabaseBrowserClient } from "./supabase/client";
import { getUnitTheme, units as fallbackUnits, type Unit } from "./curriculum";
import type {
  DailyActivity,
  DailyQuest,
  FriendProfile,
  Friendship,
  Progress,
  QuestionResult,
  SkillLevel,
  StoredQuestion,
  UserHearts,
  UserProfile,
} from "./types";
import { computeStreak, emptyProgress, todayKey } from "./progress-utils";
import { composeAdaptiveLesson, nextReviewDate } from "./learning";
import {
  localDateKey,
  selectDailyQuestTemplates,
} from "./quest-pool";

type CurriculumUnitRow = {
  id: string;
  title: string;
  description: string;
  position: number;
  difficulty: number;
  is_review_required: boolean;
};

type CurriculumConceptRow = {
  id: string;
  unit_id: string;
  title: string;
  difficulty: number;
  position: number;
};

type CurriculumLessonRow = {
  id: string;
  unit_id: string;
  status: "needs_questions" | "generating" | "ready" | "failed";
  target_question_count: number;
  approved_question_count: number;
};

export async function getSession() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signOut() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function loadCurriculum(): Promise<Unit[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return fallbackUnits;

  const [unitsResult, conceptsResult, lessonsResult] = await Promise.all([
    supabase
      .from("units")
      .select("id, title, description, position, difficulty, is_review_required")
      .order("position"),
    supabase
      .from("concepts")
      .select("id, unit_id, title, difficulty, position")
      .order("position"),
    supabase
      .from("lessons")
      .select("id, unit_id, status, target_question_count, approved_question_count")
      .order("position"),
  ]);

  if (unitsResult.error) throw unitsResult.error;
  if (conceptsResult.error) throw conceptsResult.error;
  if (lessonsResult.error) throw lessonsResult.error;

  const lessonsById = new Map(
    ((lessonsResult.data ?? []) as CurriculumLessonRow[]).map((lesson) => [
      lesson.id,
      lesson,
    ]),
  );

  function hasReadyQuestions(lessonId: string) {
    const lesson = lessonsById.get(lessonId);
    return Boolean(
      lesson &&
        lesson.status === "ready" &&
        lesson.approved_question_count >= lesson.target_question_count,
    );
  }

  const conceptsByUnit = new Map<
    string,
    {
      id: string;
      title: string;
      difficulty: number;
      position: number;
    }[]
  >();

  for (const concept of (conceptsResult.data ?? []) as CurriculumConceptRow[]) {
    const current = conceptsByUnit.get(concept.unit_id) ?? [];
    current.push(concept);
    conceptsByUnit.set(concept.unit_id, current);
  }

  return ((unitsResult.data ?? []) as CurriculumUnitRow[]).map((unit, index) => {
    const theme = getUnitTheme(index);
    const conceptLessons = (conceptsByUnit.get(unit.id) ?? []).map((concept) => ({
      id: concept.id,
      title: concept.title,
      subtitle: `Difficulty ${concept.difficulty}`,
      xp: concept.difficulty * 5 + 5,
      kind: "lesson" as const,
      isReady: hasReadyQuestions(concept.id),
    }));
    const reviewLessonId = `${unit.id}-review`;
    return {
      id: unit.id,
      number: unit.position,
      title: unit.title,
      description: unit.description,
      color: theme.color,
      icon: theme.icon,
      lessons: unit.is_review_required
        ? [
            ...conceptLessons,
            {
              id: reviewLessonId,
              title: `${unit.title} review`,
              subtitle: "Review the full unit",
              xp: unit.difficulty * 5 + 20,
              kind: "review" as const,
              isReady: hasReadyQuestions(reviewLessonId),
            },
          ]
        : conceptLessons,
    };
  });
}

export async function loadProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as UserProfile;
}

export async function loadProgress(userId: string): Promise<Progress> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return emptyProgress();

  const [profileResult, lessonsResult, heartsResult] = await Promise.all([
    loadProfile(userId),
    supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("user_id", userId)
      .eq("status", "completed"),
    supabase.rpc("regenerate_hearts", { p_user_id: userId }),
  ]);

  const profile = profileResult;
  const completedLessons =
    lessonsResult.data?.map((row: { lesson_id: string }) => row.lesson_id) ?? [];

  return {
    xp: profile?.total_xp ?? 0,
    streak: profile
      ? computeStreak(
          profile.last_activity_date,
          profile.current_streak,
          2,
        )
      : 0,
    hearts: (heartsResult.data as UserHearts | null)?.current_hearts ?? 10,
    completedLessons,
  };
}

export async function loadHearts(userId: string): Promise<UserHearts> {
  const supabase = getSupabaseBrowserClient();
  const fallback = {
    user_id: userId,
    current_hearts: 10,
    max_hearts: 10,
    last_regeneration_at: new Date().toISOString(),
  };
  if (!supabase) return fallback;
  const { data } = await supabase.rpc("regenerate_hearts", { p_user_id: userId });
  return (data as UserHearts | null) ?? fallback;
}

export async function spendHeart(userId: string): Promise<UserHearts> {
  const supabase = getSupabaseBrowserClient();
  const fallback = {
    user_id: userId,
    current_hearts: 0,
    max_hearts: 10,
    last_regeneration_at: new Date().toISOString(),
  };
  if (!supabase) return fallback;

  const { data, error } = await supabase.rpc("spend_hearts", {
    p_user_id: userId,
    p_amount: 1,
  });
  if (error) throw error;
  return (data as UserHearts | null) ?? fallback;
}

export async function loadLessonQuestions(
  userId: string,
  lessonId: string,
  count = 10,
): Promise<StoredQuestion[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const { data: currentData } = await supabase
    .from("questions")
    .select("id, lesson_id, concept_id, type, difficulty, question_text, choices, correct_answer, explanation, source")
    .eq("lesson_id", lessonId)
    .eq("validation_status", "approved")
    .limit(count);

  let current = (currentData ?? []) as StoredQuestion[];
  if (!current.length) {
    const { data: conceptQuestions } = await supabase
      .from("questions")
      .select("id, lesson_id, concept_id, type, difficulty, question_text, choices, correct_answer, explanation, source")
      .eq("concept_id", lessonId)
      .eq("validation_status", "approved")
      .limit(count);
    current = (conceptQuestions ?? []) as StoredQuestion[];
  }
  if (current.length >= count) return current.slice(0, count);

  const { data: history } = await supabase
    .from("question_history")
    .select("concept_id, answered_at")
    .eq("user_id", userId)
    .neq("lesson_id", lessonId)
    .order("answered_at", { ascending: false })
    .limit(30);

  const recentConcepts = [
    ...new Set(
      (history ?? [])
        .slice(0, 15)
        .map((row: { concept_id: string }) => row.concept_id),
    ),
  ];
  const olderConcepts = [
    ...new Set(
      (history ?? [])
        .slice(15)
        .map((row: { concept_id: string }) => row.concept_id),
    ),
  ];

  const [recentResult, reviewResult] = await Promise.all([
    recentConcepts.length
      ? supabase
          .from("questions")
          .select("id, lesson_id, concept_id, type, difficulty, question_text, choices, correct_answer, explanation, source")
          .in("concept_id", recentConcepts)
          .eq("validation_status", "approved")
          .limit(count)
      : Promise.resolve({ data: [] }),
    olderConcepts.length
      ? supabase
          .from("questions")
          .select("id, lesson_id, concept_id, type, difficulty, question_text, choices, correct_answer, explanation, source")
          .in("concept_id", olderConcepts)
          .eq("validation_status", "approved")
          .limit(count)
      : Promise.resolve({ data: [] }),
  ]);

  return composeAdaptiveLesson({
    current,
    recent: (recentResult.data ?? []) as StoredQuestion[],
    review: (reviewResult.data ?? []) as StoredQuestion[],
    count,
  });
}

export async function recordQuestionResults(
  userId: string,
  lessonId: string,
  results: QuestionResult[],
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || results.length === 0) return;

  await supabase.from("question_history").insert(
    results.map((result) => ({
      user_id: userId,
      question_id: result.questionId,
      lesson_id: result.lessonId,
      concept_id: result.conceptId,
      correct: result.correct,
      response_time_ms: result.responseTimeMs,
    })),
  );

  const grouped = new Map<string, QuestionResult[]>();
  for (const result of results) {
    grouped.set(result.conceptId, [...(grouped.get(result.conceptId) ?? []), result]);
  }

  for (const [conceptId, conceptResults] of grouped) {
    const { data: existing } = await supabase
      .from("user_mastery")
      .select("mastery, attempts, correct_attempts")
      .eq("user_id", userId)
      .eq("concept_id", conceptId)
      .maybeSingle();

    const attempts = (existing?.attempts ?? 0) + conceptResults.length;
    const correctAttempts =
      (existing?.correct_attempts ?? 0) +
      conceptResults.filter((result) => result.correct).length;
    const accuracy = (correctAttempts / attempts) * 100;
    const delta = conceptResults.reduce(
      (total, result) => total + (result.correct ? 7 : -10),
      0,
    );
    const mastery = Math.max(0, Math.min(100, (existing?.mastery ?? 0) + delta));

    await supabase.from("user_mastery").upsert({
      user_id: userId,
      concept_id: conceptId,
      mastery,
      accuracy,
      attempts,
      correct_attempts: correctAttempts,
      last_seen: new Date().toISOString(),
      next_review_at: nextReviewDate({
        accuracy,
        difficulty: 2,
        previousMastery: mastery,
      }),
      updated_at: new Date().toISOString(),
    });
  }
}

export async function loadDailyQuests(userId: string): Promise<DailyQuest[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];
  const questDate = localDateKey();

  const { data: existing } = await supabase
    .from("daily_quests")
    .select("id")
    .eq("user_id", userId)
    .eq("quest_date", questDate)
    .limit(1);

  if (!existing?.length) {
    await supabase.from("daily_quests").insert(
      selectDailyQuestTemplates(userId, questDate).map((template) => ({
        user_id: userId,
        quest_date: questDate,
        template_id: template.id,
      })),
    );
  }

  const { data } = await supabase
    .from("daily_quests")
    .select("id, template_id, progress, completed_at, quest_templates(title, description, metric, target)")
    .eq("user_id", userId)
    .eq("quest_date", questDate);

  return (data ?? []).map((row: {
    id: string;
    template_id: string;
    progress: number;
    completed_at: string | null;
    quest_templates:
      | {
          title: string;
          description: string;
          metric: DailyQuest["metric"];
          target: number;
        }
      | {
          title: string;
          description: string;
          metric: DailyQuest["metric"];
          target: number;
        }[];
  }) => {
    const template = Array.isArray(row.quest_templates)
      ? row.quest_templates[0]
      : row.quest_templates;
    return {
      id: row.id as string,
      template_id: row.template_id as string,
      title: template?.title ?? "Daily quest",
      description: template?.description ?? "",
      metric: template?.metric,
      target: template?.target ?? 1,
      progress: row.progress as number,
      completed_at: row.completed_at as string | null,
    } as DailyQuest;
  });
}

export async function incrementDailyQuestMetrics(
  userId: string,
  increments: Partial<Record<DailyQuest["metric"], number>>,
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  const quests = await loadDailyQuests(userId);

  await Promise.all(
    quests.map((quest) => {
      const increment = increments[quest.metric] ?? 0;
      if (increment <= 0 || quest.progress >= quest.target) return Promise.resolve();
      const progress = Math.min(quest.target, quest.progress + increment);
      return supabase
        .from("daily_quests")
        .update({
          progress,
          completed_at:
            progress >= quest.target ? new Date().toISOString() : quest.completed_at,
        })
        .eq("id", quest.id);
    }),
  );
}

export async function loadDailyActivity(userId: string): Promise<DailyActivity> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { xp_earned: 0, lessons_completed: 0, perfect_answers: 0 };
  }

  const { data } = await supabase
    .from("daily_activity")
    .select("xp_earned, lessons_completed, perfect_answers")
    .eq("user_id", userId)
    .eq("activity_date", todayKey())
    .maybeSingle();

  return {
    xp_earned: data?.xp_earned ?? 0,
    lessons_completed: data?.lessons_completed ?? 0,
    perfect_answers: data?.perfect_answers ?? 0,
  };
}

export async function loadActivityHistory(userId: string, days = 28): Promise<number[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return Array(days).fill(0);

  const start = new Date();
  start.setDate(start.getDate() - (days - 1));

  const { data } = await supabase
    .from("daily_activity")
    .select("activity_date, lessons_completed")
    .eq("user_id", userId)
    .gte("activity_date", start.toISOString().slice(0, 10))
    .order("activity_date");

  const map = new Map<string, number>(
    (data ?? []).map((row: { activity_date: string; lessons_completed: number }) => [
      row.activity_date,
      row.lessons_completed,
    ]),
  );

  const result: number[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    result.push(map.get(d.toISOString().slice(0, 10)) ?? 0);
  }
  return result;
}

export async function loadUnlockedAchievements(userId: string): Promise<Set<string>> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return new Set();

  const { data } = await supabase
    .from("user_achievements")
    .select("achievement_id")
    .eq("user_id", userId);

  return new Set(
    (data ?? []).map((row: { achievement_id: string }) => row.achievement_id),
  );
}

export async function saveLessonComplete(
  userId: string,
  lessonId: string,
  baseXpEarned: number,
  score: number,
  alreadyComplete: boolean,
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return baseXpEarned;

  const today = todayKey();
  const profile = await loadProfile(userId);
  if (!profile) return baseXpEarned;

  const xpEarned = baseXpEarned * 2;
  const lastActivity = profile.last_activity_date
    ? new Date(`${profile.last_activity_date}T00:00:00Z`)
    : null;
  const todayDate = new Date(`${today}T00:00:00Z`);
  const daysSinceActivity = lastActivity
    ? Math.round((todayDate.getTime() - lastActivity.getTime()) / 86_400_000)
    : Number.POSITIVE_INFINITY;
  const maxGapDays = 2;

  let newStreak = profile.current_streak;
  if (profile.last_activity_date !== today) {
    newStreak =
      daysSinceActivity <= maxGapDays ? profile.current_streak + 1 : 1;
  }

  const newXp = profile.total_xp + xpEarned;
  const newLongest = Math.max(profile.longest_streak, newStreak);
  const newLevel = Math.max(1, Math.floor(newXp / 500) + 1);

  await Promise.all([
    supabase.from("lesson_progress").upsert(
      {
        user_id: userId,
        lesson_id: lessonId,
        status: "completed",
        score,
        xp_earned: xpEarned,
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" },
    ),
    supabase
      .from("profiles")
      .update({
        total_xp: newXp,
        current_streak: newStreak,
        longest_streak: newLongest,
        level: newLevel,
        last_activity_date: today,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId),
  ]);

  const { data: existingActivity } = await supabase
    .from("daily_activity")
    .select("*")
    .eq("user_id", userId)
    .eq("activity_date", today)
    .maybeSingle();

  const perfectAnswers =
    (existingActivity?.perfect_answers ?? 0) + (score === 100 ? 1 : 0);

  await supabase.from("daily_activity").upsert(
    {
      user_id: userId,
      activity_date: today,
      xp_earned: (existingActivity?.xp_earned ?? 0) + xpEarned,
      lessons_completed:
        (existingActivity?.lessons_completed ?? 0) + (alreadyComplete ? 0 : 1),
      perfect_answers: perfectAnswers,
    },
    { onConflict: "user_id,activity_date" },
  );

  return xpEarned;
}

export async function saveLessonReview(
  userId: string,
  lessonId: string,
  score: number,
  passed: boolean,
  missedQuestionIds: string[],
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.from("lesson_reviews").insert({
    user_id: userId,
    lesson_id: lessonId,
    score,
    passed,
    missed_question_ids: missedQuestionIds,
  });
}

export async function completeOnboarding(
  userId: string,
  data: {
    displayName: string;
    username: string;
    skillLevel: SkillLevel;
    referralSource: string;
  },
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { error: "Supabase not configured" };

  const displayName = data.displayName.trim();
  if (displayName.length < 2 || displayName.length > 40) {
    return { error: "Display names must be 2-40 characters." };
  }

  const username = data.username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return { error: "Usernames must be 3-20 letters, numbers, or underscores." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      username,
      skill_level: data.skillLevel,
      referral_source: data.referralSource,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  return { error: error?.message ?? null };
}

export async function searchUsersByUsername(query: string, excludeId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || query.length < 2) return [];

  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, username, avatar_url, total_xp, current_streak")
    .ilike("username", `%${query.toLowerCase()}%`)
    .neq("id", excludeId)
    .eq("onboarding_completed", true)
    .limit(8);

  return (data ?? []) as FriendProfile[];
}

export async function sendFriendRequest(requesterId: string, addresseeId: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { error: "Not configured" };

  const { error } = await supabase.from("friendships").insert({
    requester_id: requesterId,
    addressee_id: addresseeId,
    status: "pending",
  });

  return { error: error?.message ?? null };
}

export async function respondToFriendRequest(
  friendshipId: string,
  status: "accepted" | "declined",
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { error: "Not configured" };

  const { error } = await supabase
    .from("friendships")
    .update({ status })
    .eq("id", friendshipId);

  return { error: error?.message ?? null };
}

export async function loadFriendships(userId: string): Promise<Friendship[]> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("friendships")
    .select(
      `
      id,
      requester_id,
      addressee_id,
      status,
      requester:profiles!friendships_requester_id_fkey(id, display_name, username, avatar_url, total_xp, current_streak),
      addressee:profiles!friendships_addressee_id_fkey(id, display_name, username, avatar_url, total_xp, current_streak)
    `,
    )
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  return (data ?? []).map((row: {
    id: string;
    requester_id: string;
    addressee_id: string;
    status: string;
    requester: FriendProfile;
    addressee: FriendProfile;
  }) => {
    const isRequester = row.requester_id === userId;
    const friend = isRequester ? row.addressee : row.requester;
    return {
      id: row.id as string,
      requester_id: row.requester_id as string,
      addressee_id: row.addressee_id as string,
      status: row.status as Friendship["status"],
      friend: friend as FriendProfile,
    };
  });
}

export async function loadFriendsLeaderboard(userId: string, profile: UserProfile) {
  const friendships = await loadFriendships(userId);
  const accepted = friendships.filter((f) => f.status === "accepted" && f.friend);

  const entries = [
    {
      id: userId,
      name: profile.display_name ?? profile.username ?? "You",
      username: profile.username,
      avatar_url: profile.avatar_url,
      xp: profile.total_xp,
      streak: profile.current_streak,
      current: true,
    },
    ...accepted.map((f) => ({
      id: f.friend!.id,
      name: f.friend!.display_name ?? f.friend!.username ?? "Friend",
      username: f.friend!.username,
      avatar_url: f.friend!.avatar_url,
      xp: f.friend!.total_xp,
      streak: f.friend!.current_streak,
      current: false,
    })),
  ];

  return entries.sort((a, b) => b.xp - a.xp);
}

export type SkillLevel = "beginner" | "intermediate" | "advanced";

export type UserProfile = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  level: number;
  skill_level: SkillLevel | null;
  referral_source: string | null;
  onboarding_completed: boolean;
  last_activity_date: string | null;
};

export type UserHearts = {
  user_id: string;
  current_hearts: number;
  max_hearts: number;
  last_regeneration_at: string;
};

export type Progress = {
  xp: number;
  streak: number;
  hearts: number;
  completedLessons: string[];
};

export type QuestionType =
  | "recognition"
  | "understanding"
  | "application"
  | "calculation"
  | "scenario"
  | "challenge"
  | "review";

export type StoredQuestion = {
  id: string;
  lesson_id: string;
  concept_id: string;
  type: QuestionType;
  difficulty: number;
  question_text: string;
  choices: string[];
  correct_answer: string;
  explanation: string;
  source: "ai" | "programmed";
};

export type QuestMetric =
  | "lessons_completed"
  | "xp_earned"
  | "correct_answers"
  | "high_accuracy_lessons"
  | "reviews_completed"
  | "calculator_questions"
  | "new_concepts"
  | "streak_maintained"
  | "unit_reviews"
  | "weak_concepts_mastered"
  | "practice_minutes"
  | "challenge_lessons"
  | "no_heart_loss_lessons";

export type DailyQuest = {
  id: string;
  template_id: string;
  title: string;
  description: string;
  metric: QuestMetric;
  target: number;
  progress: number;
  completed_at: string | null;
};

export type QuestionResult = {
  questionId: string;
  lessonId: string;
  conceptId: string;
  correct: boolean;
  responseTimeMs: number;
};

export type FriendProfile = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  total_xp: number;
  current_streak: number;
};

export type Friendship = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "declined";
  friend?: FriendProfile;
};

export type DailyActivity = {
  xp_earned: number;
  lessons_completed: number;
  perfect_answers: number;
};

export type AchievementDef = {
  id: string;
  title: string;
  detail: string;
  icon: string;
  color: string;
  check: (ctx: AchievementContext) => boolean;
};

export type AchievementContext = {
  completedLessons: string[];
  streak: number;
  totalXp: number;
  unlockedIds: Set<string>;
};

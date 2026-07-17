"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BadgeCheck,
  Banknote,
  BarChart3,
  BookOpen,
  Check,
  CircleUserRound,
  Crown,
  Calculator as CalculatorIcon,
  Flame,
  Gem,
  Gift,
  Heart,
  Home,
  LockKeyhole,
  Medal,
  Moon,
  NodeCrown,
  NodeLockKeyhole,
  NodePlay,
  NodeStar,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "@/components/peylo-icons";
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { FriendsView } from "@/components/friends-view";
import { countUnlocked, getUnlockedAchievements } from "@/lib/achievements";
import { playAnswerSound } from "@/lib/answer-sounds";
import { type Lesson, type Unit } from "@/lib/curriculum";
import { calculateExpression } from "@/lib/calculator";
import { getAnalytics } from "@/lib/analytics";
import {
  PASSING_ACCURACY,
  scoreResults,
} from "@/lib/learning";
import {
  getLessonState,
  initials,
  xpProgressInLevel,
} from "@/lib/progress-utils";
import type {
  DailyQuest,
  Progress,
  QuestionResult,
  StoredQuestion,
  UserProfile,
} from "@/lib/types";
import {
  incrementDailyQuestMetrics,
  loadCurriculum,
  loadDailyQuests,
  loadFriendsLeaderboard,
  loadLessonQuestions,
  loadProgress,
  loadUnlockedAchievements,
  recordQuestionResults,
  saveLessonComplete,
  saveLessonReview,
  signOut,
  spendHeart,
} from "@/lib/user-data";

type Tab = "learn" | "friends" | "quests" | "achievements" | "profile";
type Theme = "light" | "dark";

const navItems: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "learn", label: "Learn", icon: BookOpen },
  { id: "friends", label: "Friends", icon: Users },
  { id: "quests", label: "Quests", icon: Target },
  { id: "achievements", label: "Achievements", icon: Award },
  { id: "profile", label: "Profile", icon: CircleUserRound },
];

const desktopNavItems = navItems.filter((item) => item.id !== "profile");
// const DISCORD_INVITE_URL = "https://discord.gg/XeGGqY9E98";

const achievementIcons = {
  banknote: Banknote,
  flame: Flame,
  crown: Crown,
  chart: BarChart3,
  sparkles: Sparkles,
  trophy: Trophy,
} as const;

const xpChestsEnabled = false;

function currentUnitNodeColor(color: string) {
  return `color-mix(in srgb, ${color} 88%, #000)`;
}

type LessonOutcome = {
  score: number;
  results: QuestionResult[];
  missedQuestionIds: string[];
  heartsLost: number;
  usedCalculator: boolean;
};

function ConstructionLucideIcon({
  size = 24,
  strokeWidth = 2,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
    >
      <path d="M2 18h20" />
      <path d="M4 18 9 7h6l5 11" />
      <path d="M9 7V4h6v3" />
      <path d="M8 11h8" />
      <path d="M6.5 15h11" />
    </svg>
  );
}

type PeyloAppProps = {
  userId: string;
  profile: UserProfile | null;
  onProfileUpdate: () => void;
};

export function PeyloApp({ userId, profile, onProfileUpdate }: PeyloAppProps) {
  const [activeTab, setActiveTab] = useState<Tab>("learn");
  const [theme, setTheme] = useState<Theme>("light");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [progress, setProgress] = useState<Progress>({
    xp: 0,
    streak: 0,
    hearts: 10,
    completedLessons: [],
  });
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [friendRank, setFriendRank] = useState<number | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [curriculum, setCurriculum] = useState<Unit[]>([]);
  const [curriculumError, setCurriculumError] = useState(false);
  const pageScrollRef = useRef<HTMLDivElement | null>(null);
  const pageScrollPositionsRef = useRef<Record<Tab, number>>({
    learn: 0,
    friends: 0,
    quests: 0,
    achievements: 0,
    profile: 0,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [heartNotice, setHeartNotice] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("peylo-theme");
    const nextTheme: Theme = savedTheme === "light" ? "light" : "dark";
    const nextSoundEnabled =
      window.localStorage.getItem("peylo-sound-enabled") !== "false";
    document.documentElement.dataset.theme = nextTheme;
    const frame = window.requestAnimationFrame(() => {
      setTheme(nextTheme);
      setSoundEnabled(nextSoundEnabled);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function changeTheme(nextTheme: Theme) {
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("peylo-theme", nextTheme);
  }

  function changeSoundEnabled(enabled: boolean) {
    setSoundEnabled(enabled);
    window.localStorage.setItem("peylo-sound-enabled", String(enabled));
  }

  async function refreshData() {
    const [prog, achievements, quests] = await Promise.all([
      loadProgress(userId),
      loadUnlockedAchievements(userId),
      loadDailyQuests(userId),
    ]);
    setProgress(prog);
    setUnlockedIds(achievements);
    setDailyQuests(quests);

    if (profile) {
      const board = await loadFriendsLeaderboard(userId, profile);
      const rank = board.findIndex((e) => e.current) + 1;
      setFriendRank(board.length > 1 ? rank : null);
    }
  }

  useEffect(() => {
    let active = true;

    async function load() {
      const [prog, achievements, quests, loadedCurriculum] = await Promise.all([
        loadProgress(userId),
        loadUnlockedAchievements(userId),
        loadDailyQuests(userId),
        loadCurriculum(),
      ]);
      if (!active) return;

      setProgress(prog);
      setUnlockedIds(achievements);
      setDailyQuests(quests);
      setCurriculum(loadedCurriculum);
      setCurriculumError(false);

      if (profile) {
        const board = await loadFriendsLeaderboard(userId, profile);
        if (!active) return;
        const rank = board.findIndex((e) => e.current) + 1;
        setFriendRank(board.length > 1 ? rank : null);
      }
      setLoading(false);
    }

    void load().catch(() => {
      if (!active) return;
      setCurriculumError(true);
      setLoading(false);
    });
    getAnalytics();
    return () => {
      active = false;
    };
  }, [userId, profile]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void loadProgress(userId).then(setProgress);
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [userId]);

  useEffect(() => {
    if (!heartNotice) return;
    const timeout = window.setTimeout(() => setHeartNotice(false), 4_000);
    return () => window.clearTimeout(timeout);
  }, [heartNotice]);

  useEffect(() => {
    if (!activeLesson) return;

    const previousOverflow = document.body.style.overflow;
    const previousOverscrollBehavior = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscrollBehavior;
    };
  }, [activeLesson]);

  async function completeLesson(lesson: Lesson, outcome: LessonOutcome) {
    const { score, results, missedQuestionIds, heartsLost, usedCalculator } = outcome;
    await recordQuestionResults(userId, lesson.id, results);

    const passed = score >= PASSING_ACCURACY;
    await saveLessonReview(userId, lesson.id, score, passed, missedQuestionIds);
    if (!passed) {
      await incrementDailyQuestMetrics(userId, {
        correct_answers: results.filter((result) => result.correct).length,
        calculator_questions: usedCalculator ? 1 : 0,
      });
      await refreshData();
      return;
    }

    const alreadyComplete = progress.completedLessons.includes(lesson.id);
    const baseXpEarned = alreadyComplete ? 5 : lesson.xp;

    const xpEarned = await saveLessonComplete(
      userId,
      lesson.id,
      baseXpEarned,
      score,
      alreadyComplete,
    );

    const next: Progress = {
      ...progress,
      xp: progress.xp + xpEarned,
      completedLessons: alreadyComplete
        ? progress.completedLessons
        : [...progress.completedLessons, lesson.id],
    };
    setProgress(next);
    await incrementDailyQuestMetrics(userId, {
      lessons_completed: alreadyComplete ? 0 : 1,
      xp_earned: xpEarned,
      correct_answers: results.filter((result) => result.correct).length,
      high_accuracy_lessons: score >= 90 ? 1 : 0,
      reviews_completed: lesson.kind === "review" ? 1 : 0,
      calculator_questions: usedCalculator ? 1 : 0,
      new_concepts: alreadyComplete ? 0 : 1,
      streak_maintained: 1,
      unit_reviews: lesson.kind === "review" ? 1 : 0,
      challenge_lessons: lesson.kind === "checkpoint" ? 1 : 0,
      no_heart_loss_lessons: heartsLost === 0 ? 1 : 0,
    });

    getAnalytics()?.capture("lesson_completed", {
      lesson_id: lesson.id,
      xp_earned: xpEarned,
    });

    onProfileUpdate();
    refreshData();
  }

  const levelInfo = xpProgressInLevel(progress.xp);
  const lessonModalOpen = Boolean(activeLesson);

  function startLesson(lesson: Lesson) {
    setMenuOpen(false);
    if (progress.hearts <= 0) {
      setHeartNotice(true);
      return;
    }
    setActiveLesson(lesson);
  }

  function changeTab(tab: Tab) {
    const scrollContainer = pageScrollRef.current;
    if (scrollContainer) {
      pageScrollPositionsRef.current[activeTab] = scrollContainer.scrollTop;
    }

    setActiveTab(tab);
    window.requestAnimationFrame(() => {
      const nextContainer = pageScrollRef.current;
      if (nextContainer) {
        nextContainer.scrollTop = pageScrollPositionsRef.current[tab] ?? 0;
      }
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <div className="size-8 animate-pulse rounded-full bg-[var(--primary)]" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--background)]">
      <div
        aria-hidden={lessonModalOpen}
        className={lessonModalOpen ? "invisible pointer-events-none" : ""}
      >
        <TopMobileBar
          progress={progress}
          level={levelInfo.level}
        />
        <DesktopSidebar active={activeTab} onChange={changeTab} />

        <div className="h-[calc(100dvh-64px)] overflow-hidden md:h-dvh md:pl-[232px] xl:pr-[330px]">
          <div
            ref={pageScrollRef}
            className="mx-auto h-full max-w-[760px] overflow-y-auto overscroll-contain px-4 pb-24 pt-3 sm:px-6 md:px-8 md:pb-12 md:pt-6"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
              >
                {activeTab === "learn" && (
                  <LearnView
                    progress={progress}
                    units={curriculum}
                    curriculumError={curriculumError}
                    onStartLesson={startLesson}
                    scrollContainerRef={pageScrollRef}
                  />
                )}
                {activeTab === "friends" && profile && (
                  <FriendsView userId={userId} profile={profile} />
                )}
                {activeTab === "quests" && (
                  <QuestsView progress={progress} quests={dailyQuests} />
                )}
                {activeTab === "achievements" && (
                  <AchievementsView
                    progress={progress}
                    unlockedIds={unlockedIds}
                  />
                )}
                {activeTab === "profile" && profile && (
                  <ProfileView
                    profile={profile}
                    progress={progress}
                    levelInfo={levelInfo}
                    friendRank={friendRank}
                    unlockedCount={countUnlocked({
                      completedLessons: progress.completedLessons,
                      streak: progress.streak,
                      totalXp: progress.xp,
                      unlockedIds,
                    })}
                    theme={theme}
                    onThemeChange={changeTheme}
                    soundEnabled={soundEnabled}
                    onSoundEnabledChange={changeSoundEnabled}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <RightRail
          progress={progress}
          quests={dailyQuests}
          friendRank={friendRank}
        />
        <MobileNav active={activeTab} onChange={changeTab} />
      </div>

      <>
        {activeLesson && (
          <LessonRunner
            key={`lesson-${activeLesson.id}`}
            lesson={activeLesson}
            userId={userId}
            startingHearts={progress.hearts}
            soundEnabled={soundEnabled}
            onHeartsChange={(hearts) =>
              setProgress((current) => ({ ...current, hearts }))
            }
            onClose={() => setActiveLesson(null)}
            onComplete={(outcome) => {
              const completedLesson = activeLesson;
              setActiveLesson(null);
              void completeLesson(completedLesson, outcome);
            }}
          />
        )}
        {menuOpen && !lessonModalOpen && (
          <MobileMenu
            key="mobile-menu"
            active={activeTab}
            onChange={(tab) => {
              changeTab(tab);
              setMenuOpen(false);
            }}
            onClose={() => setMenuOpen(false)}
          />
        )}
        {heartNotice && !lessonModalOpen && (
          <div className="fixed left-1/2 top-5 z-[80] -translate-x-1/2 rounded-2xl border-2 border-[var(--red-stroke)] bg-[var(--surface)] px-5 py-3 text-center text-sm font-extrabold text-[var(--error)] shadow-[0_5px_0_var(--red-shadow)]">
            No hearts left. One heart returns every 10 minutes.
          </div>
        )}
      </>
    </main>
  );
}

function Brand() {
  return (
    <div className="flex justify-center items-center gap-3">
      <span className="text-[36px] font-black tracking-normal text-[var(--primary)]">
        peylo
      </span>
    </div>
  );
}

function DesktopSidebar({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <aside
      className="fixed inset-y-0 left-0 z-20 hidden w-[232px] flex-col bg-[var(--surface-elevated)] px-4 py-7 md:flex"
      style={{ borderRight: "1px solid color-mix(in srgb, var(--nav-stroke) 28%, transparent)" }}
    >
      <div className="px-3">
        <Brand />
      </div>
      <nav aria-label="Primary" className="mt-10 space-y-2">
        {desktopNavItems.map((item) => {
          const Icon = item.icon;
          const selected = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              className={`focus-ring flex w-full items-center gap-4 rounded-full border-2 px-4 py-3 text-left text-sm font-black tracking-normal transition ${
                selected
                  ? "border-[var(--button-stroke)] bg-[var(--button-active-face)] text-[var(--button-active-text)] shadow-[0_4px_0_var(--button-shadow)] hover:translate-y-[1px] hover:shadow-[0_3px_0_var(--button-shadow)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--button-shadow)]"
                  : "border-transparent bg-transparent text-[var(--text-primary)] hover:text-[var(--primary)]"
              }`}
            >
              <Icon size={34} />
              {item.label}
            </button>
          );
        })}
        {/* <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noreferrer"
          className="focus-ring flex w-full items-center gap-4 rounded-full border-2 border-[var(--button-stroke)] bg-[var(--button-face)] px-4 py-3 text-left text-sm font-black tracking-normal text-[var(--text-primary)] shadow-[0_4px_0_var(--button-shadow)] transition hover:translate-y-[1px] hover:bg-[var(--button-face-hover)] hover:shadow-[0_3px_0_var(--button-shadow)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--button-shadow)]"
        >
          <MessageCircle size={24} strokeWidth={2.4} />
          Discord
        </a> */}
      </nav>
      <button
        type="button"
        onClick={() => onChange("profile")}
        className={`focus-ring mt-auto flex w-full items-center gap-4 rounded-full border-2 px-4 py-3 text-left text-sm font-black tracking-normal transition ${
          active === "profile"
            ? "border-[var(--button-stroke)] bg-[var(--button-active-face)] text-[var(--button-active-text)] shadow-[0_4px_0_var(--button-shadow)] hover:translate-y-[1px] hover:shadow-[0_3px_0_var(--button-shadow)] active:translate-y-[3px] active:shadow-[0_1px_0_var(--button-shadow)]"
            : "border-transparent bg-transparent text-[var(--text-primary)] hover:text-[var(--primary)]"
        }`}
      >
        <CircleUserRound size={34} />
        Profile
      </button>
    </aside>
  );
}

function TopMobileBar({
  progress,
  level,
}: {
  progress: Progress;
  level: number;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b-2 border-[var(--nav-stroke)] bg-[var(--topbar)] px-4 backdrop-blur md:hidden">
      <div className="flex items-center gap-3">
        <span className="text-[22px] font-black tracking-[-0.04em] text-[var(--primary)]">
          peylo
        </span>
        <span className="rounded-xl border-2 border-[var(--nav-stroke)] bg-[var(--surface)] px-3 py-2 text-xs font-extrabold text-[var(--secondary)]">
          LEVEL {level}
        </span>
      </div>
      <div className="flex items-center gap-4 text-sm font-extrabold">
        <span className="flex items-center gap-1.5 text-[var(--warning)]">
          <Flame size={22} fill="currentColor" /> {progress.streak}
        </span>
        <span className="flex items-center gap-1.5 text-[var(--error)]">
          <Heart size={21} fill="currentColor" /> {progress.hearts}
        </span>
        <span className="flex items-center gap-1.5 text-[var(--secondary)]">
          <Zap size={22} fill="currentColor" /> {progress.xp}
        </span>
      </div>
    </header>
  );
}

function MobileNav({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 flex h-[85px] items-center justify-around border-t-2 border-[var(--nav-stroke)] bg-[var(--surface-elevated)] px-2 pb-8 md:hidden"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const selected = active === item.id;
        return (
          <button
            key={item.id}
            aria-label={item.label}
            onClick={() => onChange(item.id)}
            className={`focus-ring flex min-w-[58px] flex-col items-center gap-1 rounded-2xl border-2 px-2 py-2 text-[10px] font-extrabold uppercase shadow-[0_3px_0_var(--button-shadow)] ${
              selected
                ? "border-[var(--button-stroke)] bg-[var(--button-active-face)] text-[var(--button-active-text)]"
                : "border-[var(--button-stroke)] bg-[var(--button-face)] text-[var(--text-secondary)]"
            }`}
          >
            <Icon size={31} />
         
          </button>
        );
      })}
    </nav>
  );
}

function MobileMenu({
  active,
  onChange,
  onClose,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-[var(--overlay)] md:hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: -280 }}
        animate={{ x: 0 }}
        exit={{ x: -280 }}
        transition={{ type: "spring", damping: 28, stiffness: 330 }}
        className="h-full w-[280px] border-r-2 border-[var(--nav-stroke)] bg-[var(--surface-elevated)] p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <Brand />
          <button aria-label="Close menu" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="mt-8 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onChange(item.id)}
                className={`flex w-full items-center gap-4 rounded-full border-2 px-4 py-3 font-black ${
                  active === item.id
                    ? "border-[var(--button-stroke)] bg-[var(--button-active-face)] text-[var(--button-active-text)] shadow-[0_4px_0_var(--button-shadow)]"
                    : "border-transparent bg-transparent text-[var(--text-primary)]"
                }`}
              >
                <Icon size={34} />
                {item.label}
              </button>
            );
          })}
        </div>
      </motion.aside>
    </motion.div>
  );
}

function RightRail({
  progress,
  quests,
  friendRank,
}: {
  progress: Progress;
  quests: DailyQuest[];
  friendRank: number | null;
}) {
  return (
    <aside className="fixed bottom-6 right-6 top-6 hidden w-[330px] overflow-y-auto rounded-[24px] bg-[var(--background)] px-5 py-6 xl:block">
      <div className="flex justify-between rounded-[22px] border-2 border-[var(--amber-stroke)] bg-[var(--surface)] px-4 py-3 shadow-[0_5px_0_var(--amber-shadow)]">
        <StatMini icon={Flame} value={progress.streak} color="#E5C07B" />
        <StatMini icon={Heart} value={progress.hearts} color="#E06C75" />
        <StatMini icon={Zap} value={progress.xp} color="#61AFEF" />
      </div>
      <div className="app-card mt-5 overflow-hidden p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-[var(--text-bright)]">Daily quests</h2>
        </div>
        <div className="mt-5 space-y-5">
          {quests.map((quest, index) => (
            <QuestRow
              key={quest.id}
              label={quest.description}
              value={quest.progress}
              max={quest.target}
              icon={[Zap, BookOpen, Target][index] ?? Target}
            />
          ))}
        </div>
      </div>
      <div className="app-card mt-5 p-5">
        <div className="flex items-start gap-3">
          <div>
            <p className="font-extrabold text-[var(--text-bright)]">Friends</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {friendRank
                ? `You're #${friendRank} among friends`
                : "Add friends to compete"}
            </p>
          </div>
        </div>
      </div>
      <div className="app-card mt-5 p-4">
        <p className="text-sm font-semibold leading-5 text-[var(--text-primary)]">
          One quick lesson keeps your{" "}
          <span className="font-extrabold text-[var(--warning)]">
            {progress.streak} day streak
          </span>{" "}
          alive!
        </p>
      </div>
    </aside>
  );
}

function StatMini({
  icon: Icon,
  value,
  color,
}: {
  icon: typeof Flame;
  value: number | string;
  color: string;
}) {
  return (
    <span className="flex items-center gap-2 font-extrabold" style={{ color }}>
      <Icon
        size={27}
        style={{ "--peylo-icon-ink": color } as CSSProperties}
      />
      {value}
    </span>
  );
}

function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="mb-6">
      <h1 className="mt-2 text-3xl font-black tracking-[-0.035em] text-[var(--text-bright)] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-xl text-[15px] leading-6 text-[var(--text-secondary)]">
        {description}
      </p>
    </header>
  );
}
function LearnView({
  progress,
  units,
  curriculumError,
  onStartLesson,
  scrollContainerRef,
}: {
  progress: Progress;
  units: Unit[];
  curriculumError: boolean;
  onStartLesson: (lesson: Lesson) => void;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}) {
  const allLessons = units.flatMap((unit) => unit.lessons);
  const hasAutoScrolledRef = useRef(false);

  function scrollToCurrentLesson({ markAutoScrolled = false } = {}) {
    if (allLessons.length === 0) return;
    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer) return;
    const lessonStates = allLessons.map((lesson) =>
      getLessonState(lesson, progress.completedLessons, allLessons),
    );
    const currentIndex = lessonStates.findIndex((state) => state === "current");
    const lastCompleteIndex = lessonStates.findLastIndex(
      (state) => state === "complete",
    );
    const anchorIndex =
      currentIndex > 0
        ? currentIndex - 1
        : currentIndex === 0
          ? 0
          : Math.max(0, lastCompleteIndex - 1);
    const anchorLesson = allLessons[anchorIndex];
    if (!anchorLesson) return;

    const anchor = Array.from(
      scrollContainer.querySelectorAll<HTMLElement>("[data-lesson-id]"),
    ).find((element) => element.dataset.lessonId === anchorLesson.id);
    if (!anchor) return;

    const unitCard = anchor
      .closest("section")
      ?.querySelector<HTMLElement>("[data-unit-card]");
    const stickyTop = window.innerWidth >= 768 ? 24 : window.innerWidth >= 640 ? 16 : 12;
    const bannerGap = window.innerWidth >= 768 ? 34 : 26;
    const topOffset = stickyTop + (unitCard?.offsetHeight ?? 0) + bannerGap;

    if (markAutoScrolled) {
      hasAutoScrolledRef.current = true;
    }
    const anchorRect = anchor.getBoundingClientRect();
    const containerRect = scrollContainer.getBoundingClientRect();
    const targetTop = Math.max(
      0,
      scrollContainer.scrollTop + anchorRect.top - containerRect.top - topOffset,
    );
    scrollContainer.scrollTo({ top: targetTop, behavior: "auto" });
  }

  useEffect(() => {
    if (hasAutoScrolledRef.current || allLessons.length === 0) return;

    function handleFocus() {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() =>
          scrollToCurrentLesson({ markAutoScrolled: true }),
        );
      });
    }

    window.addEventListener("focus", handleFocus, { once: true });
    if (document.hasFocus()) {
      handleFocus();
    }

    return () => window.removeEventListener("focus", handleFocus);
  }, [allLessons, progress.completedLessons, scrollContainerRef]);
  
  return (
    <>
      <section aria-label="Learning path">
        {curriculumError && (
          <div className="app-card p-5 text-sm font-semibold text-[var(--error)]">
            The curriculum could not be loaded from the database.
          </div>
        )}
        {units.map((unit) => (
          <UnitPath
            key={unit.id}
            unit={unit}
            allLessons={allLessons}
            completed={progress.completedLessons}
            onStartLesson={onStartLesson}
            onScrollToCurrentLesson={scrollToCurrentLesson}
          />
        ))}
      </section>
    </>
  );
}

function UnitPath({
  unit,
  allLessons,
  completed,
  onStartLesson,
  onScrollToCurrentLesson,
}: {
  unit: Unit;
  allLessons: Lesson[];
  completed: string[];
  onStartLesson: (lesson: Lesson) => void;
  onScrollToCurrentLesson: () => void;
}) {
  const visibleLessons = unit.lessons;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [overlayPosition, setOverlayPosition] = useState<{ left: number; top: number } | null>(null);
  const pathRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lessonStates = visibleLessons.map((lesson) =>
    getLessonState(lesson, completed, allLessons),
  );
  const currentIndex = lessonStates.findIndex((state) => state === "current");
  const lastCompleteIndex = lessonStates.findLastIndex(
    (state) => state === "complete",
  );
  const pathStopIndex = currentIndex >= 0 ? currentIndex : lastCompleteIndex;
  const pathProgress =
    pathStopIndex < 0
      ? "0%"
      : visibleLessons.length <= 1
        ? "100%"
        : `${((pathStopIndex + 1) / visibleLessons.length) * 100}%`;

  function updateOverlayPosition(index: number) {
    const node = nodeRefs.current[index];
    if (!node) return;

    const rect = node.getBoundingClientRect();
    setOverlayPosition({
      left: rect.left + rect.width / 2,
      top: rect.bottom + 16,
    });
  }

  useEffect(() => {
    if (selectedIndex === null) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !pathRef.current?.contains(target) &&
        !overlayRef.current?.contains(target)
      ) {
        setSelectedIndex(null);
        setOverlayPosition(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [selectedIndex]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const activeIndex = selectedIndex;

    updateOverlayPosition(activeIndex);

    function handleViewportChange() {
      updateOverlayPosition(activeIndex);
    }

    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);
    return () => {
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [selectedIndex]);

  const selectedLesson = selectedIndex === null ? null : visibleLessons[selectedIndex];
  const selectedState = selectedIndex === null ? null : lessonStates[selectedIndex];
  const selectedPrerequisiteLocked =
    selectedIndex !== null && selectedIndex !== 0 && selectedState === "locked";
  const selectedUnderConstruction = selectedLesson?.isReady === false;
  const selectedLocked =
    selectedIndex !== null &&
    selectedState !== null &&
    (selectedUnderConstruction ||
      selectedPrerequisiteLocked);
  const unitUnderConstruction = visibleLessons.some((lesson) => lesson.isReady === false);

  return (
    <section className="mb-10" aria-labelledby={`section-${unit.id}`}>
      <div
        data-unit-card
        role="button"
        tabIndex={0}
        aria-label={`Scroll ${unit.title} to current lesson`}
        onClick={onScrollToCurrentLesson}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onScrollToCurrentLesson();
          }
        }}
        className="focus-ring sticky top-3 z-30 cursor-pointer overflow-hidden rounded-2xl border-2 border-b-4 px-5 py-5 text-[#21252B] shadow-[0_5px_0_var(--unit-card-shadow)] transition hover:translate-y-[1px] hover:shadow-[0_4px_0_var(--unit-card-shadow)] active:translate-y-[3px] active:shadow-[0_2px_0_var(--unit-card-shadow)] sm:top-4 sm:px-6 md:top-2"
        style={{
          backgroundColor: unit.color,
          borderColor: `color-mix(in srgb, ${unit.color} 72%, var(--unit-card-stroke))`,
          borderBottomColor: `color-mix(in srgb, ${unit.color} 66%, var(--unit-card-shadow))`,
        }}
      >
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-light opacity-75">
              Unit {unit.number}
            </p>
            <h2 id={`section-${unit.id}`} className="mt-1 text-xl font-black sm:text-2xl">
              {unit.title}
            </h2>
            <p className="mt-1 text-sm font-semibold opacity-80">
              {unit.description}
            </p>
            {unitUnderConstruction && (
              <div className="mt-3 inline-flex max-w-full rounded-lg bg-[#21252B]/12 px-3 py-1.5 text-xs font-black uppercase text-[#21252B]">
                Under construction
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        ref={pathRef}
        className="relative mx-auto max-w-[460px] py-8"
        onClick={() => setSelectedIndex(null)}
        style={
          {
            "--path-progress": pathProgress,
            "--path-color": unit.color,
          } as CSSProperties
        }
      >
        <div className="lesson-path-line" />
        <div className="relative z-10 flex flex-col items-center gap-8">
          {visibleLessons.map((lesson, index) => {
            const state = lessonStates[index];
            const isComplete = state === "complete";
            const isCurrent = state === "current";
            const isUnitStart = index === 0;
            const underConstruction = lesson.isReady === false;
            const canSkipHere = isUnitStart && !isComplete && !isCurrent;
            const prerequisiteLocked = !isUnitStart && state === "locked";
            const locked = underConstruction || prerequisiteLocked;
            const wave = [0, -48, -82, -48, 0, 48, 82, 48];
            const offset = wave[index % wave.length];
            const selected = selectedIndex === index;
            const showXpChest = xpChestsEnabled && (index + 1) % 6 === 0;
            const chestUnlocked = visibleLessons
              .slice(0, index + 1)
              .every((lessonInRange) => completed.includes(lessonInRange.id));
            const chestOffset = wave[(index + 2) % wave.length] * 0.72;

            return (
              <Fragment key={lesson.id}>
              <div
                className="relative flex flex-col items-center"
                data-lesson-id={lesson.id}
                onClick={(event) => event.stopPropagation()}
                style={{ transform: `translateX(${offset}px)` }}
              >
                {(isCurrent || canSkipHere) && (
                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 3 }}
                    className="absolute -right-22 whitespace-nowrap rounded-lg bg-[var(--text-bright)] px-3 py-1.5 text-xs font-black uppercase text-[var(--surface)]"
                  >
                    {canSkipHere ? "Skip here?" : "You\u2019re here"}
                  </motion.div>
                )}
                <button
                  ref={(node) => {
                    nodeRefs.current[index] = node;
                  }}
                  type="button"
                  aria-disabled={locked}
                  aria-expanded={selected}
                  onClick={() => {
                    if (selected) {
                      setSelectedIndex(null);
                      setOverlayPosition(null);
                      return;
                    }

                    setSelectedIndex(index);
                    window.requestAnimationFrame(() => updateOverlayPosition(index));
                  }}
                  aria-label={`${lesson.title}${underConstruction ? ", under construction" : locked ? ", locked" : ""}`}
                  style={
                    !locked
                      ? {
                          backgroundColor: isCurrent
                            ? currentUnitNodeColor(unit.color)
                            : unit.color,
                          borderColor: isCurrent
                            ? "var(--node-current-stroke)"
                            : isComplete
                              ? "var(--node-complete-stroke)"
                              : "var(--node-stroke)",
                          color: "#ffffff",
                        }
                      : undefined
                  }
                  className={`focus-ring relative flex size-[84px] items-center justify-center rounded-full shadow-[0_7px_0_var(--node-shadow)] transition hover:translate-y-[2px] hover:shadow-[0_5px_0_var(--node-shadow)] active:translate-y-[4px] active:shadow-[0_3px_0_var(--node-shadow)] ${
                    locked
                      ? "border-[var(--node-locked-stroke)] bg-[var(--node-locked-face)] text-[var(--text-secondary)] opacity-80 shadow-[0_7px_0_var(--node-locked-shadow)] hover:shadow-[0_5px_0_var(--node-locked-shadow)] active:shadow-[0_3px_0_var(--node-locked-shadow)]"
                      : ""
                  }`}
                >
                  {underConstruction ? (
                    <ConstructionLucideIcon size={42} strokeWidth={2.8} />
                  ) : prerequisiteLocked ? (
                    <NodeLockKeyhole size={41} />
                  ) : isComplete ? (
                    <Check
                      size={51}
                      strokeWidth={4}
                    />
                  ) : lesson.kind === "checkpoint" ? (
                    <NodeCrown size={47} fill="currentColor" />
                  ) : lesson.kind === "review" ? (
                    <NodeStar size={48} fill="currentColor" />
                  ) : (
                    <NodePlay size={44} fill="currentColor" />
                  )}
                </button>
              </div>
              {showXpChest && (
                <XpChestNode
                  unlocked={chestUnlocked}
                  style={{ transform: `translateX(${chestOffset}px)` }}
                />
              )}
              </Fragment>
            );
          })}
        </div>
      </div>
      {selectedLesson &&
        overlayPosition &&
        createPortal(
          <AnimatePresence>
            <motion.div
              ref={overlayRef}
              initial={{ opacity: 0, x: "-50%", y: -4, scale: 0.97 }}
              animate={{ opacity: 1, x: "-50%", y: 0, scale: 1 }}
              exit={{ opacity: 0, x: "-50%", y: -4, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className={`fixed z-[9999] w-[230px] rounded-[18px] border-2 p-4 text-center shadow-[0_5px_0_var(--card-shadow)] ${
                selectedLocked
                  ? "border-[var(--node-locked-stroke)] bg-[var(--node-locked-face)] text-[var(--text-secondary)] opacity-95"
                  : "border-[var(--card-stroke)] bg-[var(--surface)] text-[var(--text-primary)]"
              }`}
              style={{
                left: overlayPosition.left,
                top: overlayPosition.top,
              }}
            >
              <h3
                className={`text-base font-black ${
                  selectedLocked ? "text-[var(--text-secondary)]" : "text-[var(--text-bright)]"
                }`}
              >
                {selectedLesson.title}
              </h3>
              <button
                type="button"
                disabled={selectedLocked}
                onClick={() => {
                  setSelectedIndex(null);
                  setOverlayPosition(null);
                  onStartLesson(selectedLesson);
                }}
                className={`raised-button focus-ring mt-4 w-full px-4 py-2.5 text-sm ${
                  selectedLocked
                    ? "cursor-not-allowed bg-[var(--surface-elevated)] text-[var(--text-secondary)] [border-bottom-color:var(--button-shadow)]"
                    : "bg-[var(--primary)] text-white [border-bottom-color:var(--primary-dark)]"
                }`}
              >
                {selectedUnderConstruction ? "Under construction" : selectedLocked ? "Locked" : "Start"}
              </button>
            </motion.div>
          </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}

function XpChestNode({
  unlocked,
  style,
}: {
  unlocked: boolean;
  style?: CSSProperties;
}) {
  return (
    <div className="relative flex items-center justify-center" style={style}>
      <div
        className={`xp-chest-star ${unlocked ? "" : "is-locked"}`}
        aria-label={unlocked ? "XP chest unlocked" : "XP chest locked"}
        role="img"
      >
        <div
          className={`relative z-10 grid size-10 place-items-center rounded-[14px] border-2 bg-[var(--surface)] shadow-[0_3px_0_var(--amber-shadow)] ${
            unlocked ? "border-[var(--amber-stroke)]" : "border-[var(--node-locked-stroke)]"
          }`}
        >
          <Gift size={24} strokeWidth={3} />
        </div>
      </div>
    </div>
  );
}

function QuestsView({
  progress,
  quests,
}: {
  progress: Progress;
  quests: DailyQuest[];
}) {
  const colors = ["#61AFEF", "#98C379", "#E5C07B"];
  const icons = [Zap, BookOpen, Target];
  const allComplete = quests.length === 3 && quests.every((quest) => quest.progress >= quest.target);

  return (
    <>
      <PageHeader

        title="Daily quests"
        description="Complete all three to finish your daily tracker."
      />
      <div className="app-card mb-5 p-5">
        <p className="text-lg font-black text-[var(--text-bright)]">
          {progress.streak > 0
            ? `You're on a ${progress.streak} day roll!`
            : "Start a streak today!"}
        </p>
        <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
          Finish today&apos;s quests to complete your daily tracker.
        </p>
      </div>
      <div className="space-y-4">
        {quests.map((quest, index) => {
          const Icon = icons[index] ?? Target;
          const color = colors[index] ?? "#61AFEF";
          return (
            <div key={quest.title} className="app-card flex items-center gap-4 p-5">
              <div
                className="flex size-14 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: `${color}20`, color }}
              >
                <Icon size={34} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-extrabold text-[var(--text-bright)]">
                      {quest.title}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {quest.description}
                    </p>
                  </div>
                  <span
                    className="shrink-0 text-sm font-black"
                    style={{ color }}
                  >
                    {Math.min(quest.progress, quest.target)}/{quest.target}
                  </span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (quest.progress / quest.target) * 100)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-between rounded-2xl border-2 border-dashed border-[var(--amber-stroke)] p-5">
        <div className="flex items-center gap-3">
          <Gem
            className="text-[var(--secondary)]"
            size={27}
            fill={allComplete ? "currentColor" : "none"}
          />
          <div>
            <p className="font-extrabold text-[var(--text-bright)]">Daily tracker</p>
            <p className="text-sm text-[var(--text-secondary)]">Complete 3 quests</p>
          </div>
        </div>
        {allComplete ? (
          <Check className="text-[var(--primary)]" size={24} strokeWidth={3} />
        ) : (
          <LockKeyhole className="text-[var(--text-secondary)]" />
        )}
      </div>
    </>
  );
}

function AchievementsView({
  progress,
  unlockedIds,
}: {
  progress: Progress;
  unlockedIds: Set<string>;
}) {
  const ctx = {
    completedLessons: progress.completedLessons,
    streak: progress.streak,
    totalXp: progress.xp,
    unlockedIds,
  };
  const achievements = getUnlockedAchievements(ctx);
  const earned = achievements.filter((a) => a.unlocked).length;

  return (
    <>
      <PageHeader

        title="Achievements"
        description="Build strong money habits and collect badges along the way."
      />
      <div className="app-card mb-5 p-5">
        <p className="font-extrabold text-[var(--text-bright)]">
          {earned} badge{earned !== 1 ? "s" : ""} earned
        </p>
        <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
          Keep making smart money moves to unlock the full collection.
        </p>
      </div>
      <div className="mb-5 grid grid-cols-3 gap-3">
        <SummaryMetric value={String(earned)} label="Earned" />
        <SummaryMetric value={String(achievements.length)} label="Total" />
        <SummaryMetric
          value={`${Math.round((earned / achievements.length) * 100)}%`}
          label="Complete"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {achievements.map((achievement) => {
          const Icon =
            achievementIcons[achievement.icon as keyof typeof achievementIcons] ??
            Trophy;
          return (
            <div
              key={achievement.id}
              className={`app-card relative overflow-hidden p-5 ${
                achievement.unlocked ? "" : "opacity-60"
              }`}
            >
              {achievement.unlocked && (
                <BadgeCheck
                  className="absolute right-4 top-4 text-[var(--primary)]"
                  size={22}
                />
              )}
              <div
                className="flex size-16 items-center justify-center rounded-full border-[5px]"
                style={{
                  color: achievement.unlocked ? achievement.color : "#7F848E",
                  borderColor: achievement.unlocked
                    ? achievement.color
                    : "var(--node-locked-stroke)",
                  backgroundColor: achievement.unlocked
                    ? `${achievement.color}18`
                    : "var(--surface-elevated)",
                }}
              >
                {achievement.unlocked ? (
                  <Icon size={35} />
                ) : (
                  <LockKeyhole size={27} />
                )}
              </div>
              <h2 className="mt-4 font-black text-[var(--text-bright)]">
                {achievement.title}
              </h2>
              <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
                {achievement.detail}
              </p>
            </div>
          );
        })}
      </div>
    </>
  );
}

function ProfileView({
  profile,
  progress,
  levelInfo,
  friendRank,
  unlockedCount,
  theme,
  onThemeChange,
  soundEnabled,
  onSoundEnabledChange,
}: {
  profile: UserProfile;
  progress: Progress;
  levelInfo: ReturnType<typeof xpProgressInLevel>;
  friendRank: number | null;
  unlockedCount: number;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  soundEnabled: boolean;
  onSoundEnabledChange: (enabled: boolean) => void;
}) {
  async function handleSignOut() {
    await signOut();
    window.location.href = "/";
  }

  return (
    <>
      <PageHeader

        title="Profile"
        description="See how your daily learning compounds over time."
      />
      <div className="app-card flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-left">
        {profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.avatar_url}
            alt=""
            className="size-24 shrink-0 rounded-full border-[6px] border-[var(--primary)] object-cover"
          />
        ) : (
          <div className="flex size-24 shrink-0 items-center justify-center rounded-full border-[6px] border-[var(--primary)] bg-[var(--surface-elevated)] text-2xl font-black text-[var(--text-bright)]">
            {initials(profile.display_name ?? profile.username)}
          </div>
        )}
        <div className="flex-1">
          <h2 className="text-2xl font-black text-[var(--text-bright)]">
            {profile.display_name ?? profile.username ?? "Learner"}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Level {levelInfo.level}
            {profile.username ? ` · @${profile.username}` : ""}
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--primary)]"
              style={{ width: `${levelInfo.percent}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs font-bold text-[var(--text-secondary)]">
            {levelInfo.xpNeeded - levelInfo.xpInLevel} XP to Level{" "}
            {levelInfo.level + 1}
          </p>
        </div>
        <button
          onClick={handleSignOut}
          className="raised-button focus-ring flex items-center gap-2 bg-[var(--surface-elevated)] px-5 py-3 text-xs text-[var(--text-primary)] [border-bottom-color:var(--button-shadow)]"
        >
          Sign out
        </button>
      </div>

      <div className="app-card mt-5 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-extrabold text-[var(--text-bright)]">Appearance</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Choose how Peylo looks on this device.
            </p>
          </div>
          <div
            className="grid grid-cols-2 rounded-2xl bg-[var(--surface-elevated)] p-1.5"
            role="group"
            aria-label="Color theme"
          >
            {([
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
            ] as const).map((option) => {
              const Icon = option.icon;
              const selected = theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onThemeChange(option.id)}
                  className={`focus-ring flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                    selected
                      ? "bg-[var(--surface)] text-[var(--secondary)] shadow-sm"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <Icon size={24} />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-4 border-t-2 border-[var(--card-stroke)] pt-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--surface-elevated)] p-2.5 text-[var(--secondary)]">
              {soundEnabled ? <Volume2 size={21} /> : <VolumeX size={21} />}
            </div>
            <div>
              <p className="font-extrabold text-[var(--text-bright)]">Answer sounds</p>
              <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                Play feedback sounds after checking an answer.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            aria-label="Answer sounds"
            onClick={() => onSoundEnabledChange(!soundEnabled)}
            className={`focus-ring relative h-8 w-14 shrink-0 rounded-full transition ${
              soundEnabled ? "bg-[var(--primary)]" : "bg-[var(--surface-elevated)]"
            }`}
          >
            <span
              className={`absolute top-1 size-6 rounded-full bg-white shadow-sm transition ${
                soundEnabled ? "left-7" : "left-1"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <ProfileStat
          icon={Zap}
          value={progress.xp.toLocaleString()}
          label="Total XP"
          color="#61AFEF"
        />
        <ProfileStat
          icon={Flame}
          value={String(progress.streak)}
          label="Current streak"
          color="#E5C07B"
        />
        <ProfileStat
          icon={Trophy}
          value={String(profile.longest_streak)}
          label="Longest streak"
          color="#98C379"
        />
        <ProfileStat
          icon={BookOpen}
          value={String(progress.completedLessons.length)}
          label="Lessons done"
          color="#C678DD"
        />
        <ProfileStat
          icon={Medal}
          value={friendRank ? `#${friendRank}` : "—"}
          label="Friend rank"
          color="#E06C75"
        />
        <ProfileStat
          icon={Award}
          value={`${unlockedCount}/6`}
          label="Achievements"
          color="#56B6C2"
        />
      </div>
    </>
  );
}

function SummaryMetric({ value, label }: { value: string; label: string }) {
  return (
    <div className="app-card px-3 py-4 text-center">
      <div className="text-xl font-black text-[var(--text-bright)] sm:text-2xl">
        {value}
      </div>
      <div className="mt-1 text-xs font-bold text-[var(--secondary)]">
        {label}
      </div>
    </div>
  );
}

function ProfileStat({
  icon: Icon,
  value,
  label,
  color,
}: {
  icon: typeof Zap;
  value: string;
  label: string;
  color: string;
}) {
  return (
    <div className="app-card p-4">
      <Icon size={30} style={{ color }} />
      <p className="mt-3 text-xl font-black text-[var(--text-bright)]">{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
        {label}
      </p>
    </div>
  );
}

function QuestRow({
  label,
  value,
  max,
  icon: Icon,
}: {
  label: string;
  value: number;
  max: number;
  icon: typeof Zap;
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="shrink-0 text-[var(--secondary)]" size={28} />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3 text-xs font-bold">
          <span className="truncate text-[var(--text-primary)]">{label}</span>
          <span className="text-[var(--text-secondary)]">
            {Math.min(value, max)}/{max}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
          <div
            className="h-full rounded-full bg-[var(--secondary)]"
            style={{ width: `${Math.min(100, (value / max) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function questionTextSize(question: string) {
  if (question.length > 180) {
    return "text-lg leading-snug sm:text-xl";
  }
  if (question.length > 110) {
    return "text-xl leading-snug sm:text-2xl";
  }
  return "text-2xl leading-tight sm:text-3xl";
}

function answerTextSize(answer: string) {
  if (answer.length > 110) {
    return "text-xs leading-4 sm:text-sm sm:leading-5";
  }
  if (answer.length > 65) {
    return "text-sm leading-5";
  }
  return "text-base leading-5";
}

function LessonRunner({
  lesson,
  userId,
  startingHearts,
  soundEnabled,
  onClose,
  onHeartsChange,
  onComplete,
}: {
  lesson: Lesson;
  userId: string;
  startingHearts: number;
  soundEnabled: boolean;
  onClose: () => void;
  onHeartsChange: (hearts: number) => void;
  onComplete: (outcome: LessonOutcome) => void;
}) {
  const [questions, setQuestions] = useState<StoredQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [usedCalculator, setUsedCalculator] = useState(false);
  const [questionStartedAt, setQuestionStartedAt] = useState(0);
  const [currentHearts, setCurrentHearts] = useState(startingHearts);
  const [heartsLost, setHeartsLost] = useState(0);
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const next = await loadLessonQuestions(userId, lesson.id);
      if (!active) return;
      setQuestions(next);
      const loadedAt = Date.now();
      setQuestionStartedAt(loadedAt);
      setLoadError(
        next.length
          ? ""
          : "This lesson is waiting for some final touches before it can be played. Please check back later!",
      );
      setLoadingQuestions(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [lesson.id, userId]);

  const finished = questions.length > 0 && step >= questions.length;
  const question = questions[Math.min(step, Math.max(0, questions.length - 1))];
  const correctIndex = question?.choices.findIndex(
    (choice) => choice === question.correct_answer,
  );
  const correct = selected === correctIndex;
  const progressPercent = finished
    ? 100
    : questions.length
      ? ((step + 1) / questions.length) * 100
      : 0;
  const score = scoreResults(results);

  async function continueLesson() {
    if (outOfHearts && checked) {
      onComplete({
        score: 0,
        results,
        missedQuestionIds: results
          .filter((result) => !result.correct)
          .map((result) => result.questionId),
        heartsLost,
        usedCalculator,
      });
      return;
    }
    if (finished) {
      onComplete({
        score,
        results,
        missedQuestionIds: results
          .filter((result) => !result.correct)
          .map((result) => result.questionId),
        heartsLost,
        usedCalculator,
      });
      return;
    }
    if (!question) return;
    if (!checked) {
      if (selected === null) return;
      setAnswerError("");
      if (soundEnabled) {
        playAnswerSound(correct);
      }
      if (!correct) {
        setSavingAnswer(true);
        try {
          const nextHearts = await spendHeart(userId);
          setCurrentHearts(nextHearts.current_hearts);
          onHeartsChange(nextHearts.current_hearts);
          setHeartsLost((value) => value + 1);
          if (nextHearts.current_hearts <= 0) setOutOfHearts(true);
        } catch {
          setAnswerError("We couldn't update your hearts. Please try again.");
          setSavingAnswer(false);
          return;
        }
        setSavingAnswer(false);
      }
      setChecked(true);
      const nextResult: QuestionResult = {
        questionId: question.id,
        lessonId: question.lesson_id,
        conceptId: question.concept_id,
        correct,
        responseTimeMs: Date.now() - questionStartedAt,
      };
      setResults((current) => [...current, nextResult]);
      return;
    }
    if (step === questions.length - 1) {
      setStep(questions.length);
    } else {
      setStep((value) => value + 1);
      setSelected(null);
      setChecked(false);
      setQuestionStartedAt(Date.now());
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex flex-col bg-[var(--background)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="mx-auto flex w-full max-w-4xl shrink-0 items-center gap-4 px-4 py-4 sm:px-7">
        <button
          aria-label="Exit lesson"
          onClick={onClose}
          className="focus-ring text-[var(--text-secondary)] hover:text-[var(--text-bright)]"
        >
          <X size={28} />
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
          <motion.div
            className="h-full rounded-full bg-[var(--primary)]"
            animate={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="flex items-center gap-1.5 font-extrabold text-[var(--error)]">
          <Heart size={22} fill="currentColor" />
          <span>{currentHearts}</span>
        </span>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-5 pt-5 sm:px-8 sm:pt-10">
        {loadingQuestions ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="size-8 animate-pulse rounded-full bg-[var(--primary)]" />
          </div>
        ) : loadError ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <BookOpen size={42} className="text-[var(--secondary)]" />
            <h1 className="mt-4 text-2xl font-black text-[var(--text-bright)]">
              Questions are being prepared
            </h1>
            <p className="mt-2 max-w-md text-[var(--text-secondary)]">{loadError}</p>
          </div>
        ) : !finished && question ? (
          <>
            <div className="flex-1">
              <p className="text-xs font-bold text-[var(--secondary)]">
                {question.type.replaceAll("_", " ")}
              </p>
              <h1 
                className={`mt-4 max-w-2xl font-black text-[var(--text-bright)] ${questionTextSize(
                  question.question_text,
                )}`}
              >
                {question.question_text}
              </h1>
              <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2">
                {question.choices.map((answer, index) => {
                  const isSelected = selected === index;
                  const isCorrectAnswer = checked && index === correctIndex;
                  const isWrongSelected = checked && isSelected && !correct;
                  return (
                    <button
                      key={answer}
                      disabled={checked}
                      onClick={() => setSelected(index)}
                      className={`focus-ring flex min-h-[70px] min-w-0 items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3 text-left font-bold transition ${
                        isCorrectAnswer
                          ? "border-[var(--primary-dark)] bg-[rgba(152,195,121,.14)] text-[var(--primary)]"
                          : isWrongSelected
                            ? "border-[#b64f5b] bg-[rgba(224,108,117,.12)] text-[var(--error)]"
                            : isSelected
                              ? "border-[var(--secondary)] bg-[rgba(97,175,239,.12)] text-[var(--secondary)]"
                              : "border-[var(--card-stroke)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]"
                      }`}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-current text-xs font-black">
                        {index + 1}
                      </span>
                      <span className={`min-w-0 break-words ${answerTextSize(answer)}`}>
                        {answer}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <AnimatePresence>
              {checked && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`-mx-5 mt-6 border-2 px-5 py-4 sm:-mx-8 sm:px-8 rounded-lg ${
                    correct
                      ? "border-[var(--primary-dark)] bg-[rgba(152,195,121,.10)]"
                      : "border-[#b64f5b] bg-[rgba(224,108,117,.10)]"
                  }`}
                >
                  <p
                    className={`text-lg font-black ${correct ? "text-[var(--primary)]" : "text-[var(--error)]"}`}
                  >
                    {correct ? "Nice work!" : "Not quite yet"}
                  </p>
                  <p className="mt-1 text-sm leading-5 text-[var(--text-primary)]">
                    {question.explanation}
                  </p>
                  {outOfHearts && (
                    <p className="mt-3 text-sm font-extrabold text-[var(--error)]">
                      You&apos;re out of hearts. One heart returns every 10 minutes.
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            {answerError && (
              <p className="mt-4 text-sm font-bold text-[var(--error)]">{answerError}</p>
            )}
          </>
        ) : (
          <CompletionScreen
            lesson={lesson}
            score={score}
          />
        )}
      </div>
      {calculatorOpen && !finished && !loadError && (
        <CalculatorPanel
          onUse={() => setUsedCalculator(true)}
          onClose={() => setCalculatorOpen(false)}
        />
      )}
      <footer className="shrink-0 border-t-2 border-[var(--nav-stroke)] bg-[var(--surface)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          {!finished && !loadError && (
            <button
              onClick={() => setCalculatorOpen((open) => !open)}
              className="focus-ring flex items-center gap-2 rounded-xl border-2 border-[var(--secondary)] px-4 py-3 text-sm font-extrabold text-[var(--secondary)]"
            >
              <CalculatorIcon size={20} />
              Calculator
            </button>
          )}
          <button
            disabled={
              loadingQuestions ||
              savingAnswer ||
              Boolean(loadError) ||
              (!finished && selected === null)
            }
            onClick={() => void continueLesson()}
            className="raised-button focus-ring w-full bg-[var(--primary)] px-8 py-3.5 text-sm text-white [border-bottom-color:var(--primary-dark)] disabled:cursor-not-allowed disabled:bg-[var(--surface-elevated)] disabled:text-[var(--text-secondary)] disabled:[border-bottom-color:var(--button-shadow)] sm:w-auto"
          >
            {savingAnswer
              ? "Saving..."
              : outOfHearts && checked
                ? "Leave lesson"
                : finished
              ? score >= PASSING_ACCURACY
                ? "Claim XP"
                : "Try again"
              : checked
                ? "Continue"
                : "Check"}
          </button>
        </div>
      </footer>
    </motion.div>
  );
}

function CompletionScreen({
  lesson,
  score,
}: {
  lesson: Lesson;
  score: number;
}) {
  const passed = score >= PASSING_ACCURACY;
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <h1 className="mt-2 text-3xl font-black text-[var(--text-bright)]">
        {passed ? "Strong work" : "Keep building mastery"}
      </h1>
      <p className="mt-2 text-[var(--text-secondary)]">
        {passed
          ? `${lesson.title} is one step closer to mastery.`
          : `Almost there! Review the explanations and try again to earn XP and level up your skills.`}
      </p>
      <div className="mt-7 grid w-full max-w-sm grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-[var(--warning)] p-4">
          <p className="text-xl font-black text-[var(--text-bright)]">
            {passed ? `+${lesson.xp} XP` : "No XP"}
          </p>
          <p className="text-xs font-bold uppercase text-[var(--text-secondary)]">
            Earned
          </p>
        </div>
        <div className="rounded-2xl border-2 border-[var(--secondary)] p-4">
          <p className="text-xl font-black text-[var(--text-bright)]">
            {score}%
          </p>
          <p className="text-xs font-bold uppercase text-[var(--text-secondary)]">
            Accuracy
          </p>
        </div>
      </div>
    </div>
  );
}

function CalculatorPanel({
  onUse,
  onClose,
}: {
  onUse: () => void;
  onClose: () => void;
}) {
  const [expression, setExpression] = useState("");
  const [error, setError] = useState("");
  const keys = ["(", ")", "%", "^", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "C", "+"];

  function press(key: string) {
    onUse();
    setError("");
    if (key === "C") {
      setExpression("");
      return;
    }
    setExpression((value) => `${value}${key}`);
  }

  function solve() {
    onUse();
    try {
      setExpression(calculateExpression(expression));
      setError("");
    } catch {
      setError("Check the expression");
    }
  }

  return (
    <div className="fixed bottom-[82px] right-4 z-[80] w-[min(340px,calc(100vw-2rem))] rounded-2xl border-2 border-[var(--card-stroke)] bg-[var(--surface)] p-4 shadow-2xl sm:bottom-[86px] sm:right-8">
      <div className="flex items-center justify-between">
        <p className="font-black text-[var(--text-bright)]">Calculator</p>
        <button aria-label="Close calculator" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className="mt-3 min-h-14 overflow-x-auto rounded-xl bg-[var(--background)] px-3 py-4 text-right font-mono text-lg font-bold text-[var(--text-bright)]">
        {expression || "0"}
      </div>
      {error && <p className="mt-2 text-xs font-bold text-[var(--error)]">{error}</p>}
      <div className="mt-3 grid grid-cols-4 gap-2">
        {keys.map((key) => (
          <button
            key={key}
            onClick={() => press(key)}
            className="focus-ring rounded-xl bg-[var(--surface-elevated)] py-2.5 font-extrabold text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
          >
            {key}
          </button>
        ))}
      </div>
      <button
        onClick={solve}
        className="raised-button focus-ring mt-3 w-full bg-[var(--secondary)] py-3 text-white [border-bottom-color:#4385bd]"
      >
        =
      </button>
    </div>
  );
}

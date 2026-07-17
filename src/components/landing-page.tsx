"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Brain,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Flame,
  Gem,
  GraduationCap,
  Play,
  Target,
  Trophy,
  Users,
  WalletCards,
  Zap,
  type PeyloIcon,
} from "@/components/peylo-icons";
import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties, type FormEvent } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/client";

type LandingPageProps = {
  onGetStarted: (email: string) => Promise<{ error?: string }>;
  loading?: boolean;
};

type AuthCta = "nav" | "hero" | "final";

type Feature = {
  icon: PeyloIcon;
  title: string;
  description: string;
  color: string;
};

const outcomes = [
  "Budget before payday",
  "Use credit without panic",
  "Spot investing basics",
  "Build a real safety net",
];

const features: Feature[] = [
  {
    icon: Brain,
    title: "Tiny money quizzes",
    description: "Learn with fast questions that feel closer to a game than homework.",
    color: "#4f8a32",
  },
  {
    icon: Flame,
    title: "Daily streak pressure",
    description: "Hearts, quests, XP, and levels keep the habit alive without long lessons.",
    color: "#d8702a",
  },
  {
    icon: Users,
    title: "Friend competition",
    description: "Compare progress with friends and turn financial literacy into a shared challenge.",
    color: "#2878b8",
  },
  {
    icon: Trophy,
    title: "Unlockable wins",
    description: "Earn badges as you master budgeting, banking, credit, investing, and taxes.",
    color: "#8f58d6",
  },
];

const skillBoosts = [
  {
    icon: WalletCards,
    title: "Budgeting gets concrete",
    detail: "Practice paycheque splits, needs vs wants, and emergency fund choices.",
  },
  {
    icon: BadgeCheck,
    title: "Credit feels less vague",
    detail: "Learn what actually affects scores, interest, and borrowing habits.",
  },
  {
    icon: CircleDollarSign,
    title: "Investing starts simple",
    detail: "Build the vocabulary before jumping into stocks, funds, and risk.",
  },
  {
    icon: Target,
    title: "Goals stay visible",
    detail: "Use quests and streaks to keep progress moving between lessons.",
  },
];

const quests = [
  {
    title: "Complete 3 lessons",
    detail: "Build momentum today",
    progress: 67,
    icon: CheckCircle2,
  },
  {
    title: "Earn 100 XP",
    detail: "Push your daily score",
    progress: 48,
    icon: Zap,
  },
  {
    title: "Answer 5 perfectly",
    detail: "No missed questions",
    progress: 80,
    icon: Trophy,
  },
];

const questionAnswers = [
  { label: "Pay bills on time", correct: true },
  { label: "Use every dollar of credit", correct: false },
  { label: "Open several new accounts", correct: false },
];

type FloatingGain = {
  icon: PeyloIcon;
  label: string;
  top: string;
  left: string;
  duration: number;
  delay: number;
  drift: number;
};

const floatingGains: FloatingGain[] = [
  { icon: Zap, label: "+80 XP", top: "78%", left: "6%", duration: 13, delay: 0, drift: 30 },
  { icon: Flame, label: "7 day streak", top: "88%", left: "20%", duration: 16, delay: 3, drift: -20 },
  { icon: CircleDollarSign, label: "+$25 saved", top: "94%", left: "36%", duration: 14, delay: 6.5, drift: 18 },
  { icon: Trophy, label: "Badge earned", top: "82%", left: "50%", duration: 17, delay: 1.5, drift: -25 },
  { icon: Banknote, label: "Budget on track", top: "90%", left: "64%", duration: 15, delay: 9, drift: 22 },
  { icon: Gem, label: "Level up!", top: "80%", left: "80%", duration: 18, delay: 4.5, drift: -18 },
  { icon: Zap, label: "+15 XP", top: "96%", left: "92%", duration: 12, delay: 11, drift: 12 },
  { icon: CircleDollarSign, label: "+$5 interest", top: "98%", left: "12%", duration: 19, delay: 13, drift: -28 },
  { icon: Flame, label: "Streak saved", top: "85%", left: "70%", duration: 14, delay: 7.5, drift: 26 },
];

export function LandingPage({ onGetStarted, loading }: LandingPageProps) {
  const configured = isSupabaseConfigured();
  const [pendingCta, setPendingCta] = useState<AuthCta | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSent, setAuthSent] = useState(false);
  const landingStyle = {
    "--landing-brand-stroke": "#6f9f50",
    "--landing-brand-shadow": "#c7df9a",
    "--landing-button-stroke": "#376622",
    "--landing-button-shadow": "#89b36a",
    "--landing-card-stroke": "#d5dec9",
    "--landing-card-shadow": "#dce8c4",
    "--landing-pill-stroke": "#9aae84",
    "--landing-pill-shadow": "#d2e4b5",
    "--landing-phone-stroke": "#315d25",
    "--landing-phone-shadow": "rgba(79, 138, 50, 0.22)",
    "--landing-amber-stroke": "#c7952f",
    "--landing-amber-shadow": "#e4c267",
    "--landing-blue-stroke": "#79acd0",
    "--landing-blue-shadow": "#b9d8ef",
    "--landing-dark-band-stroke": "#315d25",
  } as CSSProperties;

  function handleGetStarted(cta: AuthCta) {
    setPendingCta(cta);
    setAuthError(null);
    setAuthSent(false);
    setAuthOpen(true);
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);
    const result = await onGetStarted(authEmail.trim());
    if (result.error) {
      setAuthError(result.error);
      return;
    }
    setAuthSent(true);
  }

  return (
    <main
      className="min-h-screen overflow-hidden bg-[#f8f5ec] text-[#151814]"
      id="landing-pagem"
      style={landingStyle}
    >
      <div className="absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(circle_at_20%_10%,rgba(255,198,88,0.55),transparent_30%),radial-gradient(circle_at_82%_16%,rgba(104,178,105,0.45),transparent_34%),linear-gradient(180deg,#fff7dc_0%,#f8f5ec_82%)]" />

      <div
        aria-hidden
        className="floating-gains pointer-events-none absolute inset-x-0 top-0 hidden h-[620px] sm:block"
      >
        {floatingGains.map((gain, index) => {
          const Icon = gain.icon;
          return (
            <span
              key={`${gain.label}-${index}`}
              className="gain-badge"
              style={
                {
                  top: gain.top,
                  left: gain.left,
                  "--gain-duration": `${gain.duration}s`,
                  "--gain-delay": `${gain.delay}s`,
                  "--gain-drift": `${gain.drift}px`,
                } as CSSProperties
              }
            >
              <Icon size={13} strokeWidth={3} />
              {gain.label}
            </span>
          );
        })}
      </div>

      <div className="relative">
        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <Link href="/" className="flex items-center gap-3" aria-label="Peylo home">
            <span className="relative size-11 overflow-hidden rounded-[14px] border-2 border-[var(--landing-brand-stroke)] bg-white shadow-[0_4px_0_var(--landing-brand-shadow)]">
              <Image
                src="/peylo-icon.png"
                alt=""
                fill
                sizes="44px"
                className="object-cover"
                priority
              />
            </span>
            <span className="text-[28px] font-black tracking-normal text-[#315d25]">
              peylo
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-extrabold text-[#4d5848] md:flex">
            <a href="#how-it-works" className="hover:text-[#151814]">
              How it works
            </a>
            <a href="#practice" className="hover:text-[#151814]">
              Practice
            </a>
            <a href="#topics" className="hover:text-[#151814]">
              Topics
            </a>
          </nav>

          <button
            onClick={() => handleGetStarted("nav")}
            disabled={loading || !configured}
            className="focus-ring inline-flex h-11 items-center justify-center rounded-full border-2 border-[var(--landing-button-stroke)] bg-white px-5 text-sm font-black text-[#151814] shadow-[0_4px_0_var(--landing-button-shadow)] transition hover:translate-y-[1px] hover:bg-[#fffdf6] hover:shadow-[0_3px_0_var(--landing-button-shadow)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--landing-button-shadow)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && pendingCta === "nav" ? "Connecting..." : "Login"}
          </button>
        </header>

        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 md:pb-20 lg:grid-cols-[1.02fr_0.98fr] lg:px-10 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center lg:text-left"
          >
            <h1 className="max-w-4xl text-[clamp(3.2rem,8vw,7.6rem)] font-black leading-[0.88] tracking-normal text-[#151814]">
              Get hooked on money skills
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-lg font-semibold leading-8 text-[#4f5949] sm:text-xl lg:mx-0">
              Peylo turns budgeting, banking, credit, investing, and taxes into
              quick practice rounds, streaks, quests, and friend challenges.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <button
                onClick={() => handleGetStarted("hero")}
                disabled={loading || !configured}
                className="focus-ring inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--landing-button-stroke)] bg-[#4f8a32] px-7 text-base font-black text-white shadow-[0_6px_0_var(--landing-button-shadow)] transition hover:translate-y-[2px] hover:bg-[#477d2d] hover:shadow-[0_4px_0_var(--landing-button-shadow)] active:translate-y-[4px] active:shadow-[0_2px_0_var(--landing-button-shadow)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading && pendingCta === "hero" ? "Connecting..." : "Start learning free"}
                <ArrowRight size={19} strokeWidth={3} />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--landing-pill-stroke)] bg-white px-6 text-base font-black text-[#151814] shadow-[0_6px_0_var(--landing-pill-shadow)] transition hover:translate-y-[2px] hover:bg-[#fffdf6] hover:shadow-[0_4px_0_var(--landing-pill-shadow)] active:translate-y-[4px] active:shadow-[0_2px_0_var(--landing-pill-shadow)] sm:w-auto"
              >
                <Play size={18} fill="currentColor" />
                See the loop
              </a>
            </div>

            {!configured && (
              <p className="mt-4 text-sm font-extrabold text-[#9a5d12]">
                Add Supabase keys to enable sign-in.
              </p>
            )}

            <div className="mx-auto mt-9 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4 lg:mx-0">
              {outcomes.map((outcome) => (
                <div
                  key={outcome}
                  className="rounded-[18px] border-2 border-[var(--landing-pill-stroke)] bg-white px-3 py-3 text-center text-xs font-black leading-5 text-[#315d25] shadow-[0_4px_0_var(--landing-pill-shadow)]"
                >
                  {outcome}
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="relative mx-auto w-full max-w-[560px]"
            aria-label="Peylo learning preview"
          >
            <div className="absolute -left-4 top-14 z-20 hidden rounded-[22px] border-2 border-[var(--landing-amber-stroke)] bg-[#ffe18a] px-4 py-3 shadow-[0_5px_0_var(--landing-amber-shadow)] sm:block">
              <p className="flex items-center gap-2 text-sm font-black text-[#151814]">
                <Flame size={18} fill="currentColor" /> 12 day streak
              </p>
            </div>

            <div className="absolute -right-2 bottom-14 z-20 hidden rounded-[22px] border-2 border-[var(--landing-blue-stroke)] bg-[#b9e1ff] px-4 py-3 shadow-[0_5px_0_var(--landing-blue-shadow)] sm:block">
              <p className="flex items-center gap-2 text-sm font-black text-[#151814]">
                <Zap size={18} fill="currentColor" /> +80 XP
              </p>
            </div>

            <div className="relative mx-auto aspect-[0.72] max-h-[660px] w-full max-w-[390px] rounded-[42px] border-[10px] border-[var(--landing-phone-stroke)] bg-[#151814] shadow-[0_24px_0_var(--landing-phone-shadow)]">
              <div className="h-full overflow-hidden rounded-[30px] bg-[#fbf8ef]">
                <div className="bg-[#4f8a32] px-5 pb-7 pt-5 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative size-10 overflow-hidden rounded-[12px] border-2 border-[#cfe5bd] bg-white">
                        <Image
                          src="/peylo-icon.png"
                          alt=""
                          fill
                          sizes="40px"
                          className="object-cover"
                          priority
                        />
                      </div>
                      <div>
                        <p className="text-xs font-semibold opacity-80">
                          Lesson question
                        </p>
                        <p className="text-lg font-black">Credit scores</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-black">
                      <Flame size={14} fill="currentColor" />
                      12
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-3">
                    <div className="h-3 flex-1 rounded-full bg-white/25">
                      <div className="h-3 w-3/5 rounded-full bg-[#c7f08b]" />
                    </div>
                    <span className="text-xs font-black">3/5</span>
                  </div>

                  <div className="mt-6 rounded-[24px] border-2 border-[#cfe5bd] bg-white px-5 py-5 text-[#151814] shadow-[0_6px_0_rgba(49,93,37,0.28)]">
                    <p className="text-xs font-semibold text-[#4f8a32]">
                      Choose the best answer
                    </p>
                    <h2 className="mt-2 text-2xl font-black leading-tight">
                      Which move usually helps your credit score?
                    </h2>
                  </div>
                </div>

                <div className="-mt-3 space-y-3 px-5">
                  {questionAnswers.map((answer) => (
                    <div
                      key={answer.label}
                      className={`flex items-center justify-between rounded-[20px] border-2 px-4 py-4 text-sm font-black ${
                        answer.correct ? "bg-[#c7f08b]" : "bg-white"
                      }`}
                      style={
                        answer.correct
                          ? {
                              borderColor: "#6f9f50",
                              boxShadow: "0 4px 0 #b5cf8a",
                            }
                          : {
                              borderColor: "var(--landing-card-stroke)",
                              boxShadow: "0 4px 0 var(--landing-card-shadow)",
                            }
                      }
                    >
                      <span>{answer.label}</span>
                      {answer.correct ? (
                        <CheckCircle2 size={20} className="text-[#315d25]" />
                      ) : (
                        <ChevronRight size={20} />
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-5 px-5">
                  <div className="rounded-[24px] border-2 border-[var(--landing-amber-stroke)] bg-[#fff1b5] p-4 shadow-[0_4px_0_var(--landing-amber-shadow)]">
                    <p className="text-sm font-black">Why it works</p>
                    <p className="mt-2 text-xs font-bold leading-5 text-[#5d5334]">
                      On-time payments are one of the strongest signals that a
                      borrower can handle credit responsibly.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section
          id="practice"
          className="border-y-2 border-[var(--landing-dark-band-stroke)] bg-[#151814] py-14 text-white"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col gap-3 text-center">
              <p className="text-sm font-semibold tracking-normal text-[#c7f08b]">
                Practice that builds confidence
              </p>
              <h2 className="text-4xl font-black leading-none tracking-normal sm:text-6xl">
                Turn confusing money topics into quick wins
              </h2>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-4">
              {skillBoosts.map((item, index) => {
                const Icon = item.icon;
                return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.35, delay: index * 0.03 }}
                  className="rounded-[22px] border-2 border-[#cfe5bd] bg-white p-5 text-[#151814] shadow-[0_5px_0_rgba(199,240,139,0.35)]"
                >
                  <div className="flex size-12 items-center justify-center rounded-[16px] border-2 border-[#6f9f50] bg-[#c7f08b]">
                    <Icon size={24} />
                  </div>
                  <h3 className="mt-5 text-xl font-black">{item.title}</h3>
                  <p className="mt-3 text-sm font-semibold leading-6 text-[#4f5949]">
                    {item.detail}
                  </p>
                </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:px-10"
        >
          <div>
            <p className="text-sm font-semibold tracking-normal text-[#4f8a32]">
              How Peylo works
            </p>
            <h2 className="mt-3 text-4xl font-black leading-none tracking-normal text-[#151814] sm:text-6xl">
              One habit loop for real-life finance
            </h2>
            <p className="mt-5 max-w-xl text-lg font-semibold leading-8 text-[#4f5949]">
              Lessons are short, progress is visible, and every topic maps back
              to decisions students actually make.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {features.map((feature) => (
              <FeatureCard key={feature.title} feature={feature} />
            ))}
          </div>
        </section>

        <section
          id="topics"
          className="bg-[#fffdf6] px-5 py-16 sm:px-8 md:py-24 lg:px-10"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2">
            <div className="rounded-[32px] border-2 border-[var(--landing-card-stroke)] bg-white p-5 shadow-[0_8px_0_var(--landing-card-shadow)] sm:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#4f8a32]">
                    Daily quests
                  </p>
                  <h2 className="mt-1 text-2xl font-black text-[#151814]">
                    Finish today&apos;s challenges
                  </h2>
                </div>
                <Target size={34} className="text-[#4f8a32]" />
              </div>

              <div className="mt-7 space-y-4">
                {quests.map((quest) => {
                  const Icon = quest.icon;
                  return (
                    <div
                      key={quest.title}
                      className="rounded-[22px] border-2 border-[var(--landing-pill-stroke)] bg-[#fbf8ef] p-4 shadow-[0_4px_0_var(--landing-pill-shadow)]"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-[16px] border-2 border-[var(--landing-amber-stroke)] bg-[#ffe18a]">
                          <Icon size={23} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-black text-[#151814]">{quest.title}</p>
                          <p className="text-sm font-semibold text-[#646d5e]">
                            {quest.detail}
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#4f5949]">
                          {Math.round(quest.progress)}%
                        </span>
                      </div>
                      <div className="mt-4 h-3 rounded-full border-2 border-[#9aae84] bg-white">
                        <div
                          className="h-full rounded-full bg-[#4f8a32]"
                          style={{ width: `${quest.progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 flex items-center justify-between rounded-[22px] border-2 border-dashed border-[var(--landing-amber-stroke)] bg-[#fff1b5] p-4">
                <div>
                  <p className="font-black text-[#151814]">Daily quest tracker</p>
                  <p className="text-sm font-semibold text-[#646d5e]">
                    Quests track goals. Lessons are what award XP.
                  </p>
                </div>
                <Gem size={28} className="text-[#4f8a32]" />
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold tracking-normal text-[#2878b8]">
                What you learn
              </p>
              <h2 className="mt-3 text-4xl font-black leading-none tracking-normal text-[#151814] sm:text-6xl">
                The money topics school rarely makes sticky
              </h2>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <Topic icon={WalletCards} label="Budgeting" />
                <Topic icon={Banknote} label="Banking" />
                <Topic icon={BadgeCheck} label="Credit" />
                <Topic icon={Target} label="Saving goals" />
                <Topic icon={GraduationCap} label="Student money" />
                <Topic icon={CircleDollarSign} label="Investing basics" />
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 py-16 sm:px-8 md:py-24 lg:px-10">
          <div className="mx-auto max-w-5xl rounded-[34px] border-2 border-[var(--landing-button-stroke)] bg-[#4f8a32] px-6 py-10 text-center text-white shadow-[0_8px_0_var(--landing-button-shadow)] sm:px-10 sm:py-14">
            <p className="text-sm font-semibold tracking-normal text-[#dfffb9]">
              Start in one minute
            </p>
            <h2 className="mt-3 text-4xl font-black leading-none tracking-normal sm:text-6xl">
              Make money skills feel automatic
            </h2>
            <button
              onClick={() => handleGetStarted("final")}
              disabled={loading || !configured}
              className="focus-ring mt-8 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--landing-pill-stroke)] bg-white px-7 text-base font-black text-[#151814] shadow-[0_6px_0_var(--landing-pill-shadow)] transition hover:translate-y-[2px] hover:bg-[#fffdf6] hover:shadow-[0_4px_0_var(--landing-pill-shadow)] active:translate-y-[4px] active:shadow-[0_2px_0_var(--landing-pill-shadow)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {loading && pendingCta === "final" ? "Connecting..." : "Start learning free"}
              <ArrowRight size={19} strokeWidth={3} />
            </button>
          </div>
        </section>

        <footer className="border-t-2 border-[var(--landing-card-stroke)] bg-white px-5 py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <p className="text-sm font-bold text-[#4f5949]">
              © {new Date().getFullYear()} Peylo. Practical financial confidence.
            </p>
            <div className="flex gap-5 text-sm font-black">
              <Link className="text-[#315d25] hover:underline" href="/terms">
                Terms
              </Link>
              <Link className="text-[#315d25] hover:underline" href="/privacy">
                Privacy
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-5 py-10"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) setAuthOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-[28px] border-2 border-[var(--landing-card-stroke)] bg-white p-6 shadow-[0_8px_0_var(--landing-card-shadow)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-black text-[#4f8a32]">Free access</p>
                <h2 id="auth-title" className="mt-1 text-3xl font-black text-[#151814]">
                  {authSent ? "Check your inbox" : "Sign in to Peylo"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                disabled={loading}
                className="focus-ring flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--landing-pill-stroke)] text-2xl font-bold text-[#4f5949] disabled:opacity-50"
                aria-label="Close sign-in"
              >
                ×
              </button>
            </div>

            {authSent ? (
              <p className="mt-5 font-semibold leading-7 text-[#4f5949]">
                We sent a secure sign-in link to <strong>{authEmail}</strong>.
                Open it on this device to continue.
              </p>
            ) : (
              <form className="mt-6" onSubmit={handleAuthSubmit}>
                <label htmlFor="auth-email" className="text-sm font-black text-[#151814]">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  value={authEmail}
                  onChange={(event) => setAuthEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="focus-ring mt-2 h-13 w-full rounded-2xl border-2 border-[var(--landing-pill-stroke)] bg-[#fffdf6] px-4 font-semibold text-[#151814] placeholder:text-[#8a9384]"
                />
                {authError && (
                  <p className="mt-3 text-sm font-bold text-[#b64f5b]">{authError}</p>
                )}
                <button
                  type="submit"
                  disabled={loading || !authEmail.trim()}
                  className="focus-ring mt-5 inline-flex h-13 w-full items-center justify-center rounded-full border-2 border-[var(--landing-button-stroke)] bg-[#4f8a32] px-6 font-black text-white shadow-[0_5px_0_var(--landing-button-shadow)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Sending link..." : "Email me a sign-in link"}
                </button>
                <p className="mt-4 text-center text-xs font-semibold leading-5 text-[#646d5e]">
                  No password needed. The same link creates your free account if
                  you are new.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;

  return (
    <article
      className="rounded-[26px] border-2 bg-white p-5"
      style={{
        borderColor: feature.color,
        boxShadow: `0 6px 0 color-mix(in srgb, ${feature.color} 34%, #dce8c4)`,
      }}
    >
      <div
        className="flex size-13 items-center justify-center rounded-[18px] border-2"
        style={{
          backgroundColor: `${feature.color}24`,
          borderColor: feature.color,
          color: feature.color,
        }}
      >
        <Icon size={27} />
      </div>
      <h3 className="mt-5 text-xl font-black text-[#151814]">{feature.title}</h3>
      <p className="mt-2 text-sm font-semibold leading-6 text-[#596353]">
        {feature.description}
      </p>
    </article>
  );
}

function Topic({ icon: Icon, label }: { icon: PeyloIcon; label: string }) {
  const strokeByLabel: Record<string, string> = {
    Budgeting: "#6f9f50",
    Banking: "#79acd0",
    Credit: "#8f58d6",
    "Saving goals": "#c7952f",
    "Student money": "#d8702a",
    "Investing basics": "#2878b8",
  };
  const stroke = strokeByLabel[label] ?? "#9aae84";

  return (
    <div
      className="flex items-center gap-3 rounded-full border-2 bg-white px-4 py-3 text-sm font-black text-[#151814]"
      style={{
        borderColor: stroke,
        boxShadow: `0 4px 0 color-mix(in srgb, ${stroke} 35%, #dce8c4)`,
      }}
    >
      <Icon size={18} className="text-[#4f8a32]" />
      {label}
    </div>
  );
}

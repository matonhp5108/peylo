"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check } from "@/components/peylo-icons";
import { useState } from "react";
import type { SkillLevel } from "@/lib/types";
import { completeOnboarding } from "@/lib/user-data";

const DISPLAY_NAME_MIN_LENGTH = 2;
const DISPLAY_NAME_MAX_LENGTH = 40;
const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 20;

type OnboardingFlowProps = {
  userId: string;
  initialName?: string | null;
  onComplete: () => void;
};

type Step =
  | { kind: "welcome" }
  | { kind: "name" }
  | { kind: "username" }
  | { kind: "level" }
  | { kind: "referral" }
  | { kind: "done" };

const skillOptions: { value: SkillLevel; label: string; detail: string }[] = [
  {
    value: "beginner",
    label: "Just getting started",
    detail: "I'm new to managing money",
  },
  {
    value: "intermediate",
    label: "Some experience",
    detail: "I know the basics but want to improve",
  },
  {
    value: "advanced",
    label: "Pretty confident",
    detail: "I want to deepen my knowledge",
  },
];

const referralOptions = [
  "Friend or family",
  "Social media",
  "Search engine",
  "School or work",
  "App store",
  "Other",
];

export function OnboardingFlow({
  userId,
  initialName,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<Step>({ kind: "welcome" });
  const [displayName, setDisplayName] = useState(
    (initialName ?? "").slice(0, DISPLAY_NAME_MAX_LENGTH),
  );
  const [username, setUsername] = useState("");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("beginner");
  const [referralSource, setReferralSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedDisplayName = displayName.trim();

  async function finish() {
    if (!displayName.trim() || !username.trim() || !referralSource) return;
    setLoading(true);
    setError("");
    const result = await completeOnboarding(userId, {
      displayName: normalizedDisplayName,
      username: normalizedUsername,
      skillLevel,
      referralSource,
    });
    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }
    setStep({ kind: "done" });
    setTimeout(onComplete, 1200);
  }

  function next() {
    if (step.kind === "welcome") setStep({ kind: "name" });
    else if (step.kind === "name") setStep({ kind: "username" });
    else if (step.kind === "username") setStep({ kind: "level" });
    else if (step.kind === "level") setStep({ kind: "referral" });
    else if (step.kind === "referral") finish();
  }

  function canContinue() {
    if (step.kind === "welcome") return true;
    if (step.kind === "name")
      return (
        normalizedDisplayName.length >= DISPLAY_NAME_MIN_LENGTH &&
        normalizedDisplayName.length <= DISPLAY_NAME_MAX_LENGTH
      );
    if (step.kind === "username")
      return new RegExp(
        `^[a-z0-9_]{${USERNAME_MIN_LENGTH},${USERNAME_MAX_LENGTH}}$`,
      ).test(normalizedUsername);
    if (step.kind === "level") return true;
    if (step.kind === "referral") return referralSource.length > 0;
    return false;
  }

  const stepIndex =
    step.kind === "welcome"
      ? 0
      : step.kind === "name"
        ? 1
        : step.kind === "username"
          ? 2
          : step.kind === "level"
            ? 3
            : step.kind === "referral"
              ? 4
              : 5;

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex flex-col bg-[var(--background)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="mx-auto flex w-full max-w-4xl shrink-0 items-center gap-4 px-4 py-4 sm:px-7">
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
          <motion.div
            className="h-full rounded-full bg-[var(--primary)]"
            animate={{ width: `${Math.min((stepIndex / 4) * 100, 100)}%` }}
          />
        </div>
        <span className="text-sm font-extrabold text-[var(--text-secondary)]">
          {Math.min(stepIndex + 1, 5)}/5
        </span>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-5 pt-5 sm:px-8 sm:pt-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="flex min-h-full flex-col"
        >
          <div className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={step.kind}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2 }}
              >
                {step.kind === "welcome" && (
                  <>
                    <p className="text-xs font-bold text-[var(--secondary)]">
                      Welcome to Peylo
                    </p>
                    <h1 className="mt-4 max-w-2xl text-4xl font-black text-[var(--text-bright)] sm:text-5xl">
                      Let&apos;s set up your account
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-7 text-[var(--text-secondary)]">
                      Answer a few quick questions so we can personalize your
                      learning path and connect you with friends.
                    </p>
                  </>
                )}

                {step.kind === "name" && (
                  <>
                    <p className="text-xs font-bold text-[var(--secondary)]">
                      Question 1 of 4
                    </p>
                    <h1 className="mt-4 max-w-2xl text-3xl font-black text-[var(--text-bright)] sm:text-4xl">
                      What should we call you?
                    </h1>
                    <p className="mt-3 text-sm text-[var(--text-secondary)]">
                      Display names are {DISPLAY_NAME_MIN_LENGTH}-
                      {DISPLAY_NAME_MAX_LENGTH} characters.
                    </p>
                    <input
                      autoFocus
                      value={displayName}
                      onChange={(e) =>
                        setDisplayName(
                          e.target.value.slice(0, DISPLAY_NAME_MAX_LENGTH),
                        )
                      }
                      maxLength={DISPLAY_NAME_MAX_LENGTH}
                      placeholder="Your name"
                      className="focus-ring mt-6 w-full rounded-xl border-2 border-[var(--card-stroke)] bg-[var(--surface-elevated)] px-4 py-3.5 font-bold text-[var(--text-bright)] outline-none placeholder:text-[var(--text-secondary)]"
                    />
                    <p className="mt-2 text-right text-xs font-bold text-[var(--text-secondary)]">
                      {normalizedDisplayName.length}/{DISPLAY_NAME_MAX_LENGTH}
                    </p>
                  </>
                )}

                {step.kind === "username" && (
                  <>
                    <p className="text-xs font-bold text-[var(--secondary)]">
                      Question 2 of 4
                    </p>
                    <h1 className="mt-4 max-w-2xl text-3xl font-black text-[var(--text-bright)] sm:text-4xl">
                      Pick a username
                    </h1>
                    <p className="mt-3 text-sm text-[var(--text-secondary)]">
                      Friends can find you with this handle. Usernames are{" "}
                      {USERNAME_MIN_LENGTH}-{USERNAME_MAX_LENGTH} characters.
                    </p>
                    <div className="relative mt-6">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[var(--text-secondary)]">
                        @
                      </span>
                      <input
                        autoFocus
                        value={username}
                        onChange={(e) =>
                          setUsername(
                            e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9_]/g, "")
                              .slice(0, USERNAME_MAX_LENGTH),
                          )
                        }
                        maxLength={USERNAME_MAX_LENGTH}
                        placeholder="moneypro"
                        className="focus-ring w-full rounded-xl border-2 border-[var(--card-stroke)] bg-[var(--surface-elevated)] py-3.5 pl-9 pr-4 font-bold text-[var(--text-bright)] outline-none placeholder:text-[var(--text-secondary)]"
                      />
                    </div>
                    <p className="mt-2 text-right text-xs font-bold text-[var(--text-secondary)]">
                      {normalizedUsername.length}/{USERNAME_MAX_LENGTH}
                    </p>
                  </>
                )}

                {step.kind === "level" && (
                  <>
                    <p className="text-xs font-bold text-[var(--secondary)]">
                      Question 3 of 4
                    </p>
                    <h1 className="mt-4 max-w-2xl text-3xl font-black text-[var(--text-bright)] sm:text-4xl">
                      What&apos;s your money skill level?
                    </h1>
                    <div className="mt-6 space-y-3">
                      {skillOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => setSkillLevel(option.value)}
                          className={`focus-ring flex w-full items-start gap-3 rounded-xl border-2 border-b-4 px-4 py-3.5 text-left transition ${
                            skillLevel === option.value
                              ? "border-[var(--secondary)] bg-[rgba(97,175,239,.12)]"
                              : "border-[var(--button-stroke)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-hover)]"
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                              skillLevel === option.value
                                ? "border-[var(--secondary)] bg-[var(--secondary)]"
                                : "border-[var(--text-secondary)]"
                            }`}
                          >
                            {skillLevel === option.value && (
                              <Check
                                size={12}
                                strokeWidth={4}
                                className="text-white"
                              />
                            )}
                          </span>
                          <span>
                            <span className="block font-extrabold text-[var(--text-bright)]">
                              {option.label}
                            </span>
                            <span className="mt-0.5 block text-sm text-[var(--text-secondary)]">
                              {option.detail}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {step.kind === "referral" && (
                  <>
                    <p className="text-xs font-bold text-[var(--secondary)]">
                      Question 4 of 4
                    </p>
                    <h1 className="mt-4 max-w-2xl text-3xl font-black text-[var(--text-bright)] sm:text-4xl">
                      How did you hear about us?
                    </h1>
                    <div className="mt-6 grid grid-cols-2 gap-2.5">
                      {referralOptions.map((option) => (
                        <button
                          key={option}
                          onClick={() => setReferralSource(option)}
                          className={`focus-ring rounded-xl border-2 border-b-4 px-3 py-3 text-sm font-bold transition ${
                            referralSource === option
                              ? "border-[var(--primary-dark)] bg-[rgba(152,195,121,.14)] text-[var(--primary)]"
                              : "border-[var(--button-stroke)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {step.kind === "done" && (
                  <div className="py-6 text-center">
                    <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[rgba(152,195,121,.18)] text-[var(--primary)]">
                      <Check size={36} strokeWidth={3} />
                    </div>
                    <h2 className="mt-5 text-2xl font-black text-[var(--text-bright)]">
                      You&apos;re all set!
                    </h2>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">
                      Loading your learning path...
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {error && (
              <p className="mt-4 text-sm font-semibold text-[var(--error)]">
                {error}
              </p>
            )}
          </div>
        </motion.div>
      </div>

      {step.kind !== "done" && (
        <footer className="shrink-0 border-t-2 border-[var(--nav-stroke)] bg-[var(--surface)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
          <div className="mx-auto flex max-w-3xl justify-end">
            <button
              onClick={next}
              disabled={!canContinue() || loading}
              className="raised-button focus-ring flex w-full items-center justify-center gap-2 bg-[var(--primary)] px-8 py-3.5 text-sm text-white [border-bottom-color:var(--primary-dark)] disabled:cursor-not-allowed disabled:bg-[var(--surface-elevated)] disabled:text-[var(--text-secondary)] disabled:[border-bottom-color:var(--button-shadow)] sm:w-auto"
            >
              {loading
                ? "Saving..."
                : step.kind === "referral"
                  ? "Finish setup"
                  : "Continue"}
              {!loading && step.kind !== "referral" && (
                <ArrowRight size={16} strokeWidth={3} />
              )}
            </button>
          </div>
        </footer>
      )}
    </motion.div>
  );
}

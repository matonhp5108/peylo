"use client";

import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { LandingPage } from "@/components/landing-page";
import { OnboardingFlow } from "@/components/onboarding-flow";
import { PeyloApp } from "@/components/peylo-app";
import { getAnalytics } from "@/lib/analytics";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type { UserProfile } from "@/lib/types";
import { getSession, loadProfile } from "@/lib/user-data";

export function AppShell() {
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState(false);

  const refreshProfile = useCallback(async (uid: string) => {
    const next = await loadProfile(uid);
    setProfile(next);
    setProfileError(!next);
    return next;
  }, []);

  useEffect(() => {
    async function init() {
      getAnalytics();
      const session = await getSession();
      if (session?.user) {
        setUserId(session.user.id);
        await refreshProfile(session.user.id);
      }
      setLoading(false);
    }
    init();

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      if (session?.user) {
        setUserId(session.user.id);
        // Defer further Supabase calls: doing them synchronously inside this
        // callback deadlocks getSession() (it shares a lock with the auth
        // state change notification), which causes the app to load forever.
        setTimeout(() => {
          void refreshProfile(session.user.id);
        }, 0);
      } else {
        setUserId(null);
        setProfile(null);
        setProfileError(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshProfile]);

  async function handleGetStarted(email: string) {
    if (!isSupabaseConfigured()) {
      return { error: "Sign-in is temporarily unavailable." };
    }
    setAuthLoading(true);
    const supabase = getSupabaseBrowserClient();
    const authOrigin =
      process.env.NODE_ENV === "development"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
    const { error } = await supabase!.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${authOrigin}/auth/callback` },
    });
    setAuthLoading(false);
    return error ? { error: error.message } : {};
  }

  async function handleOnboardingComplete() {
    if (userId) await refreshProfile(userId);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
        <div className="size-8 animate-pulse rounded-full bg-[var(--primary)]" />
      </div>
    );
  }

  if (!userId) {
    return (
      <LandingPage onGetStarted={handleGetStarted} loading={authLoading} />
    );
  }

  if (profileError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-5">
        <div className="app-card max-w-md p-6 text-center">
          <h1 className="text-xl font-black text-[var(--text-bright)]">
            We couldn&apos;t load your profile
          </h1>
          <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
            Your session is active, but the profile database request was denied.
            Refresh after the database permissions are applied.
          </p>
          <button
            onClick={() => void refreshProfile(userId)}
            className="raised-button focus-ring mt-5 bg-[var(--secondary)] px-5 py-3 text-sm text-white [border-bottom-color:#4385bd]"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (profile && !profile.onboarding_completed) {
    return (
      <OnboardingFlow
        userId={userId}
        initialName={profile.display_name}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <PeyloApp
      userId={userId}
      profile={profile}
      onProfileUpdate={() => refreshProfile(userId)}
    />
  );
}

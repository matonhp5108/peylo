"use client";

import { Download, MoreVertical, Share, Smartphone } from "@/components/peylo-icons";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function PwaGate({ children }: { children: ReactNode }) {
  const [showInstall, setShowInstall] = useState<boolean | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setIsIos(/iPhone|iPad|iPod/i.test(navigator.userAgent));
      setShowInstall(isMobileDevice() && !isStandalone());
    });

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
    }

    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handlePrompt);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", handlePrompt);
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  if (showInstall === null) {
    return <div className="min-h-screen bg-[var(--background)]" />;
  }
  if (!showInstall) return children;

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--background)] px-5 py-10">
      <section className="app-card w-full max-w-md p-6 text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-[24px] bg-[rgba(79,138,50,.12)]">
          <Image src="/peylo-icon.png" alt="Peylo" width={64} height={64} className="rounded-2xl" priority />
        </div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.14em] text-[var(--primary)]">
          Peylo mobile app
        </p>
        <h1 className="mt-2 text-2xl font-black text-[var(--text-bright)]">
          Add Peylo to your home screen
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
          Peylo&apos;s learning experience runs in app mode on mobile. Install it once, then open it from your home screen.
        </p>

        {installPrompt ? (
          <button
            type="button"
            onClick={() => void install()}
            className="raised-button focus-ring mt-6 flex w-full items-center justify-center gap-2 bg-[var(--primary)] px-5 py-3.5 text-sm text-white [border-bottom-color:var(--primary-dark)]"
          >
            <Download size={19} /> Install Peylo
          </button>
        ) : (
          <ol className="mt-6 space-y-3 text-left">
            <InstallStep
              icon={isIos ? Share : MoreVertical}
              number="1"
              text={isIos ? "Tap the Share button in Safari." : "Open your browser menu."}
            />
            <InstallStep
              icon={Smartphone}
              number="2"
              text={isIos ? "Choose Add to Home Screen." : "Choose Install app or Add to Home screen."}
            />
            <InstallStep icon={Download} number="3" text="Open Peylo from the new home-screen icon." />
          </ol>
        )}
        <p className="mt-5 text-xs font-semibold text-[var(--text-secondary)]">
          No app store required. Your progress stays connected to your Peylo account.
        </p>
      </section>
    </main>
  );
}

function InstallStep({
  icon: Icon,
  number,
  text,
}: {
  icon: typeof Smartphone;
  number: string;
  text: string;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-[var(--surface-elevated)] p-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface)] font-black text-[var(--primary)]">
        {number}
      </span>
      <Icon size={20} className="shrink-0 text-[var(--secondary)]" />
      <span className="text-sm font-bold text-[var(--text-primary)]">{text}</span>
    </li>
  );
}

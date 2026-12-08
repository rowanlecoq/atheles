"use client";

import { useEffect, useState } from "react";

function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isInStandaloneMode() {
  return (
    typeof window !== "undefined" &&
    (("standalone" in window.navigator && (window.navigator as { standalone?: boolean }).standalone) ||
      window.matchMedia("(display-mode: standalone)").matches)
  );
}

export function PwaRegister() {
  const [installPrompt, setInstallPrompt] = useState<Event & { prompt: () => Promise<void> } | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Don't show any banner if already running as installed app
    if (isInStandaloneMode()) return;

    try {
      if (sessionStorage.getItem("pwa-dismissed")) return;
    } catch {}

    if (isIos()) {
      // iOS Safari: show share-sheet hint
      setShowIosHint(true);
      return;
    }

    // Android/Chrome: capture install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const dismiss = () => {
    try { sessionStorage.setItem("pwa-dismissed", "1"); } catch {}
    setDismissed(true);
    setInstallPrompt(null);
    setShowIosHint(false);
  };

  if (dismissed) return null;

  if (showIosHint) {
    return (
      <div className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 rounded-2xl border border-brand-gold/20 bg-brand-dark/95 px-4 py-3 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="text-sm font-medium text-white">add atheles to home screen</p>
            <p className="mt-0.5 text-xs text-brand-grey">
              tap <span className="inline-block">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="inline h-3.5 w-3.5 align-middle">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
                </svg>
              </span> share, then &ldquo;Add to Home Screen&rdquo;
            </p>
          </div>
          <button type="button" onClick={dismiss} aria-label="dismiss" className="mt-0.5 text-brand-grey/50 hover:text-brand-grey">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  if (!installPrompt) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl border border-brand-gold/20 bg-brand-dark/95 px-4 py-3 shadow-2xl backdrop-blur-md">
      <div className="flex-1">
        <p className="text-sm font-medium text-white">add atheles to your home screen</p>
        <p className="text-xs text-brand-grey">fast access, works offline</p>
      </div>
      <button
        type="button"
        onClick={install}
        className="rounded-lg bg-brand-gold px-3 py-1.5 text-xs font-medium text-brand-dark"
      >
        install
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="dismiss"
        className="text-brand-grey/50 hover:text-brand-grey"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}

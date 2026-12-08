"use client";

import { useEffect, useState } from "react";

export function PwaRegister() {
  const [installPrompt, setInstallPrompt] = useState<Event & { prompt: () => Promise<void> } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Register service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Capture Android install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      try {
        const stored = sessionStorage.getItem("pwa-dismissed");
        if (!stored) setInstallPrompt(e as Event & { prompt: () => Promise<void> });
      } catch {}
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
  };

  if (!installPrompt || dismissed) return null;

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

"use client";

import { useReducedMotion } from "lib/hooks/use-reduced-motion";
import { useCallback, useEffect, useRef, useState } from "react";

// persists across client-side navigations so remounts don't re-hide the bar
let hasEnteredOnce = false;

export function AnnouncementBar({
  initialAnnouncements,
  rotationInterval = 5,
}: {
  initialAnnouncements?: string[];
  rotationInterval?: number;
}) {
  const [announcements] = useState(initialAnnouncements && initialAnnouncements.length > 0 ? initialAnnouncements : ["coming soon. who knows when.", "to ascend.", "authentic superiority."]);
  const [index, setIndex] = useState(0);
  const [entered, setEntered] = useState(hasEnteredOnce);
  const [paused, setPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const announcementsLenRef = useRef(announcements.length);
  const intervalMs = rotationInterval * 1000;

  useEffect(() => {
    announcementsLenRef.current = announcements.length;
  }, [announcements.length]);

  const startTimer = useCallback(() => {
    intervalRef.current = setInterval(() => {
      const len = announcementsLenRef.current;
      if (len > 1) setIndex((prev) => (prev + 1) % len);
    }, intervalMs);
  }, [intervalMs]);

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!paused) startTimer();
    return () => stopTimer();
  }, [paused, startTimer, stopTimer]);

  useEffect(() => {
    hasEnteredOnce = true;
    setEntered(true);
  }, []);

  const togglePause = () => {
    setPaused((p) => !p);
  };

  if (announcements.length === 0) return null;

  return (
    <div className={`announcement-bar-root relative flex h-8 items-center border-b border-brand-dark-gold/20 overflow-hidden bg-transparent ${entered ? "animate-announcement-bar-enter" : "navbar-pre-enter"}`}>
      <div className="min-w-[44px] flex-none" />

      <p
        key={index}
        className={`flex-1 text-center text-xs uppercase tracking-[0.18em] text-brand-dark-gold sm:text-[11px] sm:tracking-[0.25em] ${prefersReducedMotion ? "" : "animate-announce-fade"}`}
      >
        {announcements[index]}
      </p>

      <button
        type="button"
        onClick={togglePause}
        aria-label={paused ? "Play announcements" : "Pause announcements"}
        className="flex h-full min-w-[44px] flex-none items-center justify-center text-brand-dark-gold/70 transition-colors hover:text-brand-dark-gold"
      >
        {paused ? (
          <svg viewBox="0 0 10 12" fill="currentColor" className="h-2.5 w-2.5">
            <path d="M0 0l10 6-10 6z" />
          </svg>
        ) : (
          <svg viewBox="0 0 10 12" fill="currentColor" className="h-2.5 w-2.5">
            <rect x="0" y="0" width="3" height="12" />
            <rect x="7" y="0" width="3" height="12" />
          </svg>
        )}
      </button>
    </div>
  );
}

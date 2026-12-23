"use client";

import { useReducedMotion } from "lib/hooks/use-reduced-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export function AnnouncementBar({
  initialAnnouncements,
  rotationInterval = 5,
}: {
  initialAnnouncements?: string[];
  rotationInterval?: number;
}) {
  const [announcements] = useState(initialAnnouncements && initialAnnouncements.length > 0 ? initialAnnouncements : ["coming soon. who knows when.", "to ascend.", "authentic superiority."]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const announcementsLenRef = useRef(announcements.length);
  const lastScrollY = useRef(0);
  const hiddenRef = useRef(false);
  const rafRef = useRef(0);
  // Track positions for threshold-based hide/show
  const hideAtRef = useRef(Infinity);  // y when bar last hid
  const showAtRef = useRef(0);         // y when bar last appeared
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

  // Run before first paint: if the browser restored a non-zero scroll position,
  // start hidden immediately — no transition fires, no gap.
  useLayoutEffect(() => {
    const y = window.scrollY;
    lastScrollY.current = y;
    if (y > 60) {
      hiddenRef.current = true;
      hideAtRef.current = y;
      setHidden(true);
    } else {
      showAtRef.current = y;
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastScrollY.current;
        lastScrollY.current = y;

        // Always show within 10px of top
        if (y <= 10) {
          if (hiddenRef.current) {
            hiddenRef.current = false;
            showAtRef.current = y;
            setHidden(false);
          }
          return;
        }

        if (!hiddenRef.current && delta > 0) {
          // Scrolling down — hide only after 60px from where bar last appeared
          if (y - showAtRef.current > 60) {
            hiddenRef.current = true;
            hideAtRef.current = y;
            setHidden(true);
          }
        } else if (hiddenRef.current && delta < 0) {
          // Scrolling up — show after 30px of upward movement from hide point
          if (hideAtRef.current - y > 30) {
            hiddenRef.current = false;
            showAtRef.current = y;
            setHidden(false);
          }
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const togglePause = () => {
    setPaused((p) => !p);
  };

  if (announcements.length === 0) return null;

  const transition = prefersReducedMotion ? undefined : "max-height 0.3s ease, transform 0.3s ease";

  return (
    // Outer wrapper collapses height; inner bar slides up — both together give a clean hide
    <div style={{ maxHeight: hidden ? 0 : "2rem", overflow: "hidden", transition }}>
      <div
        className="announcement-bar-root relative flex h-8 items-center border-b border-brand-dark-gold/20 overflow-hidden bg-transparent"
        style={{ transform: hidden ? "translateY(-100%)" : "translateY(0)", transition }}
      >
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
    </div>
  );
}

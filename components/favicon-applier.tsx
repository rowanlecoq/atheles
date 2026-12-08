"use client";

import { useEffect, useRef } from "react";

export function FaviconApplier() {
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    const getUrl = (): string | null => {
      try {
        const cached = localStorage.getItem("atheles-site-theme");
        if (!cached) return null;
        const t = JSON.parse(cached);
        const faviconUrl = t.favicon as string | null;
        if (!faviconUrl) return null;
        const ts = localStorage.getItem("atheles-site-theme-ts") || "1";
        return `${faviconUrl}${faviconUrl.includes("?") ? "&" : "?"}_cb=${ts}`;
      } catch { return null; }
    };

    const apply = () => {
      const url = getUrl();
      if (!url) return;
      // Always force-apply on navigation — don't skip even if url matches,
      // because Next.js may have reset the link href back to the default.
      lastUrl.current = url;
      const links = document.querySelectorAll<HTMLLinkElement>(
        'link[rel="icon"], link[rel="shortcut icon"]'
      );
      if (links.length > 0) {
        links.forEach((l) => { l.href = url; });
      } else {
        const l = document.createElement("link");
        l.rel = "icon";
        l.href = url;
        document.head.insertBefore(l, document.head.firstChild);
      }
      const apple = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
      if (apple) apple.href = url;
    };

    apply();
    window.addEventListener("atheles-theme-updated", apply);
    const onVisible = () => { if (document.visibilityState === "visible") apply(); };
    document.addEventListener("visibilitychange", onVisible);

    // Next.js App Router resets <head> on every soft navigation.
    // Debounce so many rapid head mutations (title, scripts, styles) collapse into one check.
    // Only watch childList — attribute changes are ones we ourselves make, so ignore them.
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        const url = getUrl();
        if (!url) return;
        const links = document.querySelectorAll<HTMLLinkElement>(
          'link[rel="icon"], link[rel="shortcut icon"]'
        );
        let needsUpdate = false;
        links.forEach((l) => { if (l.href !== url) needsUpdate = true; });
        if (needsUpdate) apply();
      }, 100);
    });
    observer.observe(document.head, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("atheles-theme-updated", apply);
      document.removeEventListener("visibilitychange", onVisible);
      observer.disconnect();
    };
  }, []);
  return null;
}

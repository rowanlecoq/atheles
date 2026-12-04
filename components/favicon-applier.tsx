"use client";

import { useEffect, useRef } from "react";

export function FaviconApplier() {
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    const apply = () => {
      try {
        const cached = localStorage.getItem("atheles-site-theme");
        if (!cached) return;
        const t = JSON.parse(cached);
        const faviconUrl = t.favicon as string | null;
        if (!faviconUrl) return;
        // Cache-bust using the saved theme timestamp so the browser fetches
        // a fresh copy when the favicon changes but not on every render.
        const ts = localStorage.getItem("atheles-site-theme-ts") || "1";
        const url = `${faviconUrl}${faviconUrl.includes("?") ? "&" : "?"}_cb=${ts}`;
        if (url === lastUrl.current) return;
        lastUrl.current = url;
        // Update ALL existing icon links so the browser picks up the change.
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
      } catch {}
    };
    const onVisible = () => { if (document.visibilityState === "visible") apply(); };
    apply();
    window.addEventListener("atheles-theme-updated", apply);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("atheles-theme-updated", apply);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}

"use client";

import { useEffect } from "react";

export function FaviconApplier() {
  useEffect(() => {
    const apply = () => {
      try {
        const cached = localStorage.getItem("atheles-site-theme");
        if (!cached) return;
        const t = JSON.parse(cached);
        if (!t.favicon) return;
        const url = t.favicon as string;
        for (const rel of ["icon", "shortcut icon"]) {
          const link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
          if (link) link.href = url;
        }
        const apple = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
        if (apple) apple.href = url;
      } catch {}
    };
    apply();
    window.addEventListener("atheles-theme-updated", apply);
    return () => window.removeEventListener("atheles-theme-updated", apply);
  }, []);
  return null;
}

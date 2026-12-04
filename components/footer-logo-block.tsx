"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LogoSquare from "components/logo-square";

function readFooterSettings() {
  try {
    const cached = localStorage.getItem("atheles-site-theme");
    if (cached) {
      const t = JSON.parse(cached);
      return {
        align: (t.logoSmallAlign as "left" | "center" | "right") || "left",
      };
    }
  } catch {}
  return { align: "left" as const };
}

export function FooterLogoBlock() {
  const [align, setAlign] = useState<"left" | "center" | "right">("left");

  useEffect(() => {
    setAlign(readFooterSettings().align);
    const handler = () => setAlign(readFooterSettings().align);
    window.addEventListener("atheles-theme-updated", handler);
    return () => window.removeEventListener("atheles-theme-updated", handler);
  }, []);

  const justifyClass =
    align === "center" ? "justify-center" : align === "right" ? "justify-end" : "justify-start";
  const textAlign =
    align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left";

  return (
    <div className="space-y-4">
      <Link className={`flex w-full items-center ${justifyClass}`} href="/">
        <LogoSquare size="sm" />
      </Link>
      <p className={`text-xs uppercase tracking-[0.14em] text-brand-pale-gold sm:tracking-[0.2em] ${textAlign}`}>
        AUTHENTIC SUPERIORITY.
      </p>
    </div>
  );
}

"use client";

import Link from "next/link";
import LogoSquare from "components/logo-square";
import { useEffect, useState } from "react";

type Align = "extra-left" | "left" | "center" | "right" | "extra-right";

function readAlign(): Align {
  try {
    const cached = localStorage.getItem("atheles-site-theme");
    if (cached) {
      const t = JSON.parse(cached);
      if (t.logoSmallAlign) return t.logoSmallAlign as Align;
    }
  } catch {}
  return "left";
}

const alignStyle: Record<Align, React.CSSProperties> = {
  "extra-left": { marginLeft: "-32px" },
  "left":       {},
  "center":     { margin: "0 auto" },
  "right":      { marginLeft: "auto" },
  "extra-right":{ marginLeft: "auto", marginRight: "-32px" },
};

export function FooterLogoBlock() {
  const [align, setAlign] = useState<Align>("left");

  useEffect(() => {
    setAlign(readAlign());
    const onUpdate = () => setAlign(readAlign());
    window.addEventListener("atheles-theme-updated", onUpdate);
    return () => window.removeEventListener("atheles-theme-updated", onUpdate);
  }, []);

  return (
    <div className="space-y-4">
      <Link href="/" className="flex w-full" style={alignStyle[align]}>
        <LogoSquare size="sm" />
      </Link>
      <p className="text-xs uppercase tracking-[0.14em] text-brand-pale-gold sm:tracking-[0.2em]">
        AUTHENTIC SUPERIORITY.
      </p>
    </div>
  );
}

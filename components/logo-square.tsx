"use client";

import clsx from "clsx";
import Image from "next/image";
import { useEffect, useState } from "react";
import tan1Logo from "../tan1.png";
import tan2Logo from "../tan2.png";

function readLogos() {
  try {
    const cached = localStorage.getItem("atheles-site-theme");
    if (cached) {
      const t = JSON.parse(cached);
      return {
        d: t.logoDefault || null,
        h: t.logoHover || null,
        s: t.logoSmall || null,
        sw: t.logoSmallWidth ? Number(t.logoSmallWidth) : null,
      };
    }
  } catch {}
  return { d: null, h: null, s: null, sw: null };
}

export default function LogoSquare({ size }: { size?: "sm" | undefined }) {
  const [logos, setLogos] = useState<{ d: string | null; h: string | null; s: string | null; sw: number | null }>({ d: null, h: null, s: null, sw: null });

  useEffect(() => {
    setLogos(readLogos());
    const onThemeChange = () => setLogos(readLogos());
    window.addEventListener("atheles-theme-updated", onThemeChange);
    return () => window.removeEventListener("atheles-theme-updated", onThemeChange);
  }, []);

  const customDefault = logos.d;
  const customHover = logos.h;
  const customSmall = logos.s;
  const customSmallWidth = size === "sm" && logos.sw ? logos.sw : null;

  // Use small logo variant for "sm" size
  const defaultSrc = size === "sm" && customSmall ? customSmall : customDefault;
  const hoverSrc = size === "sm" && customSmall ? customSmall : (customHover || customDefault);

  return (
    <div
      className={clsx("relative", {
        "w-[95px] md:w-[110px]": !size,
        "w-[70px]": size === "sm" && !customSmallWidth,
      })}
      style={{
        aspectRatio: `${tan2Logo.width} / ${tan2Logo.height}`,
        ...(customSmallWidth ? { width: `${customSmallWidth}px`, maxWidth: "100%" } : {}),
      }}
    >
      {defaultSrc ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={defaultSrc}
            alt="ATHELES"
            className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300 group-hover:opacity-0"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hoverSrc || defaultSrc}
            alt="ATHELES"
            className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        </>
      ) : (
        <>
          <Image
            src={tan2Logo}
            alt="ATHELES"
            fill
            className="object-contain transition-opacity duration-300 group-hover:opacity-0"
            priority
          />
          <Image
            src={tan1Logo}
            alt="ATHELES"
            fill
            className="object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            priority
          />
        </>
      )}
    </div>
  );
}

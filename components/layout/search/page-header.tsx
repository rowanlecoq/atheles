"use client";

import { useAnimateInView } from "lib/hooks/use-animate-in-view";
import { SlideshowMedia } from "components/slideshow-media";
import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const collectionTitles: Record<string, string> = {
  mens: "mens",
  womens: "womens",
  accessories: "accessories",
  compressions: "compressions",
  tees: "tees",
  "t-shirts": "tees",
  sweatpants: "sweatpants",
  beaters: "beaters",
  "og-series": "og series",
};

function HeaderTitle({ title }: { title: string }) {
  const ref = useAnimateInView<HTMLHeadingElement>("fi-up 0.25s cubic-bezier(0.22,1,0.36,1) 0s both");
  return (
    <h1
      ref={ref}
      className="fi-anim mb-2 font-heading text-3xl tracking-[0.08em] text-brand-gold sm:text-4xl md:text-5xl"
    >
      {title}
    </h1>
  );
}

export default function SearchPageHeader() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const collection = segments.length > 1 ? segments[segments.length - 1]! : null;
  const title = collection ? collectionTitles[collection] || collection : "store";

  const bannerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bannerRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.transform = "translateY(20px)";
    let raf1 = 0, raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const dur = window.matchMedia("(pointer: coarse)").matches ? "0.45s" : "0.7s";
        el.style.transition = `transform ${dur} cubic-bezier(0.22,1,0.36,1)`;
        el.style.transform = "translateY(0)";
        el.addEventListener("transitionend", () => {
          el.style.transform = "";
          el.style.transition = "";
        }, { once: true });
      });
    });
    return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); };
  }, []);

  return (
    <div ref={bannerRef} className="relative overflow-hidden border-b border-brand-dark-gold/20">
      {/* Hero background image — slideshow */}
      <SlideshowMedia
        slotKey="store_header"
        className="object-cover object-center"
        sizes="100vw"
        priority
      />
      <div className="search-header-overlay absolute inset-0 bg-gradient-to-b from-brand-dark/30 via-brand-dark/50 to-brand-dark/70" />
      {/* Content */}
      <div className="relative px-4 pb-8 pt-10 sm:pb-10 sm:pt-14">
        <div className="mx-auto max-w-(--breakpoint-2xl) text-center">
          <HeaderTitle key={title} title={title} />
        </div>
      </div>
    </div>
  );
}

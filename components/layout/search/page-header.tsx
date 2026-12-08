"use client";

import { useAnimateInView } from "lib/hooks/use-animate-in-view";
import { SlideshowMedia } from "components/slideshow-media";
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

  return (
    <div className="relative overflow-hidden border-b border-brand-dark-gold/20" style={{ position: "relative", overflow: "hidden" }}>
      {/* Hero background image — slideshow */}
      <SlideshowMedia
        slotKey="store_header"
        className="object-cover object-center"
        sizes="100vw"
        priority
      />
      <div className="search-header-overlay absolute inset-0 bg-gradient-to-b from-brand-dark/30 via-brand-dark/50 to-brand-dark/70" />
      {/* Content */}
      <div className="relative px-4 pb-8 pt-10 sm:pb-10 sm:pt-14" style={{ position: "relative", paddingTop: 40, paddingBottom: 32 }}>
        <div className="mx-auto max-w-(--breakpoint-2xl) text-center" style={{ textAlign: "center" }}>
          <HeaderTitle key={title} title={title} />
        </div>
      </div>
    </div>
  );
}

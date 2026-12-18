"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import Link from "next/link";
import { type AthleteData } from "lib/athletes";

type Social = { platform: string; url: string };

function socialUrl(s: Social): string {
  if (s.platform === "email" || (s.url.includes("@") && !s.url.startsWith("http"))) return `mailto:${s.url}`;
  if (s.platform === "snapchat" && !s.url.startsWith("http")) return `https://www.snapchat.com/add/${s.url}`;
  if (s.url.startsWith("http")) return s.url;
  return `https://${s.url}`;
}

function SocialIcon({ platform }: { platform: string }) {
  const cls = "h-4 w-4";
  switch (platform.toLowerCase()) {
    case "tiktok":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.12a8.16 8.16 0 0 0 4.83 1.55V7.22a4.85 4.85 0 0 1-1.06-.53z" /></svg>;
    case "instagram":
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="5" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
    case "youtube":
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><rect x="2" y="4" width="20" height="16" rx="4" /><polygon points="10,8 16,12 10,16" fill="currentColor" stroke="none" /></svg>;
    case "linkedin":
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>;
    case "snapchat":
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><path d="M12 2C8 2 5.5 4.5 5.5 8v2.5c0 .5-.5 1-1.5 1.2-.5.1-1 .5-1 1s.5.9 1 1c1 .2 1.5.5 1.5 1 0 .3-.2.6-.5.9-.8.8-1 1.3-1 1.8 0 .8.8 1.2 1.5 1.4 1 .3 1.5.5 1.5 1.2 0 1 2 2 5 2s5-1 5-2c0-.7.5-.9 1.5-1.2.7-.2 1.5-.6 1.5-1.4 0-.5-.2-1-1-1.8-.3-.3-.5-.6-.5-.9 0-.5.5-.8 1.5-1 .5-.1 1-.5 1-1s-.5-.9-1-1c-1-.2-1.5-.7-1.5-1.2V8c0-3.5-2.5-6-6.5-6z" /></svg>;
    case "email":
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M22 4L12 13 2 4" /></svg>;
    case "twitter":
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><path d="M4 4l11.7 16h4.3L8.3 4H4z" /><path d="M4 20l6.8-8" /><path d="M20 4l-6.8 8" /></svg>;
    default:
      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={cls}><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>;
  }
}

function getYoutubeThumbnail(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]+)/);
  return match ? `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg` : null;
}

function isMediaUrl(url: string) {
  return url.includes("youtube.com") || url.includes("youtu.be") || url.includes("instagram.com") || url.includes("tiktok.com") || url.endsWith(".mp4") || url.endsWith(".webm");
}

function getEmbedUrl(url: string): { type: "youtube" | "instagram" | "tiktok" | "video" | "image"; embedUrl: string } {
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]+)/);
  if (ytMatch) return { type: "youtube", embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}` };
  const igMatch = url.match(/instagram\.com\/(?:p|reel)\/([\w-]+)/);
  if (igMatch) return { type: "instagram", embedUrl: `https://www.instagram.com/p/${igMatch[1]}/embed` };
  const ttMatch = url.match(/tiktok\.com\/@[\w.]+\/video\/(\d+)/);
  if (ttMatch) return { type: "tiktok", embedUrl: `https://www.tiktok.com/embed/v2/${ttMatch[1]}` };
  if (url.endsWith(".mp4") || url.endsWith(".webm")) return { type: "video", embedUrl: url };
  return { type: "image", embedUrl: url };
}

function useCountUp(target: number, duration = 1400) {
  const [count, setCount] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startedRef = useRef(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!target || startedRef.current) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          observer.disconnect();
          const startTime = Date.now();
          const tick = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - (1 - progress) ** 3;
            setCount(Math.round(eased * target));
            if (progress < 1) rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return { count, ref };
}

type AthleteWithSocials = Omit<AthleteData, "socials"> & { socials: Social[]; promoCode?: string; promoValue?: string };

function PromoCodeReveal({ code, value }: { code: string; value?: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (revealed) {
    return (
      <div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-lg font-medium tracking-widest text-brand-gold">{code}</span>
          <button type="button" onClick={copy} className="rounded-lg border border-brand-gold/30 px-2.5 py-1 text-[10px] text-brand-gold transition-colors hover:bg-brand-gold/10">
            {copied ? "copied!" : "copy"}
          </button>
        </div>
        {value && <p className="mt-1.5 text-xs text-brand-grey">{value} off your order at checkout</p>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRevealed(true)}
      className="relative w-full overflow-hidden rounded-xl px-4 py-3.5 font-heading text-sm uppercase tracking-wider text-brand-dark"
      style={{ background: "linear-gradient(135deg, #b8860b 0%, #d4af37 40%, #f5e6a3 60%, #d4af37 80%, #b8860b 100%)" }}
    >
      <div
        className="absolute inset-0 opacity-80"
        style={{
          background: "linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.25) 48%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0.25) 52%, transparent 70%)",
          animation: "promoShimmer 2s ease-in-out infinite",
        }}
      />
      <span className="relative z-10">tap to reveal your code</span>
      <style>{`@keyframes promoShimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }`}</style>
    </button>
  );
}

export default function AthleteProfilePage({ athlete }: { athlete: AthleteWithSocials }) {
  const galleryImages = [athlete.image, ...(athlete.images || [])].filter(Boolean) as string[];
  const [lightbox, setLightbox] = useState<{ items: string[]; index: number } | null>(null);
  const [embedLoading, setEmbedLoading] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const { count: yearsCount, ref: yearsRef } = useCountUp(athlete.yearsTraining ?? 0);

  useEffect(() => {
    if (!lightbox) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setLightbox(null); setEmbedLoading(false); setZoom(false); }
      if (e.key === "ArrowLeft" && lightbox.items.length > 1) { setEmbedLoading(true); setZoom(false); setLightbox(l => l ? { ...l, index: (l.index - 1 + l.items.length) % l.items.length } : null); }
      if (e.key === "ArrowRight" && lightbox.items.length > 1) { setEmbedLoading(true); setZoom(false); setLightbox(l => l ? { ...l, index: (l.index + 1) % l.items.length } : null); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightbox]);

  useEffect(() => {
    if (!lightbox) return;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, [lightbox]);

  useEffect(() => { setZoom(false); }, [lightbox?.index]);

  const openLightbox = (idx: number) => {
    if (galleryImages.length === 0) return;
    setEmbedLoading(isMediaUrl(galleryImages[idx] || ""));
    setLightbox({ items: galleryImages, index: idx });
  };

  const statCount = [athlete.sport, athlete.hometown, athlete.yearsTraining].filter(Boolean).length;
  const hasStats = statCount > 0;
  const hasKit = (athlete.kit || []).filter((k) => k.handle).length > 0;
  const hasTrainingSplit = (athlete.trainingSplit || []).filter((s) => s.day || s.focus).length > 0;

  const todayShort = new Date().toLocaleDateString("en-US", { weekday: "short" }).toLowerCase().slice(0, 3);

  return (
    <div className="bg-brand-dark">
      {/* Banner */}
      <div className="relative h-[42vh] min-h-[240px] max-h-[420px] overflow-hidden bg-brand-dark">
        {athlete.banner ? (
          <>
            {/* Blurred bg so the full image has a backdrop */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={athlete.banner} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-60" />
            {/* Full image contained */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={athlete.banner} alt={athlete.name} className="relative h-full w-full object-contain" />
          </>
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-white/5 via-brand-dark to-brand-dark" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/40 to-brand-dark/10" />

        {/* Back button */}
        <Link
          href="/athletes"
          className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 text-xs text-white/80 backdrop-blur-sm transition-colors hover:bg-black/60 hover:text-white"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          athletes
        </Link>

        {/* Athlete info overlaid at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
          <h1 className="font-heading text-4xl text-white drop-shadow-lg sm:text-5xl md:text-6xl">{athlete.name}</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-brand-gold">{athlete.role}</p>
          {athlete.socials.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {athlete.socials.map((s) => (
                <a
                  key={s.platform + s.url}
                  href={socialUrl(s)}
                  target={socialUrl(s).startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white/70 backdrop-blur-sm transition-colors hover:bg-black/60 hover:text-white"
                  aria-label={s.platform}
                >
                  <SocialIcon platform={s.platform} />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">

        {/* Description quote */}
        {athlete.description && (
          <div className="mb-10 border-l-2 border-brand-gold pl-5">
            <p className="text-xl font-light italic leading-relaxed text-white sm:text-2xl">
              {athlete.description}
            </p>
          </div>
        )}

        {/* Stats row */}
        {hasStats && (
          <div className="mb-10">
            <div
              className={`grid gap-4 text-center ${
                statCount === 1
                  ? "max-w-xs mx-auto grid-cols-1"
                  : statCount === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
              }`}
            >
              {athlete.sport && (
                <div>
                  <p className="font-heading text-2xl text-brand-gold sm:text-3xl">{athlete.sport}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-brand-grey">sport</p>
                </div>
              )}
              {athlete.hometown && (
                <div>
                  <p className="font-heading text-2xl text-brand-gold sm:text-3xl">{athlete.hometown}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-brand-grey">hometown</p>
                </div>
              )}
              {athlete.yearsTraining ? (
                <div ref={yearsRef}>
                  <p className="font-heading text-2xl text-brand-gold sm:text-3xl">{yearsCount}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-brand-grey">years training</p>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Photo grid */}
        {galleryImages.length > 0 && (
          <div className="mb-10">
            <div className="grid grid-cols-3 gap-0.5">
              {galleryImages.map((item, idx) => {
                const ytThumb = getYoutubeThumbnail(item);
                return (
                  <button
                    key={`${item}-${idx}`}
                    type="button"
                    onClick={() => openLightbox(idx)}
                    className="group relative aspect-square overflow-hidden bg-white/5"
                  >
                    {ytThumb ? (
                      <div className="relative h-full w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={ytThumb} alt="" className="h-full w-full object-cover" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60">
                            <span className="ml-0.5 text-sm text-white">▶</span>
                          </div>
                        </div>
                      </div>
                    ) : isMediaUrl(item) ? (
                      <div className="flex h-full w-full items-center justify-center bg-white/5">
                        <span className="text-2xl text-brand-grey">▶</span>
                      </div>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/0 transition-colors duration-200 group-hover:bg-black/15" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Their kit */}
        {hasKit && (
          <div className="mb-10">
            <h2 className="mb-4 text-[10px] uppercase tracking-wider text-brand-grey">their kit</h2>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" style={{ scrollbarWidth: "none" }}>
              {(athlete.kit || []).map((item, idx) => (
                <Link
                  key={idx}
                  href={`/product/${item.handle}`}
                  className="flex-none rounded-xl border border-brand-dark-gold/20 bg-white/[0.02] px-4 py-3 text-sm text-white transition-colors hover:border-brand-gold/40 hover:text-brand-gold"
                >
                  {item.label || item.handle}
                  <span className="ml-2 text-xs text-brand-grey">→</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Training split */}
        {hasTrainingSplit && (
          <div className="mb-10">
            <h2 className="mb-4 text-[10px] uppercase tracking-wider text-brand-grey">training split</h2>
            <div className="space-y-1.5">
              {(athlete.trainingSplit || []).map((item, idx) => {
                const isToday = item.day.toLowerCase().slice(0, 3) === todayShort;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-4 rounded-lg px-4 py-2.5 ${
                      isToday
                        ? "border border-brand-gold/20 bg-brand-gold/5"
                        : "border border-brand-dark-gold/10 bg-white/[0.02]"
                    }`}
                  >
                    <span
                      className={`w-10 flex-none text-xs font-medium uppercase tracking-wider ${
                        isToday ? "text-brand-gold" : "text-brand-grey"
                      }`}
                    >
                      {item.day.slice(0, 3)}
                    </span>
                    <span className="text-sm text-white">{item.focus}</span>
                    {isToday && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-brand-gold/60">today</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Promo code reveal */}
        {athlete.promoCode && (
          <div className="mb-10 rounded-xl border border-brand-gold/20 bg-brand-gold/5 p-5">
            <p className="mb-3 text-[10px] uppercase tracking-wider text-brand-dark-gold">exclusive discount</p>
            <PromoCodeReveal code={athlete.promoCode} value={athlete.promoValue} />
          </div>
        )}

        {/* Interests */}
        {(athlete.hobbies || []).length > 0 && (
          <div className="mb-6">
            <h2 className="mb-3 text-[10px] uppercase tracking-wider text-brand-grey">interests</h2>
            <div className="flex flex-wrap gap-1.5">
              {(athlete.hobbies || []).map((hobby) => (
                <span key={hobby} className="rounded-full border border-brand-dark-gold/20 px-3 py-1 text-xs text-brand-grey">
                  {hobby}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && typeof document !== "undefined" && createPortal(
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50"
          onClick={() => { setLightbox(null); setEmbedLoading(false); setZoom(false); }}
        >
          <button type="button" onClick={() => { setLightbox(null); setEmbedLoading(false); setZoom(false); }} className="absolute right-4 top-4 z-10 text-white/70 hover:text-white transition-colors" aria-label="close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-8 w-8"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
          {lightbox.items.length > 1 && (
            <button type="button" onClick={(e) => { e.stopPropagation(); setEmbedLoading(true); setZoom(false); setLightbox({ ...lightbox, index: (lightbox.index - 1 + lightbox.items.length) % lightbox.items.length }); }} className="absolute left-3 top-1/2 z-10 flex h-16 w-11 -translate-y-1/2 items-center justify-center text-white/70 hover:text-white" aria-label="previous">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-6 w-6 sm:h-8 sm:w-8"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
          )}
          <motion.div key={lightbox.index} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} onClick={(e) => e.stopPropagation()} className="relative flex items-center justify-center">
            {embedLoading && <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-black/80"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-gold/30 border-t-brand-gold" /></div>}
            {(() => {
              const item = lightbox.items[lightbox.index] || "";
              const embed = getEmbedUrl(item);
              if (embed.type === "youtube") return <iframe src={`${embed.embedUrl}?autoplay=1&mute=0&rel=0`} className="aspect-video w-[88vw] max-w-3xl rounded-lg" allowFullScreen allow="autoplay" onLoad={() => setEmbedLoading(false)} />;
              if (embed.type === "instagram" || embed.type === "tiktok") return <iframe src={embed.embedUrl} className="h-[80vh] w-[88vw] max-w-md rounded-lg" allowFullScreen onLoad={() => setEmbedLoading(false)} />;
              if (embed.type === "video") return <video src={embed.embedUrl} controls autoPlay className="max-h-[80vh] rounded-lg" onCanPlay={() => setEmbedLoading(false)} />;
              return (
                <div className={`relative inline-block overflow-hidden rounded-lg ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`} onPointerDown={(e) => { if (e.pointerType === "touch") return; if (!zoom) { const r = e.currentTarget.getBoundingClientRect(); setZoomOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); } setZoom(z => !z); }} onPointerMove={(e) => { if (e.pointerType === "touch" || !zoom) return; const r = e.currentTarget.getBoundingClientRect(); setZoomOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }} onPointerLeave={(e) => { if (e.pointerType !== "touch" && zoom) setZoom(false); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item} alt="" className="block max-h-[80vh] max-w-[88vw] object-contain transition-transform duration-200" style={zoom ? { transform: "scale(2.5)", transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` } : undefined} onLoad={() => setEmbedLoading(false)} />
                </div>
              );
            })()}
          </motion.div>
          {lightbox.items.length > 1 && (
            <button type="button" onClick={(e) => { e.stopPropagation(); setEmbedLoading(true); setZoom(false); setLightbox({ ...lightbox, index: (lightbox.index + 1) % lightbox.items.length }); }} className="absolute right-3 top-1/2 z-10 flex h-16 w-11 -translate-y-1/2 items-center justify-center text-white/70 hover:text-white" aria-label="next">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-6 w-6 sm:h-8 sm:w-8"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          )}
          {lightbox.items.length > 1 && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-xs text-white/60 backdrop-blur-sm">{lightbox.index + 1} / {lightbox.items.length}</p>
          )}
        </motion.div>,
        document.body,
      )}
    </div>
  );
}

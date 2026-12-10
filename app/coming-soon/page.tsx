"use client";

import LogoSquare from "components/logo-square";
import { useEffect, useState } from "react";

type LockData = {
  message: string;
  countdownEndsAt: string | null;
  backgroundImage: string | null;
  hasPassword: boolean;
  bgGrayscale: boolean;
  bgOpacity: number;
};

function Countdown({ endsAt }: { endsAt: string }) {
  const [parts, setParts] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = new Date(endsAt).getTime() - Date.now();
      if (diff <= 0) { setParts({ d: 0, h: 0, m: 0, s: 0 }); return; }
      setParts({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  return (
    <div className="flex gap-6 text-center sm:gap-10">
      {(["days", "hours", "min", "sec"] as const).map((label, i) => {
        const val = [parts.d, parts.h, parts.m, parts.s][i];
        return (
          <div key={label}>
            <div className="font-heading text-5xl tabular-nums text-brand-gold sm:text-6xl">
              {String(val).padStart(2, "0")}
            </div>
            <div className="mt-1.5 text-[10px] uppercase tracking-[0.25em] text-brand-dark-gold">
              {label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ComingSoonPage() {
  const [data, setData] = useState<LockData>({
    message: "Something big is coming.",
    countdownEndsAt: null,
    backgroundImage: null,
    hasPassword: false,
    bgGrayscale: false,
    bgOpacity: 100,
  });
  const [loaded, setLoaded] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailState, setEmailState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [emailMsg, setEmailMsg] = useState("");
  const [passState, setPassState] = useState<"idle" | "loading" | "wrong">("idle");

  useEffect(() => {
    document.body.style.overscrollBehavior = "none";
    return () => { document.body.style.overscrollBehavior = ""; };
  }, []);

  useEffect(() => {
    fetch("/api/site-lock")
      .then((r) => r.json())
      .then((d) => {
        setData({
          message: d.message || "Something big is coming.",
          countdownEndsAt: d.countdownEndsAt || null,
          backgroundImage: d.backgroundImage || null,
          hasPassword: true, // always show password entry — server validates
          bgGrayscale: !!d.bgGrayscale,
          bgOpacity: d.bgOpacity ?? 100,
        });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const joinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setEmailState("loading");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      if (d.ok) {
        setEmailState("done");
        setEmailMsg(d.alreadyJoined ? "you're already on the list." : "you're in. we'll let you know.");
      } else {
        setEmailState("error");
        setEmailMsg("something went wrong. try again.");
      }
    } catch {
      setEmailState("error");
      setEmailMsg("something went wrong. try again.");
    }
  };

  const enterWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setPassState("loading");
    try {
      const res = await fetch("/api/site-lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.href = "/";
      } else {
        setPassState("wrong");
      }
    } catch {
      setPassState("wrong");
    }
  };

  const countdownActive = data.countdownEndsAt && new Date(data.countdownEndsAt) > new Date();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overscroll-none px-4 py-16">
      {/* Background image with overlay */}
      {data.backgroundImage && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.backgroundImage}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              opacity: data.bgOpacity / 100,
              filter: data.bgGrayscale ? "grayscale(1)" : undefined,
            }}
          />
          <div className="absolute inset-0 bg-brand-dark/70" />
        </>
      )}

      {/* Content — hidden until real data loads to prevent default-text flash */}
      <div className={`relative z-10 w-full max-w-sm space-y-10 text-center transition-opacity duration-300 ${loaded ? "animate-profile-slide-up opacity-100" : "opacity-0"}`}>
        {/* Brand */}
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="group">
              <LogoSquare />
            </div>
          </div>
          <h1 className="font-heading text-3xl leading-snug text-brand-gold sm:text-4xl">
            {data.message}
          </h1>
        </div>

        {/* Countdown */}
        {countdownActive && (
          <div className="flex justify-center">
            <Countdown endsAt={data.countdownEndsAt!} />
          </div>
        )}

        <div className="mx-auto h-px w-20 bg-brand-dark-gold/30" />

        {/* Waitlist */}
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-brand-dark-gold">join the club</p>
          <p className="text-sm text-brand-grey">be the first to know about new drops, exclusive offers, and upcoming releases.</p>
          {emailState === "done" ? (
            <p className="text-sm text-brand-gold">{emailMsg}</p>
          ) : (
            <form onSubmit={joinWaitlist} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your email"
                className="min-h-[44px] flex-1 rounded-lg border border-brand-dark-gold/30 bg-brand-dark/60 px-4 py-2.5 text-sm text-white placeholder-brand-grey/50 outline-none backdrop-blur-sm focus:border-brand-gold/50"
              />
              <button
                type="submit"
                disabled={emailState === "loading" || !email}
                className="min-h-[44px] rounded-lg bg-brand-gold/15 px-5 text-sm text-brand-gold backdrop-blur-sm transition-colors hover:bg-brand-gold/25 disabled:opacity-40"
              >
                {emailState === "loading" ? "..." : "join"}
              </button>
            </form>
          )}
          {emailState === "error" && <p className="text-xs text-red-400">{emailMsg}</p>}
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-brand-dark-gold/20" />
          <span className="text-[10px] uppercase tracking-[0.2em] text-brand-dark-gold/50">or</span>
          <div className="h-px flex-1 bg-brand-dark-gold/20" />
        </div>

        {/* Password */}
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-brand-dark-gold">have access?</p>
          <form onSubmit={enterWithPassword} autoComplete="off" className="flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              name="site-access-code"
              autoComplete="off"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPassState("idle"); }}
              placeholder="enter password"
              className="min-h-[44px] flex-1 rounded-lg border border-brand-dark-gold/30 bg-brand-dark/60 px-4 py-2.5 text-sm text-white placeholder-brand-grey/50 outline-none backdrop-blur-sm focus:border-brand-gold/50"
            />
            <button
              type="submit"
              disabled={passState === "loading" || !password}
              className="min-h-[44px] rounded-lg border border-brand-gold/35 px-5 text-sm text-brand-gold backdrop-blur-sm transition-colors hover:border-brand-gold/70 hover:bg-brand-gold/10 disabled:opacity-40"
            >
              {passState === "loading" ? "..." : "enter"}
            </button>
          </form>
          {passState === "wrong" && <p className="text-xs text-red-400">incorrect password.</p>}
        </div>

        {/* Socials */}
        <div className="flex justify-center gap-6 pt-2">
          <a href="https://www.tiktok.com/@atheles.co" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="text-brand-dark-gold transition-colors hover:text-brand-gold">
            <span className="sr-only">TikTok</span>
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.12a8.16 8.16 0 0 0 4.83 1.55V7.22a4.85 4.85 0 0 1-1.06-.53z" />
            </svg>
          </a>
          <a href="https://www.instagram.com/atheles.co/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-brand-dark-gold transition-colors hover:text-brand-gold">
            <span className="sr-only">Instagram</span>
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
          <a href="https://www.linkedin.com/company/atheles" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-brand-dark-gold transition-colors hover:text-brand-gold">
            <span className="sr-only">LinkedIn</span>
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
              <rect x="2" y="9" width="4" height="12" />
              <circle cx="4" cy="4" r="2" />
            </svg>
          </a>
          <a href="https://discord.com/invite/MQCvChqPzN" target="_blank" rel="noopener noreferrer" aria-label="Discord" className="text-brand-dark-gold transition-colors hover:text-brand-gold">
            <span className="sr-only">Discord</span>
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="-1 -1 26 26" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026c.462-.62.874-1.275 1.226-1.963a.075.075 0 0 0-.041-.104 13.201 13.201 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.245.195.372.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.03z" />
              <path d="M8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38z" />
              <path d="M15.98 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}

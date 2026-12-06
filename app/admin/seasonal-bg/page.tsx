"use client";

import { useEffect, useState } from "react";

const BG_OPTIONS = [
  { id: null,          label: "none",          swatch: "#1e1e1e" },
  { id: "snow",        label: "snow",          swatch: "linear-gradient(135deg,#d8eeff 0%,#78b8f0 35%,#2858c8 65%,#060d1a 100%)" },
  { id: "hearts",      label: "hearts",        swatch: "linear-gradient(135deg,#ff8098 0%,#f02060 35%,#980040 65%,#100008 100%)" },
  { id: "rain",        label: "rain",          swatch: "linear-gradient(135deg,#8098c8 0%,#3060a8 38%,#102060 68%,#050810 100%)" },
  { id: "rainbow",     label: "rainbow",       swatch: "linear-gradient(135deg,#ff5050 0%,#ffd020 20%,#30e050 40%,#20c0ff 60%,#c050ff 80%,#ff50a0 100%)" },
  { id: "halloween",   label: "halloween",     swatch: "linear-gradient(135deg,#ff8000 0%,#9000e0 45%,#500078 70%,#0a0210 100%)" },
  { id: "summer",      label: "summer",        swatch: "linear-gradient(135deg,#ffe040 0%,#ffaa00 35%,#e05000 65%,#1a0800 100%)" },
  { id: "stpatricks",  label: "st. patrick's", swatch: "linear-gradient(135deg,#60e050 0%,#20a030 35%,#005018 65%,#010a02 100%)" },
  { id: "blackfriday", label: "black friday",  swatch: "linear-gradient(135deg,#ffe060 0%,#c8a020 35%,#604800 65%,#050300 100%)" },
] as const;

export default function AdminSeasonalBgPage() {
  const [current, setCurrent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [mediaInput, setMediaInput] = useState("");
  const [mediaEditing, setMediaEditing] = useState(false);

  const isMedia = typeof current === "string" && current.startsWith("media:");
  const currentMediaUrl = isMedia ? current.slice(6) : "";

  useEffect(() => {
    fetch("/api/admin/default-bg")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d !== null) setCurrent(d.bg); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const save = async (bg: string | null) => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/default-bg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bg }),
      });
      if (res.ok) {
        setCurrent(bg);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch {}
    setSaving(false);
  };

  const saveMedia = async (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    await save(`media:${trimmed}`);
    setMediaEditing(false);
    setMediaInput("");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-8">
        <a href="/admin" className="inline-flex items-center gap-1.5 text-xs text-brand-grey hover:text-brand-gold">
          ← back to dashboard
        </a>
        <h1 className="mt-3 font-heading text-2xl text-brand-gold">seasonal background</h1>
        <p className="mt-1 text-sm text-brand-grey">
          set a site-wide animated background for holidays. visitors who have no profile background selected will see this.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {[0,1,2,3,4,5,6,7,8].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {BG_OPTIONS.map((opt) => {
            const isSelected = current === opt.id;
            return (
              <button
                key={opt.id ?? "none"}
                type="button"
                onClick={() => save(opt.id)}
                disabled={saving}
                className="group relative flex flex-col items-center gap-2 rounded-xl border p-3 transition-all disabled:opacity-50"
                style={{
                  borderColor: isSelected ? "var(--color-brand-gold)" : "rgba(127,111,76,0.18)",
                  background: isSelected ? "rgba(204,177,115,0.08)" : "transparent",
                  boxShadow: isSelected
                    ? "0 0 0 1px var(--color-brand-gold), 0 0 12px color-mix(in srgb, var(--color-brand-gold) 18%, transparent)"
                    : undefined,
                }}
              >
                <div
                  className="h-14 w-full rounded-lg"
                  style={{ background: opt.swatch }}
                />
                <span className="text-[11px] uppercase tracking-wider text-brand-pale-gold">
                  {opt.label}
                </span>
                {isSelected && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-gold" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Photo / video background */}
      <div className="mt-8 rounded-xl border border-brand-dark-gold/20 bg-white/[0.02] p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/90">photo / video background</p>
            <p className="mt-0.5 text-xs text-brand-grey/60">
              replaces all animated themes — paste a direct URL to an image or video
            </p>
          </div>
          {isMedia && !mediaEditing && (
            <button
              type="button"
              onClick={() => { setMediaInput(currentMediaUrl); setMediaEditing(true); }}
              className="text-xs text-brand-gold hover:text-brand-light-gold transition-colors"
            >
              change
            </button>
          )}
        </div>

        {mediaEditing ? (
          <div className="space-y-2">
            <input
              type="url"
              value={mediaInput}
              onChange={(e) => setMediaInput(e.target.value)}
              placeholder="https://example.com/background.mp4"
              className="w-full rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-brand-gold/40 focus:outline-none transition-colors"
              onKeyDown={(e) => { if (e.key === "Enter") saveMedia(mediaInput); }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => saveMedia(mediaInput)}
                disabled={saving || !mediaInput.trim()}
                className="rounded-lg bg-brand-gold px-4 py-1.5 text-xs uppercase tracking-wider text-brand-dark transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                apply
              </button>
              <button
                type="button"
                onClick={() => { setMediaEditing(false); setMediaInput(""); }}
                className="text-xs text-brand-grey hover:text-white transition-colors"
              >
                cancel
              </button>
              {isMedia && (
                <button
                  type="button"
                  onClick={() => { save(null); setMediaEditing(false); setMediaInput(""); }}
                  className="ml-auto text-xs text-red-400/70 hover:text-red-400 transition-colors"
                >
                  remove
                </button>
              )}
            </div>
          </div>
        ) : isMedia ? (
          <p className="truncate rounded-lg border border-brand-dark-gold/10 bg-brand-dark-gold/5 px-3 py-2 text-xs text-brand-grey/60">
            {currentMediaUrl}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => setMediaEditing(true)}
            disabled={saving}
            className="rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-4 py-2.5 text-xs text-brand-grey/50 hover:text-brand-grey transition-colors disabled:opacity-50"
          >
            + add photo or video URL
          </button>
        )}
      </div>

      {saved && (
        <p className="mt-6 text-xs text-green-400">saved! changes take effect within a minute.</p>
      )}

      <p className="mt-8 text-xs text-brand-grey/50">
        this sets the default animated canvas background for all visitors. users can override it from their profile.
        animations only appear on desktop (non-touch devices). set to none to show no background effect.
      </p>
    </div>
  );
}

"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";
import type { MediaConfig, MediaItem } from "lib/media-config";
import { DEFAULT_MEDIA_CONFIG, isVideoUrl, makeItemId } from "lib/media-config";

type SiteTheme = {
  brandGold: string;
  brandDarkGold: string;
  brandDark: string;
  headingStyle: "solid" | "gradient";
  headingColor: string;
  headingGradientFrom: string;
  headingGradientTo: string;
  logoDefault: string | null;
  logoHover: string | null;
  logoSmall: string | null;
  favicon: string | null;
  logoSmallWidth: number;
  logoSmallAlign: "extra-left" | "left" | "center" | "right" | "extra-right";
  lightAccent: string;
  lightBackground: string;
  lightText: string;
  siteTitle: string;
  siteDescription: string;
};

const DEFAULT_THEME: SiteTheme = {
  brandGold: "#ccb173",
  brandDarkGold: "#7f6f4c",
  brandDark: "#1a1a1a",
  headingStyle: "solid",
  headingColor: "#ccb173",
  headingGradientFrom: "#ccb173",
  headingGradientTo: "#e5c685",
  logoDefault: null,
  logoHover: null,
  logoSmall: null,
  favicon: null,
  logoSmallWidth: 70,
  logoSmallAlign: "left",
  lightAccent: "#6e5214",
  lightBackground: "#e8dfc9",
  lightText: "#4a4030",
  siteTitle: "atheles: official store 🔱 to ascend.",
  siteDescription: "the new era of gymwear and streetwear. unlock your fullest potential 🔱 craft your aesthetic.",
};

const BG_OPTIONS = [
  { id: null,          label: "none",          swatch: null },
  { id: "snow",        label: "snow",          swatch: "linear-gradient(135deg,#d8eeff 0%,#78b8f0 35%,#2858c8 65%,#060d1a 100%)" },
  { id: "hearts",      label: "hearts",        swatch: "linear-gradient(135deg,#ff8098 0%,#f02060 35%,#980040 65%,#100008 100%)" },
  { id: "rain",        label: "rain",          swatch: "linear-gradient(135deg,#8098c8 0%,#3060a8 38%,#102060 68%,#050810 100%)" },
  { id: "rainbow",     label: "rainbow",       swatch: "linear-gradient(135deg,#ff5050 0%,#ffd020 20%,#30e050 40%,#20c0ff 60%,#c050ff 80%,#ff50a0 100%)" },
  { id: "halloween",   label: "halloween",     swatch: "linear-gradient(135deg,#8020c0 0%,#50008a 45%,#200050 70%,#0a0210 100%)" },
  { id: "stpatricks",  label: "st. patrick's", swatch: "linear-gradient(135deg,#60e050 0%,#20a030 35%,#005018 65%,#010a02 100%)" },
  { id: "blackfriday", label: "black friday",  swatch: "linear-gradient(135deg,#c8c8c8 0%,#707070 35%,#282828 65%,#050505 100%)" },
] as const;

const SEASONAL_PRESETS = [
  { name: "default",    bgId: null as string | null | undefined,  gold: "#ccb173", darkGold: "#7f6f4c", dark: "#1a1a1a", from: "#ccb173", to: "#e5c685", style: "gradient" as const, lightAccent: "#6e5214", lightBg: "#e8dfc9", lightText: "#4a4030" },
  // matches snow canvas: base #040c26, royal-blue glows
  { name: "winter",     bgId: "snow",         gold: "#5ab0f8", darkGold: "#1e5898", dark: "#040c26", from: "#5ab0f8", to: "#a0d4ff", style: "gradient" as const, lightAccent: "#1a5898", lightBg: "#deeaf8", lightText: "#0a2040" },
  // christmas uses snow bg with red/green accent
  { name: "christmas",  bgId: "snow",         gold: "#e03040", darkGold: "#2e8b40", dark: "#0a0414", from: "#e03040", to: "#30a050", style: "gradient" as const, lightAccent: "#9b1020", lightBg: "#faeae8", lightText: "#2d1414" },
  // matches halloween canvas: base #0a0210, orange+purple glows
  { name: "halloween",  bgId: "halloween",    gold: "#ff7a00", darkGold: "#7a20b0", dark: "#0a0210", from: "#ff7a00", to: "#b030d0", style: "gradient" as const, lightAccent: "#b84800", lightBg: "#f5ead8", lightText: "#2a1408" },
  { name: "autumn",     bgId: undefined,      gold: "#e07828", darkGold: "#a04020", dark: "#181008", from: "#e07828", to: "#c83020", style: "gradient" as const, lightAccent: "#8b3a10", lightBg: "#f5e4cc", lightText: "#3a1a08" },
  // matches hearts canvas: base #100008, deep pink glows
  { name: "valentines", bgId: "hearts",       gold: "#f03070", darkGold: "#a01050", dark: "#100008", from: "#f03070", to: "#f890b8", style: "gradient" as const, lightAccent: "#a0003a", lightBg: "#fde8f0", lightText: "#380a1a" },
  // matches stpatricks canvas: green glows
  { name: "spring",     bgId: "stpatricks",   gold: "#58c060", darkGold: "#4a9030", dark: "#010a02", from: "#58c060", to: "#d8e830", style: "gradient" as const, lightAccent: "#287030", lightBg: "#e4f5e4", lightText: "#142814" },
  { name: "beach",      bgId: undefined,      gold: "#18c8e0", darkGold: "#0098a8", dark: "#081618", from: "#18c8e0", to: "#ffc820", style: "gradient" as const, lightAccent: "#007888", lightBg: "#daf5f8", lightText: "#082830" },
];

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">{label}</label>
      <div className="flex gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-brand-dark-gold/20 bg-transparent" />
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-2 py-1 font-mono text-xs text-white focus:border-brand-gold focus:outline-none" />
      </div>
    </div>
  );
}

export default function AdminThemePage() {
  const [theme, setTheme] = useState<SiteTheme>(DEFAULT_THEME);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState<string | null>(null);
  const [logoError, setLogoError] = useState("");
  const [defaultBg, setDefaultBg] = useState<string | null>(null);
  const [bgSaving, setBgSaving] = useState(false);
  const [bgSaved, setBgSaved] = useState(false);
  const [mediaConfig, setMediaConfig] = useState<MediaConfig>(DEFAULT_MEDIA_CONFIG);
  const [mediaConfigSaving, setMediaConfigSaving] = useState(false);
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const mediaConfigRef = useRef<MediaConfig>(DEFAULT_MEDIA_CONFIG);

  useEffect(() => {
    fetch("/api/admin/theme")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.theme) setTheme({ ...DEFAULT_THEME, ...d.theme }); })
      .catch(() => {})
      .finally(() => setLoading(false));
    fetch("/api/admin/default-bg")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d !== null) setDefaultBg(d.bg ?? null); })
      .catch(() => {});
    fetch("/api/admin/media/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.config) {
          setMediaConfig(d.config);
          mediaConfigRef.current = d.config;
        }
      })
      .catch(() => {});
  }, []);

  const saveBg = async (id: string | null) => {
    setDefaultBg(id);
    setBgSaving(true);
    setBgSaved(false);
    // Use data-seasonal-bg so ProfileBackgroundApplier (which listens to
    // atheles-bg-change and clears data-bg) doesn't fight this live preview.
    // Also temporarily clear data-bg so a profile theme doesn't block the preview.
    document.body.removeAttribute("data-bg");
    document.body.setAttribute("data-seasonal-bg", id || "");
    window.dispatchEvent(new CustomEvent("atheles-seasonal-bg-change"));
    try {
      await fetch("/api/admin/default-bg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bg: id }),
      });
      setBgSaved(true);
      setTimeout(() => setBgSaved(false), 2000);
    } catch {}
    setBgSaving(false);
  };

  const saveMediaConfig = async (cfg: MediaConfig) => {
    mediaConfigRef.current = cfg;
    setMediaConfigSaving(true);
    try {
      await fetch("/api/admin/media/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: cfg }),
      });
      window.dispatchEvent(new CustomEvent("atheles-media-config-change", { detail: cfg }));
    } catch {}
    setMediaConfigSaving(false);
  };

  const applyMediaConfig = (cfg: MediaConfig) => {
    setMediaConfig(cfg);
    saveMediaConfig(cfg);
  };

  const addMediaUrl = () => {
    const url = mediaUrlInput.trim();
    if (!url) return;
    const filename = url.split("/").pop()?.split("?")[0] || "media";
    const item: MediaItem = { id: makeItemId(), url, filename };
    const cfg = { ...mediaConfigRef.current, items: [...mediaConfigRef.current.items, item] };
    setMediaConfig(cfg);
    saveMediaConfig(cfg);
    setMediaUrlInput("");
    // Media overrides seasonal bg — clear it so the selector reflects reality
    if (defaultBg !== null) saveBg(null);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const items = [...mediaConfigRef.current.items];
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    [items[idx], items[target]] = [items[target]!, items[idx]!];
    applyMediaConfig({ ...mediaConfigRef.current, items });
  };

  const removeItem = (idx: number) => {
    const items = mediaConfigRef.current.items.filter((_, i) => i !== idx);
    applyMediaConfig({ ...mediaConfigRef.current, items });
  };

  const resetMedia = () => applyMediaConfig(DEFAULT_MEDIA_CONFIG);

  const uploadMedia = async (file: File) => {
    if (file.size > 100 * 1024 * 1024) {
      setMediaError("file must be under 100mb.");
      setTimeout(() => setMediaError(""), 4000);
      return;
    }
    setUploadingMedia(true);
    setMediaError("");
    try {
      const ext = file.name.split(".").pop() || "mp4";
      const blob = await upload(`bg-media-${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/media/upload",
      });
      const item: MediaItem = { id: makeItemId(), url: blob.url, filename: file.name };
      const cfg = { ...mediaConfigRef.current, items: [...mediaConfigRef.current.items, item] };
      setMediaConfig(cfg);
      saveMediaConfig(cfg);
      // Media overrides seasonal bg — clear it so the selector reflects reality
      if (defaultBg !== null) saveBg(null);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : "upload failed.");
      setTimeout(() => setMediaError(""), 4000);
    }
    setUploadingMedia(false);
  };

  const saveLogoLayout = async (updated: SiteTheme) => {
    try {
      await fetch("/api/admin/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: updated }),
      });
    } catch {}
  };

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const res = await fetch("/api/admin/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme }),
      });
      const d = await res.json();
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
        try {
          localStorage.setItem("atheles-site-theme", JSON.stringify(theme));
          localStorage.setItem("atheles-site-theme-ts", String(Date.now()));
          window.dispatchEvent(new CustomEvent("atheles-theme-updated"));
        } catch {}
      } else {
        setSaveError(d.error || "save failed");
      }
    } catch {
      setSaveError("save failed");
    }
    setSaving(false);
  };

  const resetToDefault = async () => {
    setTheme(DEFAULT_THEME);
    setSaving(true);
    setSaveError("");
    try {
      await fetch("/api/admin/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: DEFAULT_THEME }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {}
    setSaving(false);
  };

  const compressImage = (file: File, maxMB = 2): Promise<File> => {
    if (file.type === "image/svg+xml" || file.type === "image/gif") return Promise.resolve(file);
    if (file.size <= maxMB * 1024 * 1024) return Promise.resolve(file);
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.naturalWidth, h = img.naturalHeight;
        const maxDim = 2048;
        if (w > maxDim || h > maxDim) {
          const s = maxDim / Math.max(w, h);
          w = Math.round(w * s); h = Math.round(h * s);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx2d = canvas.getContext("2d")!;
        ctx2d.drawImage(img, 0, 0, w, h);
        const outType = "image/webp";
        const tryQ = (q: number) => {
          canvas.toBlob((blob) => {
            if (!blob) { resolve(file); return; }
            if (blob.size > maxMB * 1024 * 1024 && q > 0.45) { tryQ(q - 0.15); return; }
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), { type: outType }));
          }, outType, q);
        };
        tryQ(0.88);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  };

  const uploadLogo = async (type: "default" | "hover" | "small" | "favicon", rawFile: File) => {
    if (rawFile.size > 20 * 1024 * 1024) {
      setLogoError("logo must be under 20mb.");
      setTimeout(() => setLogoError(""), 4000);
      return;
    }
    setUploadingLogo(type);
    setLogoError("");
    try {
      // Auto-compress anything over 1.5 MB (SVGs and GIFs skip)
      const file = await compressImage(rawFile, 1.5);
      const ext = file.name.split(".").pop() || "webp";
      const blob = await upload(`logo-${type}-${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/theme/upload",
      });
      const res = await fetch("/api/admin/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoUrl: blob.url, logoType: type }),
      });
      const d = await res.json();
      if (d.theme) {
        setTheme(d.theme);
        try {
          localStorage.setItem("atheles-site-theme", JSON.stringify(d.theme));
          localStorage.setItem("atheles-site-theme-ts", String(Date.now()));
          window.dispatchEvent(new CustomEvent("atheles-theme-updated"));
        } catch {}
      } else {
        setLogoError(d.error || "failed to save logo.");
      }
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : "upload failed.");
      setTimeout(() => setLogoError(""), 4000);
    }
    setUploadingLogo(null);
  };

  const removeLogo = async (type: "default" | "hover" | "small" | "favicon") => {
    const key = type === "default" ? "logoDefault" : type === "hover" ? "logoHover" : type === "small" ? "logoSmall" : "favicon";
    const updated = { ...theme, [key]: null };
    setTheme(updated);
    await fetch("/api/admin/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: updated }),
    }).catch(() => {});
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-8">
        <a href="/admin" className="text-xs text-brand-grey hover:text-brand-gold">← back to dashboard</a>
        <h1 className="mt-3 font-heading text-2xl text-brand-gold">website theme</h1>
        <p className="mt-1 text-sm text-brand-grey">customize colors, gradients, and logos. changes apply site-wide after save.</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((i) => <div key={i} className="h-40 animate-pulse rounded-lg bg-white/5" />)}
        </div>
      ) : (
        <>
          {/* Brand Colors */}
          <div className="mb-5 rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-5">
            <h2 className="mb-1 text-sm font-medium text-brand-pale-gold">brand colors</h2>
            <p className="mb-4 text-xs text-brand-grey">pick a seasonal preset or dial in custom colors.</p>

            {/* Seasonal presets */}
            <div className="mb-5 flex flex-wrap gap-2">
              {SEASONAL_PRESETS.map((p) => {
                const active = theme.brandGold === p.gold && theme.brandDark === p.dark;
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setTheme((prev) => ({
                        ...prev,
                        brandGold: p.gold,
                        brandDarkGold: p.darkGold,
                        brandDark: p.dark,
                        headingStyle: p.style,
                        headingColor: p.gold,
                        headingGradientFrom: p.from,
                        headingGradientTo: p.to,
                        lightAccent: p.lightAccent,
                        lightBackground: p.lightBg,
                        lightText: p.lightText,
                      }));
                      if (p.bgId !== undefined) saveBg(p.bgId);
                    }}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${active ? "bg-white/10 text-white" : "border border-brand-dark-gold/20 text-brand-grey hover:text-white"}`}
                  >
                    <span className="inline-block h-2.5 w-5 rounded-full" style={{ background: `linear-gradient(90deg, ${p.from} 0%, ${p.from} 50%, ${p.to} 50%, ${p.to} 100%)` }} />
                    {p.name}
                  </button>
                );
              })}
            </div>

            {/* Solid / Gradient toggle */}
            <div className="mb-4 flex gap-2">
              {(["solid", "gradient"] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setTheme((prev) => ({ ...prev, headingStyle: style }))}
                  className={`rounded-lg px-4 py-2 text-xs transition-colors ${theme.headingStyle === style ? "bg-brand-gold/10 text-brand-gold" : "border border-brand-dark-gold/20 text-brand-grey hover:text-white"}`}
                >
                  {style} headings
                </button>
              ))}
            </div>

            {/* Gradient pickers */}
            {theme.headingStyle === "gradient" && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <ColorField label="gradient from" value={theme.headingGradientFrom} onChange={(v) => setTheme((p) => ({ ...p, headingGradientFrom: v }))} />
                <ColorField label="gradient to" value={theme.headingGradientTo} onChange={(v) => setTheme((p) => ({ ...p, headingGradientTo: v }))} />
              </div>
            )}

            {/* Core color pickers */}
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <ColorField label="primary accent" value={theme.brandGold} onChange={(v) => setTheme((p) => ({ ...p, brandGold: v }))} />
              <ColorField label="secondary accent" value={theme.brandDarkGold} onChange={(v) => setTheme((p) => ({ ...p, brandDarkGold: v }))} />
              <ColorField label="background" value={theme.brandDark} onChange={(v) => setTheme((p) => ({ ...p, brandDark: v }))} />
            </div>

            {/* Previews: dark + light side by side */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg p-4" style={{ background: theme.brandDark }}>
                <p className="mb-0.5 text-[10px] uppercase tracking-wider" style={{ color: theme.brandDarkGold }}>dark mode</p>
                {theme.headingStyle === "gradient" ? (
                  <>
                    <p className="w-fit bg-clip-text text-xs text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${theme.headingGradientFrom}cc, ${theme.headingGradientTo}cc)` }}>preview text</p>
                    <p className="w-fit bg-clip-text font-heading text-lg font-bold text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${theme.headingGradientFrom}, ${theme.headingGradientTo})` }}>atheles</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs" style={{ color: theme.brandDarkGold }}>preview text</p>
                    <p className="font-heading text-lg" style={{ color: theme.brandGold }}>atheles</p>
                  </>
                )}
                <div className="mt-1 h-px w-16" style={{ background: `linear-gradient(90deg, ${theme.headingGradientFrom || theme.brandGold}, ${theme.headingGradientTo || theme.brandDarkGold})` }} />
              </div>
              <div className="rounded-lg p-4" style={{ background: theme.lightBackground }}>
                <p className="mb-0.5 text-[10px] uppercase tracking-wider" style={{ color: theme.lightText + "99" }}>light mode</p>
                <p className="text-xs" style={{ color: theme.lightText }}>preview text</p>
                <p className="font-heading text-lg font-bold" style={{ color: theme.lightAccent }}>atheles</p>
                <div className="mt-1 h-px w-16" style={{ background: theme.lightAccent }} />
              </div>
            </div>

            {/* Light mode color pickers */}
            <div className="mt-4 border-t border-brand-dark-gold/10 pt-4">
              <p className="mb-3 text-xs text-brand-grey">light mode colors <span className="opacity-50">(mobile only)</span></p>
              <div className="grid gap-3 sm:grid-cols-3">
                <ColorField label="accent color" value={theme.lightAccent} onChange={(v) => setTheme((p) => ({ ...p, lightAccent: v }))} />
                <ColorField label="background" value={theme.lightBackground} onChange={(v) => setTheme((p) => ({ ...p, lightBackground: v }))} />
                <ColorField label="text color" value={theme.lightText} onChange={(v) => setTheme((p) => ({ ...p, lightText: v }))} />
              </div>
            </div>
          </div>

          {/* Logos */}
          <div className="mb-5 rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-5">
            <h2 className="mb-1 text-sm font-medium text-brand-pale-gold">logo images</h2>
            <p className="mb-4 text-xs text-brand-grey">upload custom logos for seasonal campaigns. leave empty to use the default atheles wordmark.</p>

            {logoError && (
              <div className="mb-3 rounded-lg border border-red-400/20 bg-red-400/5 px-3 py-2">
                <p className="text-xs text-red-400">{logoError}</p>
              </div>
            )}

            <div className="space-y-4">
              {([
                { type: "default" as const, label: "main logo", desc: "shown in the navbar by default", accept: "image/png,image/jpeg,image/webp,image/svg+xml" },
                { type: "hover" as const, label: "hover logo", desc: "shown when hovering over the logo", accept: "image/png,image/jpeg,image/webp,image/svg+xml" },
                { type: "small" as const, label: "small logo", desc: "used in the footer — size + position below", accept: "image/png,image/jpeg,image/webp,image/svg+xml" },
                { type: "favicon" as const, label: "tab icon (favicon)", desc: "small icon shown in browser tabs — square image works best", accept: "image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon" },
              ]).map((logo) => {
                const key = logo.type === "default" ? "logoDefault" : logo.type === "hover" ? "logoHover" : logo.type === "small" ? "logoSmall" : "favicon";
                const current = theme[key] as string | null;
                const isUploading = uploadingLogo === logo.type;
                return (
                  <div key={logo.type} className="flex items-center gap-4">
                    <div className="relative h-10 w-20 flex-none overflow-hidden rounded bg-white/5">
                      {current
                        /* eslint-disable-next-line @next/next/no-img-element */
                        ? <img src={current} alt="" className="h-full w-full object-contain" />
                        : <div className="flex h-full w-full items-center justify-center text-[8px] text-brand-grey">default</div>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white">{logo.label}</p>
                      <p className="text-[10px] text-brand-grey">{logo.desc}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <label className={`cursor-pointer text-xs text-brand-gold hover:text-brand-pale-gold ${isUploading ? "opacity-50 pointer-events-none" : ""}`}>
                        {isUploading ? "uploading..." : "upload"}
                        <input type="file" accept={logo.accept} disabled={isUploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(logo.type, f); e.target.value = ""; }} className="hidden" />
                      </label>
                      {current && <button type="button" onClick={() => removeLogo(logo.type)} className="text-xs text-brand-grey hover:text-red-400">remove</button>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Small logo settings */}
            <div className="mt-5 border-t border-brand-dark-gold/10 pt-4 space-y-4">
              <p className="text-[10px] uppercase tracking-wider text-brand-grey">small logo settings</p>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[10px] uppercase tracking-wider text-brand-grey">size</label>
                  <span className="text-[10px] text-brand-grey">{theme.logoSmallWidth}px</span>
                </div>
                <input
                  type="range" min={20} max={400} step={2}
                  value={theme.logoSmallWidth}
                  onChange={(e) => {
                    const updated = { ...theme, logoSmallWidth: Number(e.target.value) };
                    setTheme(updated);
                    try {
                      localStorage.setItem("atheles-site-theme", JSON.stringify(updated));
                      localStorage.setItem("atheles-site-theme-ts", String(Date.now()));
                      window.dispatchEvent(new CustomEvent("atheles-theme-updated"));
                    } catch {}
                  }}
                  onMouseUp={(e) => {
                    const updated = { ...theme, logoSmallWidth: Number((e.target as HTMLInputElement).value) };
                    saveLogoLayout(updated);
                  }}
                  className="w-full accent-brand-gold"
                />
              </div>
              <div>
                <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">position in footer</label>
                <div className="flex gap-2">
                  {(["extra-left", "left", "center", "right", "extra-right"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => {
                        const updated = { ...theme, logoSmallAlign: a };
                        setTheme(updated);
                        try {
                          localStorage.setItem("atheles-site-theme", JSON.stringify(updated));
                          localStorage.setItem("atheles-site-theme-ts", String(Date.now()));
                          window.dispatchEvent(new CustomEvent("atheles-theme-updated"));
                        } catch {}
                        saveLogoLayout(updated);
                      }}
                      className={`flex-1 rounded border py-1.5 text-xs transition-colors ${theme.logoSmallAlign === a ? "border-brand-gold bg-brand-gold/10 text-brand-gold" : "border-brand-dark-gold/20 text-brand-grey hover:border-brand-gold/40"}`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Site title & description */}
          <div className="mb-5 rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-5">
            <h2 className="mb-1 text-sm font-medium text-brand-pale-gold">site title &amp; description</h2>
            <p className="mb-4 text-xs text-brand-grey">shown in browser tabs and search results.</p>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">tab title</label>
                <input
                  type="text"
                  value={theme.siteTitle}
                  onChange={(e) => setTheme((prev) => ({ ...prev, siteTitle: e.target.value }))}
                  placeholder="atheles: official store 🔱 to ascend."
                  className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">meta description</label>
                <textarea
                  value={theme.siteDescription}
                  onChange={(e) => setTheme((prev) => ({ ...prev, siteDescription: e.target.value }))}
                  placeholder="the new era of gymwear and streetwear..."
                  rows={2}
                  className="w-full resize-none rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/30 focus:border-brand-gold focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Seasonal background */}
          <div className="mb-5 rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-sm font-medium text-brand-pale-gold">seasonal background</h2>
              {bgSaving && <span className="text-[10px] text-brand-grey">saving...</span>}
              {bgSaved && <span className="text-[10px] text-green-400">saved!</span>}
            </div>
            <p className="mb-4 text-xs text-brand-grey">animated background shown site-wide for everyone.</p>
            <div className="flex flex-wrap gap-2">
              {BG_OPTIONS.map((opt) => {
                const active = mediaConfig.items.length === 0 && defaultBg === opt.id;
                return (
                  <button
                    key={String(opt.id)}
                    type="button"
                    onClick={() => {
                      // If media is active, clear it so the seasonal bg can show
                      if (mediaConfig.items.length > 0) {
                        applyMediaConfig({ ...mediaConfigRef.current, items: [] });
                      }
                      saveBg(opt.id);
                    }}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${active ? "bg-white/10 text-white" : "border border-brand-dark-gold/20 text-brand-grey hover:text-white"}`}
                  >
                    {opt.swatch
                      ? <span className="inline-block h-2.5 w-5 rounded-full" style={{ background: opt.swatch }} />
                      : <span className="inline-block h-2.5 w-5 rounded-full bg-white/10" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>

          </div>

          {/* Media slideshow manager */}
          <div className="mb-5 rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-sm font-medium text-brand-pale-gold">
                photos &amp; videos{mediaConfig.items.length > 0 ? ` (${mediaConfig.items.length})` : ""}
              </h2>
              {mediaConfigSaving && <span className="text-[10px] text-brand-grey">saving...</span>}
            </div>
            <p className="mb-4 text-xs text-brand-grey">set a looping background slideshow — overrides the animated canvas theme for all visitors.</p>

            {/* Item list */}
            {mediaConfig.items.length > 0 && (
              <div className="mb-3 space-y-2">
                {mediaConfig.items.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-2 rounded-lg border border-brand-dark-gold/15 bg-white/[0.025] p-2">
                    <div className="h-11 w-16 flex-shrink-0 overflow-hidden rounded-md bg-white/5">
                      {isVideoUrl(item.url)
                        ? <div className="flex h-full w-full items-center justify-center text-[9px] uppercase tracking-wider text-brand-grey/40">video</div>
                        : <img src={item.url} alt={item.filename} className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-white/80">{item.filename}</p>
                      <p className="text-[10px] text-brand-grey/50">item {idx + 1}</p>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-0.5">
                      <button type="button" onClick={() => moveItem(idx, -1)} disabled={idx === 0} className="flex h-6 w-6 items-center justify-center rounded text-brand-grey/50 transition-colors hover:text-white disabled:opacity-20" title="move up">↑</button>
                      <button type="button" onClick={() => moveItem(idx, 1)} disabled={idx === mediaConfig.items.length - 1} className="flex h-6 w-6 items-center justify-center rounded text-brand-grey/50 transition-colors hover:text-white disabled:opacity-20" title="move down">↓</button>
                      <button type="button" onClick={() => removeItem(idx)} className="flex h-6 w-6 items-center justify-center rounded text-brand-grey/40 transition-colors hover:text-red-400" title="remove">×</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add controls */}
            <label className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] py-2.5 text-xs transition-colors ${uploadingMedia ? "cursor-not-allowed text-brand-grey/40 opacity-60" : "text-brand-grey hover:border-brand-dark-gold/40 hover:text-white"}`}>
              {uploadingMedia ? "uploading..." : "+ add photo or video"}
              <input type="file" accept="image/*,video/*" disabled={uploadingMedia} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadMedia(f); e.target.value = ""; }} className="hidden" />
            </label>

            <div className="mt-3">
              <p className="mb-1 text-[10px] text-brand-grey/50">or paste a url</p>
              <input
                type="url"
                value={mediaUrlInput}
                onChange={(e) => setMediaUrlInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") addMediaUrl(); }}
                placeholder="image or youtube url..."
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-3 py-2 text-xs text-white placeholder:text-white/25 focus:border-brand-gold/40 focus:outline-none transition-colors"
              />
            </div>

            {mediaError && <p className="mt-2 text-xs text-red-400">{mediaError}</p>}

            {/* Settings — only when items exist */}
            {mediaConfig.items.length > 0 && (
              <div className="mt-4 space-y-3 border-t border-brand-dark-gold/10 pt-4">
                {/* BW */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-brand-grey">black &amp; white</span>
                  <button
                    type="button"
                    onClick={() => applyMediaConfig({ ...mediaConfig, bw: !mediaConfig.bw })}
                    className={`relative h-5 w-9 rounded-full transition-colors ${mediaConfig.bw ? "bg-brand-gold" : "bg-white/15"}`}
                  >
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${mediaConfig.bw ? "translate-x-4" : "translate-x-0.5"}`} />
                  </button>
                </div>

                {/* Opacity */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs text-brand-grey">opacity</span>
                    <span className="text-xs text-brand-grey">{mediaConfig.opacity}%</span>
                  </div>
                  <input
                    type="range" min={10} max={100} step={5}
                    value={mediaConfig.opacity}
                    onChange={(e) => setMediaConfig(c => ({ ...c, opacity: Number(e.target.value) }))}
                    onMouseUp={(e) => applyMediaConfig({ ...mediaConfig, opacity: Number((e.target as HTMLInputElement).value) })}
                    onTouchEnd={(e) => applyMediaConfig({ ...mediaConfig, opacity: Number((e.target as HTMLInputElement).value) })}
                    className="w-full accent-brand-gold"
                  />
                </div>

                {/* Transition */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-brand-grey">transition</span>
                  <select
                    value={mediaConfig.transition}
                    onChange={(e) => applyMediaConfig({ ...mediaConfig, transition: e.target.value as "crossfade" | "none" })}
                    className="rounded-md border border-brand-dark-gold/20 bg-brand-dark px-2 py-1 text-xs text-white"
                  >
                    <option value="crossfade">crossfade</option>
                    <option value="none">none</option>
                  </select>
                </div>

                {/* Interval */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-brand-grey">interval</span>
                  <select
                    value={mediaConfig.interval}
                    onChange={(e) => applyMediaConfig({ ...mediaConfig, interval: Number(e.target.value) })}
                    className="rounded-md border border-brand-dark-gold/20 bg-brand-dark px-2 py-1 text-xs text-white"
                  >
                    {[3, 5, 8, 10, 15, 30].map(s => <option key={s} value={s}>{s}s</option>)}
                  </select>
                </div>

                {/* Reset */}
                <button
                  type="button"
                  onClick={resetMedia}
                  className="mt-1 w-full rounded-lg border border-red-400/25 py-2 text-xs text-red-400/60 transition-colors hover:border-red-400/50 hover:text-red-400"
                >
                  reset to default image
                </button>
              </div>
            )}
          </div>

          {/* Save / Reset */}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={save} disabled={saving} className="rounded-full bg-brand-gold px-6 py-2.5 text-sm uppercase tracking-wider text-brand-dark transition-opacity hover:opacity-90 disabled:opacity-50">
              {saving ? "saving..." : "save changes"}
            </button>
            <button type="button" onClick={resetToDefault} disabled={saving} className="rounded-full border border-brand-dark-gold/30 px-4 py-2.5 text-xs uppercase tracking-wider text-brand-grey transition-colors hover:text-red-400 disabled:opacity-50">
              reset to default
            </button>
            {saved && <span className="text-xs text-green-400">saved! refresh the site to see changes.</span>}
            {saveError && <span className="text-xs text-red-400">{saveError}</span>}
          </div>

          <div className="mt-5 rounded-lg border border-brand-dark-gold/20 bg-brand-dark-gold/5 p-4">
            <p className="text-xs text-brand-grey">
              <strong className="text-brand-pale-gold">note:</strong> color and gradient changes apply globally via CSS custom properties. logo changes affect the navbar, mobile menu, and footer. everything persists across deploys via shopify metafields.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useState } from "react";
import { UserCircleIcon, PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";

type Social = { platform: string; url: string };
type KitItem = { handle: string; label: string };
type TrainingSplitItem = { day: string; focus: string };

const SOCIAL_PLATFORMS = [
  "tiktok", "instagram", "youtube", "linkedin",
  "snapchat", "email", "twitter", "facebook", "website",
];

type Athlete = {
  name: string;
  age: number;
  role: string;
  description: string;
  image: string | null;
  banner: string | null;
  images: string[];
  socials: Social[];
  hobbies: string[];
  slug?: string;
  linkedEmail?: string;
  sport: string;
  hometown: string;
  yearsTraining: number;
  kit: KitItem[];
  trainingSplit: TrainingSplitItem[];
  showPromoCode: boolean;
};

function getYouTubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]+)/);
  return m?.[1] ?? null;
}

function isVideo(url: string) {
  return url.includes("youtube.com") || url.includes("youtu.be") ||
    url.includes("tiktok.com") || url.includes("instagram.com") ||
    url.endsWith(".mp4") || url.endsWith(".webm");
}

function MediaThumb({ src }: { src: string }) {
  const ytId = getYouTubeId(src);
  if (ytId) return (
    <div className="relative h-full w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-0 flex items-center justify-center bg-black/30"><span className="text-sm text-white">▶</span></div>
    </div>
  );
  if (isVideo(src)) return (
    <div className="flex h-full w-full items-center justify-center bg-white/5 text-lg text-brand-grey">▶</div>
  );
  {/* eslint-disable-next-line @next/next/no-img-element */}
  return <img src={src} alt="" className="h-full w-full object-cover" />;
}

type CustomerSearchResult = { email: string; firstName: string; lastName: string; dob: string | null; age: number | null };

export default function AdminAthletesPage() {
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [emailSearch, setEmailSearch] = useState<Record<number, string>>({});
  const [emailResults, setEmailResults] = useState<Record<number, CustomerSearchResult[]>>({});
  const [emailSearching, setEmailSearching] = useState<Record<number, boolean>>({});

  useEffect(() => {
    fetch("/api/admin/athletes")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.athletes) {
          setAthletes(d.athletes.map((a: Record<string, unknown>) => ({
            name: a.name || "",
            age: a.age || 18,
            role: a.role || "",
            description: a.description || "",
            image: a.image || null,
            banner: a.banner || null,
            images: Array.isArray(a.images) ? a.images : [],
            socials: Array.isArray(a.socials)
              ? a.socials
              : Object.entries((a.socials as Record<string, string>) || {})
                  .filter(([, v]) => v)
                  .map(([k, v]) => ({ platform: k, url: v })),
            hobbies: Array.isArray(a.hobbies) ? a.hobbies : [],
            slug: a.slug as string | undefined,
            linkedEmail: a.linkedEmail as string | undefined,
            sport: a.sport || "",
            hometown: a.hometown || "",
            yearsTraining: a.yearsTraining || 0,
            kit: Array.isArray(a.kit) ? a.kit : [],
            trainingSplit: Array.isArray(a.trainingSplit) ? a.trainingSplit : [],
            showPromoCode: a.showPromoCode === true,
          })));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const res = await fetch("/api/admin/athletes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ athletes }),
      });
      const d = await res.json();
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        setSaveError(d.error || "save failed");
      }
    } catch {
      setSaveError("save failed");
    }
    setSaving(false);
  };

  const update = (index: number, field: string, value: unknown) =>
    setAthletes((prev) => prev.map((a, i) => (i === index ? { ...a, [field]: value } : a)));

  const searchCustomer = async (athleteIdx: number, query: string) => {
    if (!query.trim()) { setEmailResults((r) => ({ ...r, [athleteIdx]: [] })); return; }
    setEmailSearching((s) => ({ ...s, [athleteIdx]: true }));
    try {
      const res = await fetch(`/api/admin/athletes?email=${encodeURIComponent(query)}`);
      const d = await res.json();
      setEmailResults((r) => ({ ...r, [athleteIdx]: d.customers || [] }));
    } catch { /* ignore */ }
    setEmailSearching((s) => ({ ...s, [athleteIdx]: false }));
  };

  const linkCustomer = (athleteIdx: number, customer: CustomerSearchResult) => {
    setAthletes((prev) => prev.map((a, i) =>
      i === athleteIdx ? { ...a, linkedEmail: customer.email, age: customer.age ?? a.age } : a,
    ));
    setEmailResults((r) => ({ ...r, [athleteIdx]: [] }));
    setEmailSearch((s) => ({ ...s, [athleteIdx]: "" }));
  };

  const uploadPhoto = async (athleteIdx: number, file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("image must be under 10mb.");
      setTimeout(() => setUploadError(""), 4000);
      return;
    }
    setUploading(`photo-${athleteIdx}`);
    setUploadError("");
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const blob = await upload(`athlete-${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/athletes/upload",
      });
      update(athleteIdx, "image", blob.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "upload failed.");
      setTimeout(() => setUploadError(""), 4000);
    }
    setUploading(null);
  };

  const uploadBanner = async (athleteIdx: number, file: File) => {
    if (file.size > 20 * 1024 * 1024) {
      setUploadError("banner must be under 20mb.");
      setTimeout(() => setUploadError(""), 4000);
      return;
    }
    setUploading(`banner-${athleteIdx}`);
    setUploadError("");
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const blob = await upload(`athlete-banner-${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/athletes/upload",
      });
      update(athleteIdx, "banner", blob.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "upload failed.");
      setTimeout(() => setUploadError(""), 4000);
    }
    setUploading(null);
  };

  const uploadGalleryFile = async (athleteIdx: number, file: File) => {
    const vid = file.type.startsWith("video/");
    const maxSize = vid ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError(`file too large (max ${vid ? "50" : "10"}mb).`);
      setTimeout(() => setUploadError(""), 4000);
      return;
    }
    setUploading(`gallery-${athleteIdx}`);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const blob = await upload(`athlete-gallery-${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/athletes/upload",
      });
      setAthletes((prev) => prev.map((a, i) =>
        i === athleteIdx ? { ...a, images: [...(a.images || []), blob.url] } : a,
      ));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "upload failed.");
      setTimeout(() => setUploadError(""), 4000);
    }
    setUploading(null);
  };

  const addGalleryUrl = (athleteIdx: number, url: string) => {
    if (!url) return;
    setAthletes((prev) => prev.map((a, i) =>
      i === athleteIdx ? { ...a, images: [...(a.images || []), url] } : a,
    ));
  };

  const removeGallery = (athleteIdx: number, imgIdx: number) =>
    setAthletes((prev) => prev.map((a, i) =>
      i === athleteIdx ? { ...a, images: (a.images || []).filter((_, j) => j !== imgIdx) } : a,
    ));

  const addSocial = (i: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, socials: [...a.socials, { platform: "", url: "" }] } : a,
    ));

  const updateSocial = (i: number, j: number, field: "platform" | "url", value: string) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, socials: a.socials.map((s, k) => k === j ? { ...s, [field]: value } : s) } : a,
    ));

  const removeSocial = (i: number, j: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, socials: a.socials.filter((_, k) => k !== j) } : a,
    ));

  const addHobby = (i: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, hobbies: [...a.hobbies, ""] } : a,
    ));

  const updateHobby = (i: number, j: number, value: string) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, hobbies: a.hobbies.map((h, k) => k === j ? value : h) } : a,
    ));

  const removeHobby = (i: number, j: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, hobbies: a.hobbies.filter((_, k) => k !== j) } : a,
    ));

  const addKitItem = (i: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, kit: [...(a.kit || []), { handle: "", label: "" }] } : a,
    ));

  const updateKitItem = (i: number, j: number, field: "handle" | "label", value: string) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, kit: (a.kit || []).map((k, l) => l === j ? { ...k, [field]: value } : k) } : a,
    ));

  const removeKitItem = (i: number, j: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, kit: (a.kit || []).filter((_, l) => l !== j) } : a,
    ));

  const addSplitItem = (i: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, trainingSplit: [...(a.trainingSplit || []), { day: "", focus: "" }] } : a,
    ));

  const updateSplitItem = (i: number, j: number, field: "day" | "focus", value: string) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, trainingSplit: (a.trainingSplit || []).map((s, k) => k === j ? { ...s, [field]: value } : s) } : a,
    ));

  const removeSplitItem = (i: number, j: number) =>
    setAthletes((prev) => prev.map((a, idx) =>
      idx === i ? { ...a, trainingSplit: (a.trainingSplit || []).filter((_, k) => k !== j) } : a,
    ));

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-8">
        <a href="/admin" className="text-xs text-brand-grey hover:text-brand-gold">← back to dashboard</a>
        <h1 className="mt-3 font-heading text-2xl text-brand-gold">athlete profiles</h1>
        <p className="mt-1 text-sm text-brand-grey">edit the athletes shown on the /athletes page.</p>
      </div>

      {uploadError && (
        <div className="mb-4 rounded-lg border border-red-400/20 bg-red-400/5 px-4 py-2.5">
          <p className="text-xs text-red-400">{uploadError}</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {athletes.map((a, i) => (
              <div key={i} className="rounded-lg border border-brand-dark-gold/20 bg-brand-dark p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-brand-gold">athlete {i + 1}{a.name ? ` — ${a.name.toLowerCase()}` : ""}</span>
                  <button type="button" onClick={() => setAthletes((prev) => prev.filter((_, idx) => idx !== i))} className="text-xs text-brand-grey hover:text-red-400">remove</button>
                </div>

                {/* Profile photo */}
                <div className="mb-4 flex items-center gap-4">
                  <div className="relative h-16 w-16 flex-none overflow-hidden rounded-lg bg-white/5">
                    {a.image
                      ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.image} alt="" className="h-full w-full object-cover" />
                      : <div className="flex h-full w-full items-center justify-center"><UserCircleIcon className="h-8 w-8 text-brand-grey/30" /></div>
                    }
                  </div>
                  <div className="space-y-1">
                    <label className={`cursor-pointer text-xs text-brand-gold hover:text-brand-pale-gold ${uploading === `photo-${i}` ? "opacity-50" : ""}`}>
                      {uploading === `photo-${i}` ? "uploading..." : a.image ? "change photo" : "upload photo"}
                      <input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPhoto(i, f); e.target.value = ""; }} className="hidden" />
                    </label>
                    {a.image && <button type="button" onClick={() => update(i, "image", null)} className="block text-xs text-brand-grey hover:text-red-400">remove photo</button>}
                  </div>
                </div>

                {/* Banner image */}
                <div className="mb-4">
                  <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">banner image</label>
                  {a.banner ? (
                    <div className="relative overflow-hidden rounded-lg" style={{ aspectRatio: "16/5" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.banner} alt="" className="h-full w-full object-cover" />
                      <div className="absolute inset-0 flex items-end gap-2 bg-gradient-to-t from-black/50 to-transparent p-3">
                        <label className={`cursor-pointer rounded-full bg-black/60 px-3 py-1 text-[10px] text-white backdrop-blur-sm hover:bg-black/80 ${uploading === `banner-${i}` ? "opacity-50" : ""}`}>
                          {uploading === `banner-${i}` ? "uploading..." : "change"}
                          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadBanner(i, f); e.target.value = ""; }} className="hidden" />
                        </label>
                        <button type="button" onClick={() => update(i, "banner", null)} className="rounded-full bg-black/60 px-3 py-1 text-[10px] text-white backdrop-blur-sm hover:bg-red-900/60">remove</button>
                      </div>
                    </div>
                  ) : (
                    <label className={`flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-brand-dark-gold/30 py-6 text-xs text-brand-gold hover:border-brand-gold/60 ${uploading === `banner-${i}` ? "opacity-50" : ""}`}>
                      {uploading === `banner-${i}` ? "uploading..." : "+ upload banner (cinematic header)"}
                      <input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadBanner(i, f); e.target.value = ""; }} className="hidden" />
                    </label>
                  )}
                  <p className="mt-1 text-[10px] text-brand-grey/50">recommended: 1600×600px or wider. max 20mb.</p>
                </div>

                {/* Name, Role, Age */}
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { label: "name", field: "name", type: "text", value: a.name },
                    { label: "role", field: "role", type: "text", value: a.role },
                    { label: "age", field: "age", type: "number", value: String(a.age) },
                  ].map(({ label, field, type, value }) => (
                    <div key={field}>
                      <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">{label}</label>
                      <input
                        type={type}
                        value={value}
                        onChange={(e) => update(i, field, type === "number" ? (parseInt(e.target.value) || 0) : e.target.value)}
                        className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white focus:border-brand-gold focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                {/* Sport, Hometown, Years Training */}
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">sport</label>
                    <input type="text" value={a.sport} onChange={(e) => update(i, "sport", e.target.value)} placeholder="e.g. hockey" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">hometown</label>
                    <input type="text" value={a.hometown} onChange={(e) => update(i, "hometown", e.target.value)} placeholder="e.g. toronto" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">years training</label>
                    <input type="number" value={a.yearsTraining || ""} onChange={(e) => update(i, "yearsTraining", parseInt(e.target.value) || 0)} placeholder="0" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                  </div>
                </div>

                {/* Description */}
                <div className="mt-3">
                  <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">bio / quote</label>
                  <textarea value={a.description} onChange={(e) => update(i, "description", e.target.value)} placeholder="short quote or bio..." rows={3} className="w-full resize-none rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                </div>

                {/* Link account */}
                <div className="mt-3">
                  <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">linked account</label>
                  {a.linkedEmail ? (
                    <div className="flex items-center gap-2 rounded border border-brand-dark-gold/20 bg-white/[0.02] px-3 py-2">
                      <span className="flex-1 text-xs text-white">{a.linkedEmail}</span>
                      {a.age ? <span className="text-[10px] text-brand-grey">age {a.age}</span> : null}
                      <button type="button" onClick={() => update(i, "linkedEmail", undefined)} className="text-[10px] text-brand-grey hover:text-red-400">unlink</button>
                    </div>
                  ) : (
                    <div className="relative">
                      <input
                        type="text"
                        value={emailSearch[i] || ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          setEmailSearch((s) => ({ ...s, [i]: v }));
                          const t = setTimeout(() => searchCustomer(i, v), 400);
                          return () => clearTimeout(t);
                        }}
                        placeholder="search by customer email..."
                        className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none"
                      />
                      {emailSearching[i] && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-brand-grey">searching...</span>}
                      {(emailResults[i] || []).length > 0 && (
                        <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded border border-brand-dark-gold/20 bg-brand-dark shadow-lg">
                          {(emailResults[i] || []).map((c) => (
                            <button
                              key={c.email}
                              type="button"
                              onClick={() => linkCustomer(i, c)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-white/5"
                            >
                              <span className="flex-1 text-white">{c.firstName} {c.lastName} — {c.email}</span>
                              {c.age !== null && <span className="text-brand-grey">age {c.age}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-[10px] text-brand-grey/50">when linked, age auto-updates from their birthday.</p>
                </div>

                {/* Their kit */}
                <div className="mt-3">
                  <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">their kit</label>
                  <div className="space-y-2">
                    {(a.kit || []).map((item, j) => (
                      <div key={j} className="flex gap-2">
                        <input type="text" value={item.handle} onChange={(e) => updateKitItem(i, j, "handle", e.target.value)} placeholder="product handle (e.g. compression-shorts)" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                        <input type="text" value={item.label} onChange={(e) => updateKitItem(i, j, "label", e.target.value)} placeholder="display label (e.g. Performance Shorts)" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                        <button type="button" onClick={() => removeKitItem(i, j)} className="flex-none p-1 text-brand-grey/40 transition-colors hover:text-red-400"><XMarkIcon className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => addKitItem(i)} className="mt-2 flex items-center gap-1.5 text-xs text-brand-gold hover:text-brand-pale-gold"><PlusIcon className="h-3.5 w-3.5" />add kit item</button>
                </div>

                {/* Training split */}
                <div className="mt-3">
                  <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">training split</label>
                  <div className="space-y-2">
                    {(a.trainingSplit || []).map((item, j) => (
                      <div key={j} className="flex gap-2">
                        <input type="text" value={item.day} onChange={(e) => updateSplitItem(i, j, "day", e.target.value)} placeholder="day (e.g. monday)" className="w-28 flex-none rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                        <input type="text" value={item.focus} onChange={(e) => updateSplitItem(i, j, "focus", e.target.value)} placeholder="focus (e.g. upper body push)" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                        <button type="button" onClick={() => removeSplitItem(i, j)} className="flex-none p-1 text-brand-grey/40 transition-colors hover:text-red-400"><XMarkIcon className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => addSplitItem(i)} className="mt-2 flex items-center gap-1.5 text-xs text-brand-gold hover:text-brand-pale-gold"><PlusIcon className="h-3.5 w-3.5" />add day</button>
                </div>

                {/* Interests */}
                <div className="mt-3">
                  <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">interests</label>
                  <div className="space-y-2">
                    {a.hobbies.map((h, j) => (
                      <div key={j} className="flex gap-2">
                        <input type="text" value={h} onChange={(e) => updateHobby(i, j, e.target.value)} placeholder="e.g. working out" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                        <button type="button" onClick={() => removeHobby(i, j)} className="flex-none p-1 text-brand-grey/40 transition-colors hover:text-red-400"><XMarkIcon className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => addHobby(i)} className="mt-2 flex items-center gap-1.5 text-xs text-brand-gold hover:text-brand-pale-gold"><PlusIcon className="h-3.5 w-3.5" />add interest</button>
                </div>

                {/* Gallery */}
                <div className="mt-3">
                  <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">gallery</label>
                  <div className="flex flex-wrap gap-2">
                    {(a.images || []).map((src, j) => (
                      <div key={j} className="group relative h-16 w-16 overflow-hidden rounded-lg border border-white/10">
                        <MediaThumb src={src} />
                        <button type="button" onClick={() => removeGallery(i, j)} className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100"><XMarkIcon className="h-4 w-4" /></button>
                      </div>
                    ))}
                    <label className={`flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-brand-dark-gold/30 text-brand-gold transition-colors hover:border-brand-gold/60 ${uploading === `gallery-${i}` ? "opacity-50" : ""}`}>
                      {uploading === `gallery-${i}` ? <span className="text-[10px]">...</span> : <span className="text-lg leading-none">+</span>}
                      <input type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" disabled={!!uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadGalleryFile(i, f); e.target.value = ""; }} className="hidden" />
                    </label>
                  </div>
                  <input
                    type="text"
                    placeholder="paste video/image url and press enter..."
                    className="mt-2 w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-1.5 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val) { addGalleryUrl(i, val); (e.target as HTMLInputElement).value = ""; }
                      }
                    }}
                  />
                </div>

                {/* Socials */}
                <div className="mt-3">
                  <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">socials</label>
                  <div className="space-y-2">
                    {a.socials.map((s, j) => (
                      <div key={j} className="flex gap-2">
                        <select value={s.platform} onChange={(e) => updateSocial(i, j, "platform", e.target.value)} className="w-1/3 rounded border border-brand-dark-gold/20 bg-brand-dark px-2 py-2 text-xs text-white focus:border-brand-gold focus:outline-none">
                          <option value="">select</option>
                          {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                        <input type="text" value={s.url} onChange={(e) => updateSocial(i, j, "url", e.target.value)} placeholder="url or username" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                        <button type="button" onClick={() => removeSocial(i, j)} className="flex-none p-1 text-brand-grey/40 transition-colors hover:text-red-400"><XMarkIcon className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => addSocial(i)} className="mt-2 flex items-center gap-1.5 text-xs text-brand-gold hover:text-brand-pale-gold"><PlusIcon className="h-3.5 w-3.5" />add social</button>
                </div>

                {/* Show promo code toggle */}
                <div className="mt-4 flex items-center justify-between rounded-lg border border-brand-dark-gold/10 bg-white/[0.02] px-4 py-3">
                  <div>
                    <p className="text-xs text-white">show discount code on profile page</p>
                    <p className="text-[10px] text-brand-grey">athlete&apos;s linked code will appear as a tap-to-reveal on their public page</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update(i, "showPromoCode", !a.showPromoCode)}
                    className={`relative h-5 w-9 rounded-full transition-colors ${a.showPromoCode ? "bg-brand-gold" : "bg-brand-dark-gold/20"}`}
                  >
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${a.showPromoCode ? "translate-x-4" : "translate-x-0.5"}`} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAthletes((prev) => [...prev, { name: "", age: 18, role: "athlete", description: "", image: null, banner: null, images: [], socials: [], hobbies: [], linkedEmail: undefined, sport: "", hometown: "", yearsTraining: 0, kit: [], trainingSplit: [], showPromoCode: false }])}
            className="mt-4 flex items-center gap-1.5 text-xs text-brand-gold hover:text-brand-pale-gold"
          >
            <PlusIcon className="h-3.5 w-3.5" />add athlete
          </button>

          <div className="mt-6 flex items-center gap-3">
            <button type="button" onClick={save} disabled={saving} className="rounded-full bg-brand-gold px-6 py-2.5 text-sm uppercase tracking-wider text-brand-dark transition-opacity hover:opacity-90 disabled:opacity-50">
              {saving ? "saving..." : "save changes"}
            </button>
            {saved && <span className="text-xs text-green-400">saved!</span>}
            {saveError && <span className="text-xs text-red-400">{saveError}</span>}
          </div>

          <div className="mt-4">
            <a href="/athletes" className="text-xs text-brand-grey hover:text-brand-gold">view athletes page →</a>
          </div>
        </>
      )}
    </div>
  );
}

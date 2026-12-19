"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ImageCropModal from "components/image-crop-modal";
import { useCurrency } from "components/currency-context";
import { invalidateSessionCache } from "lib/session-cache";
import { PROFILE_BACKGROUNDS } from "lib/profile-backgrounds";
import { compressImage, COMPRESS_PROFILE_PHOTO, COMPRESS_BANNER, COMPRESS_GALLERY } from "lib/compress-image";
import { ProfileAddressBook } from "components/profile-address-book";

type User = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  name: string;
  phone: string | null;
  acceptsMarketing: boolean;
  createdAt: string;
  numberOfOrders: string;
  totalSpent: string;
  points?: number;
  bonusPoints?: number;
  dob: string | null;
  theme: string | null;
  globalTheme: boolean;
  isAthlete: boolean;
  isAdmin: boolean;
  tierOverride: string | null;
  discordLinked: boolean;
  discordUsername: string | null;
  discountCode: string | null;
};

const TIERS = [
  {
    name: "BRONZE",
    min: 0,
    max: 5000,
    barGradient: "from-amber-900 via-amber-700 to-amber-500",
    titleGradient: "from-amber-500 via-amber-400 to-yellow-300",
    perks: [] as string[],
    discountCode: null as string | null,
    discountPercent: null as number | null,
  },
  {
    name: "SILVER",
    min: 5000,
    max: 15000,
    barGradient: "from-gray-500 via-gray-400 to-gray-300",
    titleGradient: "from-gray-300 via-gray-200 to-white",
    perks: ["10% loyalty discount"],
    discountCode: null as string | null,
    discountPercent: 10,
  },
  {
    name: "GOLD",
    min: 15000,
    max: 30000,
    barGradient: "from-yellow-700 via-yellow-500 to-amber-300",
    titleGradient: "from-yellow-400 via-yellow-300 to-amber-200",
    perks: ["early access", "12% loyalty discount"],
    discountCode: null as string | null,
    discountPercent: 12,
  },
  {
    name: "PLATINUM",
    min: 30000,
    max: 50000,
    barGradient: "from-slate-500 via-indigo-300 to-slate-200",
    titleGradient: "from-slate-300 via-indigo-200 to-white",
    perks: [
      "early access",
      "15% loyalty discount",
      "birthday rewards",
    ],
    discountCode: null as string | null,
    discountPercent: 15,
  },
  {
    name: "CHAMPION",
    min: 50000,
    max: Infinity,
    barGradient: "from-fuchsia-700 via-purple-500 to-amber-400",
    titleGradient: "from-fuchsia-300 via-purple-300 to-amber-200",
    perks: [
      "exclusive access",
      "18% loyalty discount",
      "free shipping",
      "birthday rewards",
    ],
    discountCode: null as string | null,
    discountPercent: 18,
  },
];

const ADMIN_TIER = {
  name: "ADMIN",
  min: 0,
  max: Infinity,
  barGradient: "from-red-500 via-orange-400 to-amber-300",
  titleGradient: "from-red-400 via-orange-300 to-amber-200",
  perks: [] as string[],
  discountCode: null as string | null,
  discountPercent: null as number | null,
};

const ATHLETE_TIER = {
  name: "ATHLETE",
  min: 0,
  max: Infinity,
  barGradient: "from-sky-400 via-teal-300 to-amber-300",
  titleGradient: "from-sky-300 via-teal-200 to-amber-200",
  perks: [
    "exclusive access",
    "20% athlete discount",
    "free shipping",
    "birthday rewards",
    "event invitations",
    "personal discount code for your followers",
  ],
  discountCode: null as string | null,
  discountPercent: 20,
};

function getTier(points: number, isAthlete?: boolean, isAdmin?: boolean, tierOverride?: string | null) {
  if (isAdmin) return ADMIN_TIER;
  if (isAthlete) return ATHLETE_TIER;
  if (tierOverride) {
    const o = tierOverride.toUpperCase();
    if (o === "ADMIN") return ADMIN_TIER;
    if (o === "ATHLETE") return ATHLETE_TIER;
    const found = TIERS.find((t) => t.name === o);
    if (found) return found;
  }
  return TIERS.find((t) => points >= t.min && points < t.max) || TIERS[0]!;
}

function getNextTier(points: number, isAthlete?: boolean, isAdmin?: boolean, tierOverride?: string | null) {
  if (isAthlete || isAdmin) return null;
  if (tierOverride) {
    const o = tierOverride.toUpperCase();
    if (o === "ADMIN" || o === "ATHLETE") return null;
    const idx = TIERS.findIndex((t) => t.name === o);
    return idx >= 0 && idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
  }
  const idx = TIERS.findIndex((t) => points >= t.min && points < t.max);
  return idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
}

// Format phone for display based on country code
function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";

  // US/Canada: +1 (XXX) XXX-XXXX
  if (digits.startsWith("1") && digits.length <= 11) {
    const d = digits.slice(1);
    if (d.length === 0) return "+1";
    if (d.length <= 3) return `+1 (${d})`;
    if (d.length <= 6) return `+1 (${d.slice(0, 3)}) ${d.slice(3)}`;
    return `+1 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)}`;
  }

  // UK: +44 XXXX XXXXXX
  if (digits.startsWith("44") && digits.length <= 12) {
    const d = digits.slice(2);
    if (d.length <= 4) return `+44 ${d}`;
    return `+44 ${d.slice(0, 4)} ${d.slice(4)}`;
  }

  // AU: +61 XXX XXX XXX
  if (digits.startsWith("61") && digits.length <= 11) {
    const d = digits.slice(2);
    if (d.length <= 3) return `+61 ${d}`;
    if (d.length <= 6) return `+61 ${d.slice(0, 3)} ${d.slice(3)}`;
    return `+61 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  }

  // Default: +CC XXX XXX XXXX (country code 2 digits, rest grouped)
  if (digits.length <= 2) return `+${digits}`;
  const cc = digits.slice(0, 2);
  const d = digits.slice(2);
  if (d.length <= 3) return `+${cc} ${d}`;
  if (d.length <= 6) return `+${cc} ${d.slice(0, 3)} ${d.slice(3)}`;
  return `+${cc} ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

// Convert display phone to E.164 for Shopify: just digits with +
function phoneToE164(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 0) return "";
  return `+${digits}`;
}

type KitItem = { handle: string; label: string };
type SearchProduct = { handle: string; title: string; featuredImage: { url: string } | null };

function KitPicker({ kit, setKit }: { kit: KitItem[]; setKit: React.Dispatch<React.SetStateAction<KitItem[]>> }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) { setResults([]); setOpen(false); return; }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        const d = await r.json();
        const filtered = (d.products ?? []).filter((p: SearchProduct) => !kit.some((k) => k.handle === p.handle));
        setResults(filtered);
        setOpen(filtered.length > 0);
      } catch { /* ignore */ }
      setLoading(false);
    }, 300);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const select = (p: SearchProduct) => {
    setKit((prev) => [...prev, { handle: p.handle, label: p.title }]);
    setQuery("");
    setResults([]);
    setOpen(false);
  };

  return (
    <div>
      <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">your kit</label>

      {/* Selected items */}
      {kit.length > 0 && (
        <div className="mb-2 space-y-1.5">
          {kit.map((item, j) => (
            <div key={j} className="flex items-center gap-2 rounded border border-brand-dark-gold/20 bg-white/[0.02] px-3 py-2">
              <span className="flex-1 truncate text-xs text-white">{item.label || item.handle}</span>
              <a href={`/product/${item.handle}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-brand-grey/50 hover:text-brand-gold transition-colors">view</a>
              <button type="button" onClick={() => setKit((prev) => prev.filter((_, i) => i !== j))} className="p-0.5 text-brand-grey/40 hover:text-red-400">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search input */}
      <div ref={wrapperRef} className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="search to add a product..."
          className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none"
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="h-3 w-3 animate-spin rounded-full border border-white/20 border-t-brand-gold" />
          </div>
        )}
        {open && results.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded border border-brand-dark-gold/30 bg-brand-dark shadow-lg">
            {results.map((p) => (
              <button
                key={p.handle}
                type="button"
                onClick={() => select(p)}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-brand-dark-gold/10"
              >
                {p.featuredImage?.url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={p.featuredImage.url} alt="" className="h-8 w-8 flex-none rounded object-cover" />
                ) : (
                  <div className="h-8 w-8 flex-none rounded bg-white/5" />
                )}
                <span className="truncate text-xs text-white">{p.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AthleteProfileSection() {
  type AthleteSelf = {
    name: string;
    age: number;
    role: string;
    description?: string;
    image: string | null;
    banner?: string | null;
    images?: string[];
    socials: { platform: string; url: string }[];
    hobbies: string[];
    slug?: string;
    sport?: string;
    hometown?: string;
    yearsTraining?: number;
    kit?: { handle: string; label: string }[];
    trainingSplit?: { day: string; focus: string }[];
    showPromoCode?: boolean;
  };

  const [athlete, setAthlete] = useState<AthleteSelf | null>(null);
  const [canCreate, setCanCreate] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerCropSrc, setBannerCropSrc] = useState<string | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [description, setDescription] = useState("");
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [socials, setSocials] = useState<{ platform: string; url: string }[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [sport, setSport] = useState("");
  const [hometown, setHometown] = useState("");
  const [yearsTraining, setYearsTraining] = useState<number>(0);
  const [kit, setKit] = useState<{ handle: string; label: string }[]>([]);
  const [trainingSplit, setTrainingSplit] = useState<{ day: string; focus: string }[]>([]);

  const SOCIAL_PLATFORMS = ["tiktok","instagram","youtube","linkedin","snapchat","email","twitter","facebook","website"];

  useEffect(() => {
    fetch("/api/athlete-profile")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d?.athlete) {
          const a: AthleteSelf = d.athlete;
          setAthlete(a);
          setDescription(a.description || "");
          setHobbies(a.hobbies || []);
          setSocials(Array.isArray(a.socials) ? a.socials : []);
          setImage(a.image);
          setBanner(a.banner || null);
          setImages(a.images || []);
          setSport(a.sport || "");
          setHometown(a.hometown || "");
          setYearsTraining(a.yearsTraining || 0);
          setKit(Array.isArray(a.kit) ? a.kit : []);
          setTrainingSplit(Array.isArray(a.trainingSplit) ? a.trainingSplit : []);
        }
        if (d?.canCreate) {
          setCanCreate(true);
          setEditing(true);
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch("/api/athlete-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, hobbies, socials, image, banner, images, sport, hometown, yearsTraining, kit, trainingSplit }),
      });
      const d = await res.json();
      if (d.success) {
        setAthlete((a) => a ? { ...a, description, hobbies, socials, image, images } : a);
        setSaveMsg("saved!");
        setEditing(false);
        setTimeout(() => setSaveMsg(""), 3000);
      } else {
        setSaveMsg(d.error || "save failed.");
      }
    } catch {
      setSaveMsg("save failed.");
    }
    setSaving(false);
  };

  const uploadProfilePhoto = async (file: File) => {
    const { upload } = await import("@vercel/blob/client");
    setUploadingPhoto(true);
    try {
      const compressed = await compressImage(file, { ...COMPRESS_PROFILE_PHOTO, fileName: `athlete-${Date.now()}.jpg` });
      const blob = await upload(compressed.name, compressed, {
        access: "public",
        handleUploadUrl: "/api/athlete-profile/upload",
      });
      setImage(blob.url);
    } catch { /* ignore */ }
    setUploadingPhoto(false);
  };

  const handleBannerFileSelect = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setBannerCropSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleBannerCropSave = async (croppedDataUrl: string) => {
    setBannerCropSrc(null);
    setUploadingBanner(true);
    try {
      const { upload } = await import("@vercel/blob/client");
      const res = await fetch(croppedDataUrl);
      const rawBlob = await res.blob();
      const compressed = await compressImage(rawBlob, { ...COMPRESS_BANNER, fileName: `athlete-banner-${Date.now()}.jpg` });
      const result = await upload(compressed.name, compressed, {
        access: "public",
        handleUploadUrl: "/api/athlete-profile/upload",
      });
      setBanner(result.url);
    } catch { /* ignore */ }
    setUploadingBanner(false);
  };

  const uploadGalleryFile = async (file: File) => {
    const { upload } = await import("@vercel/blob/client");
    setUploadingGallery(true);
    try {
      const compressed = await compressImage(file, { ...COMPRESS_GALLERY, fileName: `athlete-gallery-${Date.now()}.jpg` });
      const blob = await upload(compressed.name, compressed, {
        access: "public",
        handleUploadUrl: "/api/athlete-profile/upload",
      });
      setImages((prev) => [...prev, blob.url]);
    } catch { /* ignore */ }
    setUploadingGallery(false);
  };

  if (!loaded) return null;
  if (!athlete && !canCreate) return null;

  const slug = athlete ? (athlete.slug || athlete.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")) : null;

  return (
    <>
    {bannerCropSrc && typeof document !== "undefined" && createPortal(
      <ImageCropModal
        imageSrc={bannerCropSrc}
        aspect="16:5"
        onSave={handleBannerCropSave}
        onCancel={() => setBannerCropSrc(null)}
      />,
      document.body,
    )}
    <div className="mb-8 rounded-2xl bg-gradient-to-tr from-brand-dark-gold/5 to-brand-dark p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-heading text-xl text-brand-pale-gold sm:text-lg">athlete profile</h2>
        {slug && (
          <a href={`/athletes/${slug}`} className="text-xs text-brand-gold hover:text-brand-light-gold transition-colors">
            view page →
          </a>
        )}
      </div>

      {!editing ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {image
              ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={image} alt="" className="h-12 w-12 rounded-full object-cover" />
              : <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-dark-gold/10 text-brand-gold text-lg">🔱</div>
            }
            <div>
              <p className="text-sm text-white">{athlete?.name}</p>
              <p className="text-xs text-brand-dark-gold">{athlete?.role}</p>
            </div>
          </div>
          {athlete?.description && <p className="text-xs leading-relaxed text-brand-grey">{athlete.description}</p>}
          {saveMsg && <p className="text-xs text-green-400">{saveMsg}</p>}
          <button type="button" onClick={() => setEditing(true)} className="text-xs text-brand-gold hover:text-brand-light-gold transition-colors">
            edit profile
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Profile photo */}
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">profile photo</label>
            <div className="flex items-center gap-3">
              {image
                ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={image} alt="" className="h-12 w-12 rounded-full object-cover" />
                : <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-dark-gold/10 text-brand-gold">🔱</div>
              }
              <label className={`cursor-pointer text-xs text-brand-gold hover:text-brand-pale-gold ${uploadingPhoto ? "opacity-50" : ""}`}>
                {uploadingPhoto ? "uploading..." : image ? "change photo" : "upload photo"}
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploadingPhoto} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadProfilePhoto(f); e.target.value = ""; }} className="hidden" />
              </label>
              {image && <button type="button" onClick={() => setImage(null)} className="text-xs text-brand-grey hover:text-red-400">remove</button>}
            </div>
          </div>

          {/* Banner image */}
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">banner image</label>
            {banner ? (
              <div className="relative overflow-hidden rounded-lg" style={{ aspectRatio: "16/5" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={banner} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 flex items-end gap-2 bg-gradient-to-t from-black/50 to-transparent p-3">
                  <label className={`cursor-pointer rounded-full bg-black/60 px-3 py-1 text-[10px] text-white backdrop-blur-sm hover:bg-black/80 ${uploadingBanner ? "opacity-50" : ""}`}>
                    {uploadingBanner ? "uploading..." : "change"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploadingBanner} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleBannerFileSelect(f); e.target.value = ""; }} className="hidden" />
                  </label>
                  <button type="button" onClick={() => setBanner(null)} className="rounded-full bg-black/60 px-3 py-1 text-[10px] text-white backdrop-blur-sm hover:bg-red-900/60">remove</button>
                </div>
              </div>
            ) : (
              <label className={`flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-brand-dark-gold/30 py-5 text-xs text-brand-gold hover:border-brand-gold/60 ${uploadingBanner ? "opacity-50" : ""}`}>
                {uploadingBanner ? "uploading..." : "+ upload banner"}
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploadingBanner} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleBannerFileSelect(f); e.target.value = ""; }} className="hidden" />
              </label>
            )}
            <p className="mt-1 text-[10px] text-brand-grey/50">cinematic header shown at the top of your profile. recommended 1600×600px.</p>
          </div>

          {/* Bio */}
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">bio</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="tell people about yourself..." rows={3} className="w-full resize-none rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
          </div>

          {/* Sport / Hometown / Years competing */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">sport</label>
              <input type="text" value={sport} onChange={(e) => setSport(e.target.value)} placeholder="e.g. hockey" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">hometown</label>
              <input type="text" value={hometown} onChange={(e) => setHometown(e.target.value)} placeholder="e.g. toronto" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-brand-grey">years active</label>
              <input type="number" min="0" value={yearsTraining || ""} onChange={(e) => setYearsTraining(parseInt(e.target.value) || 0)} placeholder="0" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
            </div>
          </div>

          {/* Kit — product search */}
          <KitPicker kit={kit} setKit={setKit} />

          {/* Training split */}
          <div>
            <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">training split</label>
            <div className="space-y-2">
              {trainingSplit.map((item, j) => (
                <div key={j} className="flex items-start gap-2">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <input type="text" value={item.day} onChange={(e) => setTrainingSplit((prev) => prev.map((s, i) => i === j ? { ...s, day: e.target.value } : s))} placeholder="day (e.g. monday)" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                    <input type="text" value={item.focus} onChange={(e) => setTrainingSplit((prev) => prev.map((s, i) => i === j ? { ...s, focus: e.target.value } : s))} placeholder="focus (e.g. upper body / on ice)" className="w-full rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                  </div>
                  <button type="button" onClick={() => setTrainingSplit((prev) => prev.filter((_, i) => i !== j))} className="mt-2 p-1 text-brand-grey/40 hover:text-red-400">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setTrainingSplit((prev) => [...prev, { day: "", focus: "" }])} className="mt-2 text-xs text-brand-gold hover:text-brand-pale-gold">+ add day</button>
          </div>

          {/* Interests */}
          <div>
            <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">interests</label>
            <div className="space-y-2">
              {hobbies.map((h, j) => (
                <div key={j} className="flex gap-2">
                  <input type="text" value={h} onChange={(e) => setHobbies((prev) => prev.map((x, k) => k === j ? e.target.value : x))} placeholder="e.g. working out" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                  <button type="button" onClick={() => setHobbies((prev) => prev.filter((_, k) => k !== j))} className="p-1 text-brand-grey/40 hover:text-red-400">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setHobbies((prev) => [...prev, ""])} className="mt-2 text-xs text-brand-gold hover:text-brand-pale-gold">+ add interest</button>
          </div>

          {/* Gallery */}
          <div>
            <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">gallery</label>
            <div className="flex flex-wrap gap-2">
              {images.map((src, j) => (
                <div key={j} className="group relative h-16 w-16 overflow-hidden rounded-lg border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setImages((prev) => prev.filter((_, k) => k !== j))} className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
              ))}
              <label className={`flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-brand-dark-gold/30 text-brand-gold hover:border-brand-gold/60 ${uploadingGallery ? "opacity-50" : ""}`}>
                {uploadingGallery ? <span className="text-[10px]">...</span> : <span className="text-lg leading-none">+</span>}
                <input type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" disabled={uploadingGallery} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadGalleryFile(f); e.target.value = ""; }} className="hidden" />
              </label>
            </div>
            <div className="mt-2 flex gap-2">
              <input type="text" value={galleryUrlInput} onChange={(e) => setGalleryUrlInput(e.target.value)} placeholder="paste video/image url..." className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-1.5 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" onKeyDown={(e) => { if (e.key === "Enter" && galleryUrlInput.trim()) { setImages((p) => [...p, galleryUrlInput.trim()]); setGalleryUrlInput(""); } }} />
              <button type="button" onClick={() => { if (galleryUrlInput.trim()) { setImages((p) => [...p, galleryUrlInput.trim()]); setGalleryUrlInput(""); } }} className="rounded border border-brand-dark-gold/20 px-3 py-1.5 text-xs text-brand-gold hover:border-brand-gold/60">add</button>
            </div>
          </div>

          {/* Socials */}
          <div>
            <label className="mb-2 block text-[10px] uppercase tracking-wider text-brand-grey">socials</label>
            <div className="space-y-2">
              {socials.map((s, j) => (
                <div key={j} className="flex gap-2">
                  <select value={s.platform} onChange={(e) => setSocials((prev) => prev.map((x, k) => k === j ? { ...x, platform: e.target.value } : x))} className="w-1/3 rounded border border-brand-dark-gold/20 bg-brand-dark px-2 py-2 text-xs text-white focus:border-brand-gold focus:outline-none">
                    <option value="">select</option>
                    {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input type="text" value={s.url} onChange={(e) => setSocials((prev) => prev.map((x, k) => k === j ? { ...x, url: e.target.value } : x))} placeholder="url or username" className="flex-1 rounded border border-brand-dark-gold/20 bg-transparent px-3 py-2 text-xs text-white placeholder:text-brand-grey/40 focus:border-brand-gold focus:outline-none" />
                  <button type="button" onClick={() => setSocials((prev) => prev.filter((_, k) => k !== j))} className="p-1 text-brand-grey/40 hover:text-red-400">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setSocials((prev) => [...prev, { platform: "", url: "" }])} className="mt-2 text-xs text-brand-gold hover:text-brand-pale-gold">+ add social</button>
          </div>

          {saveMsg && <p className="text-xs text-red-400">{saveMsg}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={handleSave} disabled={saving} className="rounded-full bg-brand-gold px-5 py-2 text-xs uppercase tracking-wider text-brand-dark transition-opacity hover:opacity-90 disabled:opacity-50">
              {saving ? "saving..." : "save"}
            </button>
            <button type="button" onClick={() => { setEditing(false); setSaveMsg(""); }} className="text-xs text-brand-grey hover:text-white transition-colors">cancel</button>
          </div>
        </div>
      )}
    </div>
    </>
  );
}

export default function ProfileContent() {
  const { currency, convert } = useCurrency();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState("");
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [newsletter, setNewsletter] = useState(false);
  const [dobDay, setDobDay] = useState("");
  const [dobMonth, setDobMonth] = useState("");
  const [dobYear, setDobYear] = useState("");
  const [showChangeEmail, setShowChangeEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [modalMounted, setModalMounted] = useState(false);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [showAvatarSheet, setShowAvatarSheet] = useState(false);
  const [discountRevealed, setDiscountRevealed] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);
  const [themeGlobal, setThemeGlobal] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);
  const [colorMode, setColorMode] = useState<"dark" | "light" | "system">("dark");
  const [discordSuccess, setDiscordSuccess] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [addAddressTick, setAddAddressTick] = useState(0);
  const [activeTab, setActiveTab] = useState<"overview" | "account" | "appearance" | "athlete">("overview");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => { setModalMounted(true); }, []);

  useEffect(() => {
    const locked = showAvatarPreview || showDeleteModal || showAvatarSheet;
    if (!locked) return;
    document.documentElement.style.overflow = "hidden";
    const prevent = (e: TouchEvent) => { if (e.touches.length < 2) e.preventDefault(); };
    document.addEventListener("touchmove", prevent, { passive: false });
    return () => {
      document.documentElement.style.overflow = "";
      document.removeEventListener("touchmove", prevent);
    };
  }, [showAvatarPreview, showDeleteModal, showAvatarSheet]);

  // Read cache synchronously before first paint — no skeleton flash on navigation
  useLayoutEffect(() => {
    try {
      const cached = localStorage.getItem("atheles-session");
      if (!cached) return;
      const u = JSON.parse(cached) as User;
      setUser(u);
      setFirstName(u.firstName || "");
      setLastName(u.lastName || "");
      setPhone(u.phone ? formatPhoneDisplay(u.phone) : "");
      setNewsletter(u.acceptsMarketing || false);
      if (u.dob) {
        const [y, m, d] = u.dob.split("-");
        setDobYear(y || "");
        setDobMonth(m ? String(parseInt(m)) : "");
        setDobDay(d ? String(parseInt(d)) : "");
      }
      // Prefer atheles-bg-theme for UI state — it's only written by the user's
      // explicit swatch clicks and never overwritten by a stale session fetch.
      try {
        const bgRaw = localStorage.getItem("atheles-bg-theme");
        const bgKeyMissing = bgRaw === null;
        if (!bgKeyMissing) {
          const { theme: t, globalTheme: g } = JSON.parse(bgRaw!) as { theme?: string; globalTheme?: boolean };
          const bgTheme = t && t !== "none" ? t : null;
          if (bgTheme) {
            setSelectedTheme(bgTheme);
            setThemeGlobal(g || false);
            document.body.setAttribute("data-bg", bgTheme);
          } else if (bgKeyMissing && u.theme && u.theme !== "none") {
            // Only recover from session on a fresh device where the key is absent —
            // never overwrite an explicit "none" the user set.
            setSelectedTheme(u.theme);
            setThemeGlobal(u.globalTheme || false);
            document.body.setAttribute("data-bg", u.theme);
            try {
              localStorage.setItem("atheles-bg-theme", JSON.stringify({ theme: u.theme, globalTheme: u.globalTheme || false }));
            } catch {}
          } else {
            setSelectedTheme(null);
            setThemeGlobal(g || false);
          }
        } else if (u.theme && u.theme !== "none") {
          // Key absent: fresh device — recover from session
          setSelectedTheme(u.theme);
          setThemeGlobal(u.globalTheme || false);
          document.body.setAttribute("data-bg", u.theme);
          try {
            localStorage.setItem("atheles-bg-theme", JSON.stringify({ theme: u.theme, globalTheme: u.globalTheme || false }));
          } catch {}
        } else {
          setSelectedTheme(null);
          setThemeGlobal(u.globalTheme || false);
        }
      } catch {
        setSelectedTheme(u.theme && u.theme !== "none" ? u.theme : null);
        setThemeGlobal(u.globalTheme || false);
      }
      try {
        const cm = localStorage.getItem("atheles-color-mode");
        setColorMode(cm === "light" ? "light" : cm === "system" ? "system" : "dark");
      } catch {}
      setLoading(false);
    } catch {}
  }, []);

  useEffect(() => {
    if (window.location.search.includes("discord=linked")) {
      setDiscordSuccess(true);
      window.history.replaceState({}, "", "/profile");
    }
  }, []);

  useEffect(() => {
    const prefsLoaded = { current: false };

    const applyUser = (u: User) => {
      setUser(u);
      setFirstName(u.firstName || "");
      setLastName(u.lastName || "");
      setPhone(u.phone ? formatPhoneDisplay(u.phone) : "");
      setNewsletter(u.acceptsMarketing || false);
      if (u.dob) {
        const [y, m, d] = u.dob.split("-");
        setDobYear(y || "");
        setDobMonth(m ? String(parseInt(m)) : "");
        setDobDay(d ? String(parseInt(d)) : "");
      }

      // Only load preferences (avatar, theme) once
      if (prefsLoaded.current) return;
      prefsLoaded.current = true;

      // Restore background theme state — prefer local storage over stale session
      try {
        const bgRaw = localStorage.getItem("atheles-bg-theme");
        const bgKeyMissing = bgRaw === null;
        if (!bgKeyMissing) {
          const { theme: t, globalTheme: g } = JSON.parse(bgRaw!) as { theme?: string; globalTheme?: boolean };
          const bgTheme = t && t !== "none" ? t : null;
          if (bgTheme) {
            setSelectedTheme(bgTheme);
            setThemeGlobal(g || false);
          } else {
            // Key present but explicitly "none" — respect user's choice, don't recover from session
            setSelectedTheme(null);
            setThemeGlobal(g || false);
          }
        } else if (u.theme && u.theme !== "none") {
          // Key absent: fresh device — recover from session
          setSelectedTheme(u.theme);
          setThemeGlobal(u.globalTheme || false);
          try {
            localStorage.setItem("atheles-bg-theme", JSON.stringify({ theme: u.theme, globalTheme: u.globalTheme || false }));
          } catch {}
          if (u.globalTheme || window.location.pathname.startsWith("/profile")) {
            document.body.setAttribute("data-bg", u.theme);
            window.dispatchEvent(new Event("atheles-bg-change"));
          }
        } else {
          setSelectedTheme(null);
          setThemeGlobal(u.globalTheme || false);
        }
      } catch {
        setSelectedTheme(u.theme && u.theme !== "none" ? u.theme : null);
        setThemeGlobal(u.globalTheme || false);
      }

      // Avatar: use per-user cache key so account switch shows correct data
      const cacheKey = `atheles-avatar-${u.email}`;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) setAvatar(cached);
      } catch {}
      fetch("/api/auth/avatar")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.avatar) {
            setAvatar(d.avatar);
            try { localStorage.setItem(cacheKey, d.avatar); } catch {}
          } else {
            setAvatar(null);
            try { localStorage.removeItem(cacheKey); } catch {}
          }
        })
        .catch(() => {});

    };

    // Show cached session instantly while fetching fresh data
    try {
      const cached = localStorage.getItem("atheles-session");
      if (cached) {
        const u = JSON.parse(cached) as User;
        applyUser(u);
        setLoading(false);
      }
    } catch { /* ignore */ }

    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          applyUser(data.user);
          localStorage.setItem("atheles-session", JSON.stringify(data.user));
          setLoading(false);
        } else {
          // Session returned null — use cache if available
          try {
            const fallback = localStorage.getItem("atheles-session");
            if (fallback) { applyUser(JSON.parse(fallback)); setLoading(false); return; }
          } catch {}
          document.cookie = "atheles-logged-in=; max-age=0; path=/";
          setUser(null);
          setLoading(false);
          setRedirecting(true);
          setTimeout(() => { window.location.replace("/login"); }, 100);
        }
      })
      .catch(() => {
        // Network error — use cache if available, only redirect if there's nothing to show
        try {
          const fallback = localStorage.getItem("atheles-session");
          if (fallback) {
            applyUser(JSON.parse(fallback));
            setLoading(false);
            return;
          }
        } catch {}
        setLoading(false);
        setRedirecting(true);
        setTimeout(() => {
          window.location.replace("/login");
        }, 100);
      });
  }, [router]);

  const handleSignOut = async () => {
    // Clear ALL atheles keys from sessionStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith("atheles-")) keysToRemove.push(key);
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
    // Clear persisted theme, session and avatar so another user on this device starts fresh
    try { localStorage.removeItem("atheles-bg-theme"); } catch {}
    try {
      const s = localStorage.getItem("atheles-session");
      if (s) {
        const u = JSON.parse(s);
        if (u.email) {
          localStorage.removeItem(`atheles-avatar-${u.email}`);
          localStorage.removeItem(`atheles-delivery-${u.email}`);
        }
      }
    } catch {}
    try { localStorage.removeItem("atheles-session"); } catch {}
    try { localStorage.removeItem("atheles-delivery-address"); } catch {}
    try { localStorage.removeItem("atheles-favorites"); } catch {}
    document.body.removeAttribute("data-bg");
    document.cookie = "atheles-logged-in=; max-age=0; path=/";
    invalidateSessionCache();
    // Notify all components to clear cached user data
    window.dispatchEvent(new Event("user-logout"));
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  const handleChangeEmail = async () => {
    setEmailError("");
    if (!newEmail.trim() || !newEmail.includes("@")) {
      setEmailError("enter a valid email.");
      return;
    }
    setEmailSaving(true);
    try {
      const res = await fetch("/api/auth/change-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newEmail: newEmail.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        setEmailError(data.error || "failed to update email.");
      } else {
        localStorage.removeItem("atheles-session");
        window.location.href = "/login?message=email-updated";
      }
    } catch {
      setEmailError("something went wrong.");
    }
    setEmailSaving(false);
  };

  const handleDeleteAccount = async () => {
    setDeleteError("");
    setDeleting(true);
    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmEmail: deleteEmail }),
      });
      const data = await res.json();
      if (!data.success) {
        setDeleteError(data.error || "failed to delete account.");
        setDeleting(false);
        return;
      }
      localStorage.removeItem("atheles-session");
      window.location.href = "/?account=deleted";
    } catch {
      setDeleteError("something went wrong.");
      setDeleting(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("image must be under 5mb.");
      setTimeout(() => setAvatarError(""), 4000);
      return;
    }
    setAvatarError("");
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(reader.result as string);
    };
    reader.readAsDataURL(file);
    // Reset input so the same file can be re-selected
    e.target.value = "";
  };

  const handleCropSave = async (croppedDataUrl: string) => {
    if (!user) return;
    setAvatar(croppedDataUrl);
    setCropSrc(null);
    try {
      const res = await fetch("/api/auth/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: croppedDataUrl }),
      });
      const d = await res.json();
      if (d.success && d.url) {
        setAvatar(d.url);
      } else if (d.error) {
        setAvatarError(d.error);
        setTimeout(() => setAvatarError(""), 4000);
      }
    } catch {
      setAvatarError("failed to upload photo.");
      setTimeout(() => setAvatarError(""), 4000);
    }
    window.dispatchEvent(new Event("avatar-changed"));
  };

  const handleCropCancel = () => {
    setCropSrc(null);
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setAvatar(null);
    window.dispatchEvent(new Event("avatar-changed"));
    await fetch("/api/auth/avatar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatar: null }),
    }).catch(() => {});
  };

  const handleSave = async () => {
    if (!firstName.trim()) {
      setSaveMessage("first name is required.");
      return;
    }
    setSaving(true);
    setSaveMessage("");
    try {
      const res = await fetch("/api/auth/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim() || "",
          phone: phone ? phoneToE164(phone) : "",
          acceptsMarketing: newsletter,
          dob:
            dobDay && dobMonth && dobYear
              ? `${dobYear}-${dobMonth.padStart(2, "0")}-${dobDay.padStart(2, "0")}`
              : undefined,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        setFirstName(data.user.firstName || "");
        setLastName(data.user.lastName || "");
        setPhone(data.user.phone ? formatPhoneDisplay(data.user.phone) : "");
        if (data.user.dob) {
          const [y, m, d] = data.user.dob.split("-");
          setDobYear(y || "");
          setDobMonth(m ? String(parseInt(m)) : "");
          setDobDay(d ? String(parseInt(d)) : "");
        }
        localStorage.setItem("atheles-session", JSON.stringify(data.user));
        setEditing(false);
        setShowChangeEmail(false);
        setSaveMessage("profile updated.");
        setTimeout(() => setSaveMessage(""), 3000);
      } else {
        setSaveMessage(data.error || "failed to save.");
      }
    } catch {
      setSaveMessage("something went wrong.");
    }
    setSaving(false);
  };

  const handleCancel = () => {
    if (!user) return;
    setFirstName(user.firstName || "");
    setLastName(user.lastName || "");
    setPhone(user.phone ? formatPhoneDisplay(user.phone) : "");
    setNewsletter(user.acceptsMarketing);
    if (user.dob) {
      const [y, m, d] = user.dob.split("-");
      setDobYear(y || "");
      setDobMonth(m ? String(parseInt(m)) : "");
      setDobDay(d ? String(parseInt(d)) : "");
    } else {
      setDobDay("");
      setDobMonth("");
      setDobYear("");
    }
    setEditing(false);
    setShowChangeEmail(false);
    setSaveMessage("");
  };

  const handleDiscordRelink = async () => {
    setDisconnecting(true);
    await fetch("/api/discord/disconnect", { method: "POST" }).catch(() => {});
    window.location.href = "/api/discord/oauth";
  };

  const handleThemeChange = async (theme: string | null, global: boolean) => {
    if (!user) return;
    setSelectedTheme(theme);
    setThemeGlobal(global);

    // Apply immediately (optimistic) so the user sees it right away
    if (theme && theme !== "none") {
      if (global || window.location.pathname.startsWith("/profile")) {
        document.body.setAttribute("data-bg", theme);
      } else {
        document.body.removeAttribute("data-bg");
      }
    } else {
      document.body.removeAttribute("data-bg");
    }

    // Persist theme to localStorage so it survives browser close
    try {
      localStorage.setItem("atheles-bg-theme", JSON.stringify({ theme: theme || "none", globalTheme: global }));
    } catch {}

    // Also update sessionStorage so in-session reads stay consistent
    try {
      const cached = localStorage.getItem("atheles-session");
      if (cached) {
        const u = JSON.parse(cached);
        u.theme = theme || "none";
        u.globalTheme = global;
        localStorage.setItem("atheles-session", JSON.stringify(u));
      }
    } catch {}

    // Dispatch so ProfileBackgroundApplier re-evaluates
    window.dispatchEvent(new Event("atheles-bg-change"));

    // Persist to Shopify in the background — fire and update user state
    setThemeSaving(true);
    try {
      await fetch("/api/auth/update-theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: theme || "none", globalTheme: global }),
      });
    } catch {}
    setThemeSaving(false);
  };

  const handleColorModeChange = (mode: "dark" | "light" | "system") => {
    setColorMode(mode);
    try { localStorage.setItem("atheles-color-mode", mode); } catch {}
    let effective: string;
    if (mode === "system") {
      effective = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } else {
      effective = mode;
    }
    // Clear light-mode inline CSS variables BEFORE the attribute change so there
    // is no frame where the attribute says "dark" but inline vars still say "light".
    if (effective !== "light") {
      const root = document.documentElement;
      root.style.removeProperty("--color-brand-dark");
      root.style.removeProperty("--color-brand-gold");
      root.style.removeProperty("--color-brand-dark-gold");
      root.style.removeProperty("--color-brand-pale-gold");
      root.style.removeProperty("--color-brand-light-gold");
      root.style.removeProperty("--color-brand-grey");
      root.style.removeProperty("--color-brand-medium-grey");
      root.style.removeProperty("--color-brand-gold-wash");
    }
    document.documentElement.setAttribute("data-color-mode", effective);
    document.documentElement.style.colorScheme = effective;
    window.dispatchEvent(new Event("atheles-color-mode-change"));
  };

  if (loading || !user) {
    if (redirecting) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="text-sm text-brand-grey">redirecting to sign in...</p>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16 animate-pulse">
        {/* Avatar skeleton */}
        <div className="mb-10 flex flex-col items-center">
          <div className="mb-4 h-24 w-24 rounded-full bg-brand-dark-gold/20" />
          <div className="mb-2 h-7 w-40 rounded bg-brand-dark-gold/15" />
          <div className="h-4 w-48 rounded bg-brand-dark-gold/10" />
          <div className="mt-2 h-3 w-32 rounded bg-brand-dark-gold/10" />
        </div>
        {/* Tier card skeleton */}
        <div className="mb-8 rounded-2xl bg-brand-dark p-6">
          <div className="mb-5 flex flex-col items-center gap-2">
            <div className="h-3 w-24 rounded bg-brand-dark-gold/15" />
            <div className="h-7 w-28 rounded bg-brand-dark-gold/15" />
          </div>
          <div className="mb-6 flex justify-center">
            <div className="h-12 w-32 rounded bg-brand-dark-gold/10" />
          </div>
          <div className="mb-3 h-6 w-full rounded-full bg-brand-dark-gold/10" />
          <div className="mb-5 flex justify-center">
            <div className="h-4 w-40 rounded bg-brand-dark-gold/10" />
          </div>
          <div className="mb-5 rounded-xl bg-brand-medium-grey/8 p-4">
            <div className="mb-3 h-3 w-20 rounded bg-brand-dark-gold/15" />
            <div className="space-y-2">
              <div className="h-4 w-36 rounded bg-brand-dark-gold/10" />
              <div className="h-4 w-44 rounded bg-brand-dark-gold/10" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-brand-dark-gold/15 bg-brand-dark-gold/5 p-3 flex flex-col items-center gap-1">
              <div className="h-6 w-8 rounded bg-brand-dark-gold/15" />
              <div className="h-3 w-12 rounded bg-brand-dark-gold/10" />
            </div>
            <div className="rounded-lg border border-brand-dark-gold/15 bg-brand-dark-gold/5 p-3 flex flex-col items-center gap-1">
              <div className="h-6 w-12 rounded bg-brand-dark-gold/15" />
              <div className="h-3 w-16 rounded bg-brand-dark-gold/10" />
            </div>
          </div>
        </div>
        {/* Settings skeleton */}
        <div className="mb-8 rounded-2xl bg-brand-dark p-5">
          <div className="mb-4 h-5 w-20 rounded bg-brand-dark-gold/15" />
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i}>
                <div className="mb-1 h-3 w-20 rounded bg-brand-dark-gold/10" />
                <div className="h-9 w-full rounded bg-brand-dark-gold/10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const initials = (user.name || user.email || "A")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const totalSpentNum = parseFloat(user.totalSpent || "0");
  const points = user.points ?? (Math.floor(totalSpentNum * 50) + (user.bonusPoints || 0));
  // Show the greater of actual spend or the monetary worth of all points earned.
  // This ensures bonus-added points still reflect a meaningful "total spent" value.
  const displaySpent = Math.max(totalSpentNum, points / 50);
  const orders = parseInt(user.numberOfOrders || "0", 10);
  const tier = getTier(points, user.isAthlete, user.isAdmin, user.tierOverride);
  const nextTier = getNextTier(points, user.isAthlete, user.isAdmin, user.tierOverride);
  const progressInTier =
    tier.max === Infinity
      ? 100
      : Math.min(100, ((points - tier.min) / (tier.max - tier.min)) * 100);

  return (
    <div className="animate-profile-slide-up relative mx-auto max-w-2xl px-4 py-10 sm:py-14 min-h-screen bg-gradient-to-b from-brand-dark-gold/[0.08] to-brand-dark antialiased">
      {/* Background handled by global ThemeBackground component */}

      <div className="relative">
      {/* Persistent sign out — always visible top-right */}
      <button
        type="button"
        onClick={handleSignOut}
        className="absolute right-0 top-0 z-10 flex items-center gap-1.5 p-1 text-xs text-brand-grey/30 transition-colors hover:text-brand-grey/60"
        aria-label="Sign out"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span className="hidden sm:inline">sign out</span>
      </button>

      {/* Crop Modal — portaled to body so it escapes the transform:translateY ancestor
          (animate-profile-slide-up), which would otherwise confine fixed positioning */}
      {cropSrc && typeof document !== "undefined" && createPortal(
        <ImageCropModal
          imageSrc={cropSrc}
          onSave={handleCropSave}
          onCancel={handleCropCancel}
        />,
        document.body,
      )}

      {/* Avatar Preview Modal — portaled to cover everything including navbar */}
      {showAvatarPreview && avatar && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/50 p-4 animate-announce-fade"
          onClick={() => setShowAvatarPreview(false)}
        >
          <button
            type="button"
            onClick={() => setShowAvatarPreview(false)}
            className="absolute right-4 top-4 opacity-70 transition-opacity hover:opacity-100 text-white"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-8 w-8">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <div
            className="flex flex-col items-center gap-4"
            style={{ animation: "fi-up 0.28s cubic-bezier(0.22,1,0.36,1) both" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-64 w-64 overflow-hidden rounded-full sm:h-80 sm:w-80">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatar}
                alt="Profile photo"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* Avatar bottom sheet */}
      {showAvatarSheet && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-end"
          onClick={() => setShowAvatarSheet(false)}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div
            className="relative w-full bg-[#1a1810]"
            style={{ borderRadius: "20px 20px 0 0", animation: "fi-up 0.22s cubic-bezier(0.22,1,0.36,1) both" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 pb-5">
              <div className="h-[3px] w-9 rounded-full bg-white/15" />
            </div>
            <p className="mb-5 px-6 font-heading text-lg font-light text-white/60">profile photo</p>
            <div className="border-t border-brand-dark-gold/10">
              {avatar && (
                <>
                  <button
                    type="button"
                    onClick={() => { setShowAvatarSheet(false); setShowAvatarPreview(true); }}
                    className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.03]"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 flex-none text-white/40">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                    <span className="text-sm text-white/80">view photo</span>
                  </button>
                  <div className="mx-6 h-px bg-brand-dark-gold/10" />
                </>
              )}
              <button
                type="button"
                onClick={() => { fileInputRef.current?.click(); setShowAvatarSheet(false); }}
                className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.03]"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 flex-none text-white/40">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                </svg>
                <span className="text-sm text-white/80">choose from library</span>
              </button>
              {avatar && (
                <>
                  <div className="mx-6 h-px bg-brand-dark-gold/10" />
                  <button
                    type="button"
                    onClick={() => { setShowAvatarSheet(false); handleRemoveAvatar(); }}
                    className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.03]"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 flex-none text-red-400/70">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                    </svg>
                    <span className="text-sm text-red-400/80">remove current photo</span>
                  </button>
                </>
              )}
              <div className="mx-6 h-px bg-brand-dark-gold/10" />
              <button
                type="button"
                onClick={() => setShowAvatarSheet(false)}
                className="w-full py-5 text-sm text-brand-grey/40 transition-colors hover:text-brand-grey/60"
              >
                cancel
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* Header */}
      <div className="mb-7 flex flex-col items-center text-center">
        {/* Avatar */}
        <div className="relative mb-4 cursor-pointer" onClick={() => setShowAvatarSheet(true)}>
          <div
            className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full ring-1 ring-brand-dark-gold/40"
            style={avatar ? undefined : { background: "linear-gradient(135deg, color-mix(in srgb, var(--color-brand-dark-gold) 30%, transparent) 0%, var(--color-brand-dark) 100%)" }}
          >
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt="Profile photo"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <span className="font-heading text-xl text-brand-gold">{initials}</span>
            )}
            <div className="absolute inset-0 rounded-full ring-inset ring-white/5" />
          </div>
          {/* Edit indicator */}
          <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-brand-gold">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 text-brand-dark">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
          </div>
        </div>
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} style={{ position: "fixed", bottom: 0, left: "50%", width: 0, height: 0, opacity: 0, overflow: "hidden" }} />

        {/* Identity */}
        <div className={`mb-1.5 inline-flex items-center rounded-full bg-gradient-to-r ${tier.barGradient} px-2.5 py-0.5`}>
          <span className="text-[9px] font-semibold uppercase tracking-widest text-white/90">{tier.name}</span>
        </div>
        <h1 className="font-heading text-2xl leading-tight text-white sm:text-3xl">{user.name}</h1>

        {avatarError && <p className="mt-2 text-xs text-red-400">{avatarError}</p>}
      </div>

      {/* Tab navigation */}
      <div className="mb-7 border-b border-brand-dark-gold/15">
        <nav className="flex justify-center gap-8">
          {(["overview", "account", "appearance", ...(user.isAthlete || user.isAdmin ? ["athlete"] : [])] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab as typeof activeTab)}
              className={`relative pb-3 text-sm antialiased transition-colors ${
                activeTab === tab
                  ? "text-brand-gold"
                  : "text-brand-grey/50 hover:text-brand-grey/80"
              }`}
            >
              {tab}
              {activeTab === tab && (
                <span className="absolute bottom-0 left-0 right-0 h-[1.5px] rounded-full bg-brand-gold" />
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview tab */}
      {activeTab === "overview" && (
      <div>

      {/* Points & Tier Progress */}
      <div className="profile-tier-section relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-dark-gold/[0.07] to-brand-dark">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-gold/5 via-transparent to-brand-gold/3" />

        <div className="relative p-6" style={{ textTransform: "uppercase" }}>
          {/* Header - tier name + points */}
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-brand-grey/60">
                loyalty rewards
              </p>
              <p
                className={`mt-0.5 bg-gradient-to-r ${tier.titleGradient} bg-clip-text text-xl font-medium tracking-[0.2em] text-transparent`}
              >
                {tier.name}
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-light tracking-tight text-brand-gold">
                {points.toLocaleString()}
              </p>
              <p className="text-[10px] tracking-[0.2em] text-brand-pale-gold/50 uppercase">points</p>
            </div>
          </div>

          {/* points moved to header */}

          {/* Current tier → Next tier labels */}
          <div className="mb-2 flex items-center justify-between">
            <span
              className={`bg-gradient-to-r ${tier.titleGradient} bg-clip-text text-xs font-medium tracking-[0.15em] text-transparent`}
            >
              {tier.name}
            </span>
            {nextTier ? (
              <span
                className={`bg-gradient-to-r ${nextTier.titleGradient} bg-clip-text text-xs font-medium tracking-[0.15em] text-transparent`}
              >
                {nextTier.name}
              </span>
            ) : (
              <span className="text-xs tracking-wider text-brand-pale-gold/50">
                MAX
              </span>
            )}
          </div>

          {/* Tier progress bar */}
          <div className="mb-3">
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-brand-dark-gold/15">
              {/* Filled bar */}
              <div
                className={`h-full rounded-full bg-gradient-to-r ${tier.barGradient} transition-all duration-1000 ease-out`}
                style={{ width: `${Math.max(progressInTier, 2)}%` }}
              />
            </div>
          </div>

          {/* Progress text */}
          <div className="mb-5 text-center">
            {nextTier ? (
              <p
                className="text-xs text-brand-grey"
                style={{ textTransform: "none" }}
              >
                <span className="text-brand-pale-gold">
                  {(nextTier.min - points).toLocaleString()}
                </span>{" "}
                points to{" "}
                <span
                  className={`bg-gradient-to-r ${nextTier.titleGradient} bg-clip-text font-medium text-transparent`}
                  style={{ textTransform: "uppercase" }}
                >
                  {nextTier.name}
                </span>
              </p>
            ) : (
              <p className="text-xs text-brand-pale-gold">
                &#10022; MAX TIER ACHIEVED &#10022;
              </p>
            )}
          </div>

          {/* Current perks */}
          <div
            className="mb-5 rounded-xl bg-brand-medium-grey/8 p-4"
            style={{ textTransform: "none" }}
          >
            <p
              className="mb-2.5 text-xs font-medium tracking-[0.15em] text-brand-pale-gold"
              style={{ textTransform: "uppercase" }}
            >
              YOUR PERKS
            </p>
            {tier.perks.length > 0 ? (
              <ul className="space-y-2">
                {tier.perks.map((perk) => (
                  <li
                    key={perk}
                    className="flex items-center gap-2.5 text-sm text-white"
                  >
                    <span
                      className={`bg-gradient-to-r ${tier.titleGradient} bg-clip-text text-xs text-transparent`}
                    >
                      &#10022;
                    </span>
                    {perk}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-white/70">
                reach{" "}
                <span
                  className={`bg-gradient-to-r ${TIERS[1]!.titleGradient} bg-clip-text font-medium text-transparent`}
                  style={{ textTransform: "uppercase" }}
                >
                  SILVER
                </span>{" "}
                to unlock your first perks
              </p>
            )}
            {nextTier && nextTier.perks.length > 0 && (
              <div className="mt-3.5 border-t border-brand-dark-gold/20 pt-3.5">
                <p
                  className="mb-2 text-xs font-medium tracking-[0.15em] text-brand-grey"
                  style={{ textTransform: "uppercase" }}
                >
                  NEXT AT{" "}
                  <span
                    className={`bg-gradient-to-r ${nextTier.titleGradient} bg-clip-text text-transparent`}
                  >
                    {nextTier.name}
                  </span>
                </p>
                <ul className="space-y-1.5">
                  {nextTier.perks
                    .filter((p) => !tier.perks.includes(p))
                    .map((perk) => (
                      <li
                        key={perk}
                        className="flex items-center gap-2.5 text-sm text-white/50"
                      >
                        <span className="text-xs text-brand-dark-gold">
                          &#10022;
                        </span>
                        {perk}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/orders"
              className="stat-card-orders group/orders rounded-lg border border-brand-dark-gold/15 bg-brand-dark-gold/5 p-3 text-center transition-colors hover:border-brand-gold/40 hover:bg-brand-dark-gold/10"
            >
              <p className="font-heading text-xl text-brand-gold">{orders}</p>
              <p className="text-sm uppercase tracking-wider text-brand-grey transition-colors group-hover/orders:text-brand-gold sm:text-xs">
                orders
              </p>
            </Link>
            <div className="rounded-lg border border-brand-dark-gold/15 bg-brand-dark-gold/5 p-3 text-center">
              <p className="font-heading text-xl text-brand-gold" suppressHydrationWarning>
                {new Intl.NumberFormat(undefined, {
                  style: "currency",
                  currency,
                  currencyDisplay: "narrowSymbol",
                  maximumFractionDigits: 0,
                }).format(parseFloat(convert(displaySpent.toString())))}
              </p>
              <p className="text-sm uppercase tracking-wider text-brand-grey sm:text-xs">
                total spent
              </p>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-brand-grey/50" suppressHydrationWarning>
            earn <span className="text-brand-pale-gold">50 points</span> per{" "}
            {new Intl.NumberFormat(undefined, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(parseFloat(convert("1")))}
            {" "}spent &#183; unlock exclusive tiers & perks
          </p>
        </div>

        {/* Animation keyframes */}
        <style jsx>{`
          @keyframes shimmerFlow {
            0% {
              transform: translateX(-100%);
            }
            100% {
              transform: translateX(200%);
            }
          }
          @keyframes glitter {
            0%,
            100% {
              opacity: 0;
            }
            50% {
              opacity: 0.7;
            }
          }
        `}</style>
      </div>

      {/* Monthly Discount Code */}
      {user.discountCode && tier.discountPercent && (
        <div className="profile-discount-section mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-dark-gold/[0.07] to-brand-dark">
          <div className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-brand-gold">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
              <h2 className="font-heading text-xl text-brand-pale-gold sm:text-lg">
                your loyalty discount
              </h2>
            </div>
            <p className="mb-4 text-sm text-brand-grey">
              as a{" "}
              <span className={`bg-gradient-to-r ${tier.titleGradient} bg-clip-text font-medium text-transparent`}>
                {tier.name}
              </span>
              {" "}member, you get {tier.discountPercent}% off every order. use this code at checkout:
            </p>

            {discountRevealed ? (
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 rounded-lg border border-brand-dark-gold/30 bg-brand-dark-gold/10 px-4 py-3 text-center font-mono text-lg tracking-wider text-brand-gold">
                    {user.discountCode}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(user.discountCode!).catch(() => {});
                      setCodeCopied(true);
                      setTimeout(() => setCodeCopied(false), 2000);
                    }}
                    className="flex h-12 w-12 flex-none items-center justify-center rounded-lg border border-brand-dark-gold/30 text-brand-grey transition-colors hover:border-brand-gold hover:text-brand-gold"
                    title="Copy code"
                  >
                    {codeCopied ? (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-green-400">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    )}
                  </button>
                </div>
                {codeCopied && (
                  <p className="mt-2 text-center text-xs text-green-400">code copied!</p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDiscountRevealed(true)}
                className={`group/reveal relative w-full overflow-hidden rounded-lg bg-gradient-to-r ${tier.barGradient} px-4 py-3 font-heading text-sm uppercase tracking-wider text-white`}
              >
                {/* Shimmer sweep */}
                <div
                  className="reveal-shimmer absolute inset-0 opacity-0 transition-opacity duration-300"
                  style={{
                    background: "linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.15) 48%, rgba(255,255,255,0.25) 50%, rgba(255,255,255,0.15) 52%, transparent 70%)",
                    animation: "revealShimmer 2s ease-in-out infinite",
                  }}
                />
                {/* Sparkles — hidden by default, revealed on hover/active via CSS */}
                <svg className="reveal-sparkle absolute left-[10%] top-[20%]" style={{ width: 6, height: 6, animation: "revealSpark 1.5s ease-in-out infinite" }} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 0L7.5 4.5 12 6 7.5 7.5 6 12 4.5 7.5 0 6 4.5 4.5Z"/></svg>
                <svg className="reveal-sparkle absolute left-[30%] top-[15%]" style={{ width: 5, height: 5, animation: "revealSpark 1.8s ease-in-out infinite 0.3s" }} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 0L7.5 4.5 12 6 7.5 7.5 6 12 4.5 7.5 0 6 4.5 4.5Z"/></svg>
                <svg className="reveal-sparkle absolute left-[55%] top-[70%]" style={{ width: 6, height: 6, animation: "revealSpark 1.6s ease-in-out infinite 0.6s" }} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 0L7.5 4.5 12 6 7.5 7.5 6 12 4.5 7.5 0 6 4.5 4.5Z"/></svg>
                <svg className="reveal-sparkle absolute left-[75%] top-[25%]" style={{ width: 5, height: 5, animation: "revealSpark 2s ease-in-out infinite 0.2s" }} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 0L7.5 4.5 12 6 7.5 7.5 6 12 4.5 7.5 0 6 4.5 4.5Z"/></svg>
                <svg className="reveal-sparkle absolute left-[90%] top-[60%]" style={{ width: 6, height: 6, animation: "revealSpark 1.7s ease-in-out infinite 0.8s" }} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 0L7.5 4.5 12 6 7.5 7.5 6 12 4.5 7.5 0 6 4.5 4.5Z"/></svg>
                {/* Text */}
                <span className="reveal-text relative z-10 transition-all duration-300">
                  reveal your code
                </span>
              </button>
            )}

            <p className="mt-3 text-xs text-brand-grey/50">
              valid on every order &#183; applies to your entire cart
            </p>
          </div>
        </div>
      )}

      </div>
      )}

      {/* Account tab */}
      {activeTab === "account" && (
      <div>

      {/* Profile Settings */}
      <div className="profile-settings-section mb-8 rounded-2xl bg-gradient-to-br from-brand-dark-gold/5 to-brand-dark p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-xl text-brand-pale-gold sm:text-lg">
            settings
          </h2>
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-xs text-brand-gold transition-colors hover:text-brand-light-gold"
            >
              edit profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="text-xs text-brand-grey transition-colors hover:text-brand-gold"
              >
                cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-brand-gold px-3 py-1 text-xs font-medium text-brand-dark transition-colors hover:bg-brand-light-gold disabled:opacity-50"
              >
                {saving ? "saving..." : "save"}
              </button>
            </div>
          )}
        </div>

        {saveMessage && (
          <p
            className={`mb-3 text-xs ${saveMessage.includes("updated") ? "text-green-400" : "text-red-400"}`}
          >
            {saveMessage}
          </p>
        )}

        <div className="space-y-4">
          {/* First Name */}
          <div>
            <label className="mb-1 block text-sm uppercase tracking-wider text-brand-grey sm:text-xs">
              first name
            </label>
            {editing ? (
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-brand-gold/40 focus:outline-none transition-colors"
                placeholder="first name"
              />
            ) : (
              <p className="px-3 py-2 text-sm text-white">
                {user.firstName || (
                  <span className="text-brand-grey/50">not set</span>
                )}
              </p>
            )}
          </div>

          {/* Last Name */}
          <div>
            <label className="mb-1 flex items-baseline gap-1.5 text-sm uppercase tracking-wider text-brand-grey sm:text-xs">
              last name
              <span className="normal-case tracking-normal text-xs text-brand-grey/40">
                optional
              </span>
            </label>
            {editing ? (
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-brand-gold/40 focus:outline-none transition-colors"
                placeholder="last name"
              />
            ) : (
              <p className="px-3 py-2 text-sm text-white">
                {user.lastName || (
                  <span className="text-brand-grey/50">not set</span>
                )}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="mb-1 block text-sm uppercase tracking-wider text-brand-grey sm:text-xs">
              email
            </label>
            <div className="flex items-center justify-between px-3 py-2">
              <p className="text-sm text-brand-grey">{user.email}</p>
              {editing && (
                <button
                  type="button"
                  onClick={() => { setShowChangeEmail(!showChangeEmail); setNewEmail(""); setEmailError(""); }}
                  className="text-xs text-brand-dark-gold/60 hover:text-brand-gold transition-colors"
                >
                  {showChangeEmail ? "cancel" : "change"}
                </button>
              )}
            </div>
            {showChangeEmail && (
              <div className="mt-2 space-y-2 rounded-xl bg-brand-dark-gold/5 p-3">
                <p className="text-xs text-brand-grey/60">enter a new email address. you'll be signed out so you can log in with it.</p>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => { setNewEmail(e.target.value); setEmailError(""); }}
                  placeholder="new email address"
                  className="w-full rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-brand-gold/40 focus:outline-none transition-colors"
                />
                {emailError && <p className="text-xs text-red-400">{emailError}</p>}
                <button
                  type="button"
                  onClick={handleChangeEmail}
                  disabled={emailSaving || !newEmail.trim()}
                  className="rounded-lg border border-brand-dark-gold/20 px-4 py-1.5 text-xs uppercase tracking-wider text-brand-pale-gold transition-colors hover:border-brand-gold hover:text-brand-gold disabled:opacity-40"
                >
                  {emailSaving ? "saving..." : "confirm change"}
                </button>
              </div>
            )}
          </div>

          {/* Date of Birth */}
          <div>
            <label className="mb-1 block text-sm uppercase tracking-wider text-brand-grey sm:text-xs">
              date of birth
            </label>
            {editing ? (
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={dobDay}
                  onChange={(e) => setDobDay(e.target.value)}
                  className="w-full rounded-lg border border-brand-dark-gold/20 bg-brand-dark px-3 py-2.5 text-sm text-white focus:border-brand-gold/40 focus:outline-none transition-colors"
                  aria-label="Day"
                >
                  <option value="">day</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={String(d)}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={dobMonth}
                  onChange={(e) => setDobMonth(e.target.value)}
                  className="w-full rounded-lg border border-brand-dark-gold/20 bg-brand-dark px-3 py-2.5 text-sm text-white focus:border-brand-gold/40 focus:outline-none transition-colors"
                  aria-label="Month"
                >
                  <option value="">month</option>
                  {[
                    "jan",
                    "feb",
                    "mar",
                    "apr",
                    "may",
                    "jun",
                    "jul",
                    "aug",
                    "sep",
                    "oct",
                    "nov",
                    "dec",
                  ].map((m, i) => (
                    <option key={m} value={String(i + 1)}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={dobYear}
                  onChange={(e) => setDobYear(e.target.value)}
                  className="w-full rounded-lg border border-brand-dark-gold/20 bg-brand-dark px-3 py-2.5 text-sm text-white focus:border-brand-gold/40 focus:outline-none transition-colors"
                  aria-label="Year"
                >
                  <option value="">year</option>
                  {Array.from(
                    { length: 100 },
                    (_, i) => new Date().getFullYear() - 13 - i,
                  ).map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="px-3 py-2 text-sm text-white">
                {user.dob ? (
                  new Date(user.dob + "T00:00:00").toLocaleDateString("en-US", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                ) : (
                  <span className="text-brand-grey/50">not set</span>
                )}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label className="mb-1 flex items-baseline gap-1.5 text-sm uppercase tracking-wider text-brand-grey sm:text-xs">
              phone number
              <span className="normal-case tracking-normal text-xs text-brand-grey/40">
                optional
              </span>
            </label>
            {editing ? (
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  const raw = e.target.value;
                  const digits = raw.replace(/\D/g, "");
                  if (digits.length === 0) {
                    setPhone("");
                    return;
                  }
                  setPhone(formatPhoneDisplay(raw));
                }}
                className="w-full rounded-lg border border-brand-dark-gold/20 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-brand-gold/40 focus:outline-none transition-colors"
                placeholder="+44 7911 123456"
              />
            ) : (
              <p className="px-3 py-2 text-sm text-white">
                {user.phone ? (
                  formatPhoneDisplay(user.phone)
                ) : (
                  <span className="text-brand-grey/50">not set</span>
                )}
              </p>
            )}
          </div>

          {/* Newsletter */}
          <div className="flex items-center justify-between rounded-lg border border-brand-dark-gold/15 bg-brand-dark-gold/5 px-3 py-3">
            <div>
              <p className="text-sm text-white">atheles club</p>
              <p className="text-xs text-brand-grey">
                drops, exclusive offers & member updates
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (editing) setNewsletter(!newsletter);
              }}
              disabled={!editing}
              className={`relative h-6 w-11 overflow-hidden rounded-full transition-colors ${
                newsletter ? "bg-brand-gold" : "bg-brand-dark-gold/30"
              } ${!editing ? "cursor-default opacity-60" : "cursor-pointer"}`}
              aria-label="Toggle newsletter subscription"
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  newsletter ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      </div>
      )}

      {/* Appearance tab */}
      {activeTab === "appearance" && (
      <div>

      {/* Appearance */}
      <div className="profile-theme-section mb-8 rounded-2xl bg-gradient-to-tl from-brand-dark-gold/5 to-brand-dark p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-heading text-xl text-brand-pale-gold">theme appearance</h2>
          {themeSaving && <span className="text-xs text-brand-grey/60">saving...</span>}
        </div>

        {/* Color mode — segmented pill control (mobile only; desktop is always dark) */}
        <div className="mb-6 lg:hidden">
          <div className="flex gap-1 rounded-xl bg-brand-dark-gold/5 p-1">
            {(["dark", "light", "system"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleColorModeChange(mode)}
                className={`flex-1 rounded-md py-2 text-xs uppercase tracking-wider transition-all duration-200 ${
                  colorMode === mode
                    ? "bg-brand-gold font-medium text-brand-dark shadow-sm"
                    : "text-brand-grey/60 hover:text-brand-pale-gold"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Background swatches — desktop only */}
        <div className="hidden md:block">
          <div className="mb-5 grid grid-cols-6 justify-items-center gap-5">
            {/* None */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => handleThemeChange(null, themeGlobal)}
                className="flex h-14 w-14 items-center justify-center rounded-full transition-all duration-200"
                style={{
                  background: "var(--color-brand-dark)",
                  boxShadow: !selectedTheme
                    ? "0 0 0 2px var(--color-brand-gold), 0 0 0 4px color-mix(in srgb, var(--color-brand-gold) 22%, transparent)"
                    : "0 0 0 1px color-mix(in srgb, var(--color-brand-dark-gold) 30%, transparent)",
                }}
                aria-label="No background"
              >
                <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none" stroke="color-mix(in srgb, var(--color-brand-gold) 60%, transparent)" strokeWidth={1.5} strokeLinecap="round">
                  <line x1="3" y1="3" x2="11" y2="11" />
                  <line x1="11" y1="3" x2="3" y2="11" />
                </svg>
              </button>
              <span className={`text-[11px] tracking-wide transition-colors ${!selectedTheme ? "text-brand-gold" : "text-brand-grey/40"}`}>none</span>
            </div>

            {/* Theme swatches */}
            {PROFILE_BACKGROUNDS.map((bg) => (
              <div key={bg.id} className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleThemeChange(bg.id, themeGlobal)}
                  className={`h-14 w-14 rounded-full transition-all duration-200 ${
                    selectedTheme === bg.id
                      ? "scale-110"
                      : "shadow-[0_0_0_1px_rgba(255,255,255,0.08)] hover:scale-105 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.22)]"
                  }`}
                  style={{
                    background: bg.swatch,
                    boxShadow: selectedTheme === bg.id
                      ? "0 0 0 2px var(--color-brand-gold), 0 0 0 4px color-mix(in srgb, var(--color-brand-gold) 22%, transparent)"
                      : undefined,
                  }}
                  aria-label={`${bg.label} background`}
                />
                <span className={`text-[11px] tracking-wide ${selectedTheme === bg.id ? "text-brand-gold" : "text-brand-grey/40"}`}>{bg.label}</span>
              </div>
            ))}
          </div>

          {/* Scope toggle */}
          {selectedTheme && (
            <div className="flex items-center justify-between rounded-lg border border-brand-dark-gold/10 bg-brand-dark-gold/5 px-4 py-3">
              <div>
                <p className="text-sm text-white/80">show across entire store</p>
                <p className="text-xs text-brand-grey/50">not just your profile</p>
              </div>
              <button
                type="button"
                onClick={() => handleThemeChange(selectedTheme, !themeGlobal)}
                className={`relative h-6 w-11 flex-none overflow-hidden rounded-full transition-colors ${
                  themeGlobal ? "bg-brand-gold" : "bg-brand-dark-gold/30"
                } cursor-pointer`}
                aria-label="Toggle site-wide background"
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    themeGlobal ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          )}

        </div>
      </div>

      </div>
      )}

      {/* Athlete tab */}
      {(user.isAthlete || user.isAdmin) && activeTab === "athlete" && (
      <div>
        <AthleteProfileSection />
      </div>
      )}

      {/* Account tab (address + links) */}
      {activeTab === "account" && (
      <div>

      {/* Address Book */}
      <div className="mb-8 rounded-2xl bg-gradient-to-br from-brand-dark-gold/5 to-brand-dark p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-xl text-brand-pale-gold sm:text-lg">address book</h2>
          <button
            type="button"
            onClick={() => setAddAddressTick((n) => n + 1)}
            className="text-xs text-brand-gold transition-colors hover:text-brand-light-gold"
          >
            add address
          </button>
        </div>
        <ProfileAddressBook triggerAdd={addAddressTick} />
      </div>

      {/* Quick Links */}
      <div className="mt-8 space-y-3">
        <h2 className="mb-4 font-heading text-xl text-brand-pale-gold sm:text-lg">
          quick links
        </h2>
        <Link
          href="/favorites"
          className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-dark-gold/5 to-brand-dark px-4 py-3 transition-colors hover:ring-1 hover:ring-brand-gold/20"
        >
          <span className="text-sm text-white">favorites</span>
          <span className="text-xs text-brand-grey">&rarr;</span>
        </Link>
        <Link
          href="/search"
          className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-dark-gold/5 to-brand-dark px-4 py-3 transition-colors hover:ring-1 hover:ring-brand-gold/20"
        >
          <span className="text-sm text-white">store</span>
          <span className="text-xs text-brand-grey">&rarr;</span>
        </Link>
        {discordSuccess || user?.discordLinked ? (
          <button
            type="button"
            onClick={handleDiscordRelink}
            disabled={disconnecting}
            className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-brand-dark-gold/5 to-brand-dark px-4 py-3 transition-colors hover:ring-1 hover:ring-brand-gold/20 disabled:opacity-50"
          >
            <span className="text-sm text-white">
              {disconnecting ? "disconnecting…" : `discord · @${user?.discordUsername ?? "connected"}`}
            </span>
            <span className="text-xs text-green-500">✓</span>
          </button>
        ) : (
          <a
            href="/api/discord/oauth"
            className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-dark-gold/5 to-brand-dark px-4 py-3 transition-colors hover:ring-1 hover:ring-brand-gold/20"
          >
            <span className="text-sm text-white">link discord</span>
            <span className="text-xs text-brand-grey">&rarr;</span>
          </a>
        )}
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-between rounded-lg border border-red-900/30 bg-brand-dark px-4 py-3 transition-colors hover:border-red-700/50"
        >
          <span className="text-sm text-red-400">sign out</span>
          <span className="text-xs text-red-400/50">&rarr;</span>
        </button>
        <button
          type="button"
          onClick={() => { setShowDeleteModal(true); setDeleteEmail(""); setDeleteError(""); }}
          className="flex w-full items-center justify-between rounded-lg border border-red-900/20 bg-brand-dark px-4 py-3 transition-colors hover:border-red-900/50"
        >
          <span className="text-sm text-red-900/70 hover:text-red-700/80">delete account</span>
          <span className="text-xs text-red-900/40">&rarr;</span>
        </button>
      </div>

      {/* Delete account modal — portaled to body to escape transform stacking contexts */}
      {modalMounted && showDeleteModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-lg border border-red-900/30 bg-[#1a1a1a] p-6">
            <h3 className="mb-2 font-heading text-lg text-red-400">delete account</h3>
            <p className="mb-4 text-xs leading-relaxed text-brand-grey">
              this will permanently delete your account and all associated data. this cannot be undone.
            </p>
            <p className="mb-3 text-xs text-brand-pale-gold">
              type your email to confirm:
            </p>
            <input
              type="email"
              value={deleteEmail}
              onChange={(e) => { setDeleteEmail(e.target.value); setDeleteError(""); }}
              placeholder={user.email}
              className="mb-3 w-full rounded-lg border border-red-900/30 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-red-700/50 focus:outline-none transition-colors"
            />
            {deleteError && <p className="mb-3 text-xs text-red-400">{deleteError}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => { setShowDeleteModal(false); setDeleteError(""); setDeleteEmail(""); }}
                className="flex-1 rounded-lg border border-white/10 px-4 py-2 text-xs uppercase tracking-wider text-brand-grey transition-colors hover:border-white/20 hover:text-white"
              >
                cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting || deleteEmail.trim().toLowerCase() !== user.email?.toLowerCase()}
                className="flex-1 rounded-lg border border-red-900/40 bg-red-900/10 px-4 py-2 text-xs uppercase tracking-wider text-red-400 transition-colors hover:bg-red-900/20 disabled:opacity-40"
              >
                {deleting ? "deleting..." : "delete"}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
      </div>
      )}

      </div>
    </div>
  );
}

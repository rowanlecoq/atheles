import { unstable_cache } from "next/cache";
import { readMetafield } from "lib/admin/utils";
import type { MediaConfig } from "lib/media-config";

export type AnnouncementsData = {
  announcements: string[];
  rotationInterval: number; // seconds
};

const FALLBACK_ANNOUNCEMENTS = ["coming soon. who knows when.", "to ascend.", "authentic superiority."];

export const getServerAnnouncements = unstable_cache(
  async (): Promise<AnnouncementsData> => {
    try {
      const raw = await readMetafield("announcements");
      if (Array.isArray(raw) && raw.length > 0) {
        return { announcements: raw as string[], rotationInterval: 5 };
      }
      if (raw && typeof raw === "object") {
        const d = raw as Record<string, unknown>;
        const announcements = Array.isArray(d.announcements) && (d.announcements as string[]).length > 0
          ? (d.announcements as string[])
          : FALLBACK_ANNOUNCEMENTS;
        return {
          announcements,
          rotationInterval: typeof d.rotationInterval === "number" ? d.rotationInterval : 5,
        };
      }
    } catch {}
    // API failed — return fallback so the bar never disappears
    return { announcements: FALLBACK_ANNOUNCEMENTS, rotationInterval: 5 };
  },
  ["announcements"],
  { revalidate: 60, tags: ["announcements"] },
);

export type SiteTheme = {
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
  lightAccent: string;
  lightBackground: string;
  lightText: string;
  siteTitle: string;
  siteDescription: string;
};

export const DEFAULT_THEME: SiteTheme = {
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
  lightAccent: "#6e5214",
  lightBackground: "#e8dfc9",
  lightText: "#4a4030",
  siteTitle: "atheles: official store 🔱 to ascend.",
  siteDescription: "the new era of gymwear and streetwear. unlock your fullest potential 🔱 craft your aesthetic.",
};

function hexToRgb(hex: string) {
  const m = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  return { r: parseInt(m[1]!, 16), g: parseInt(m[2]!, 16), b: parseInt(m[3]!, 16) };
}

export function lighten(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const r = Math.min(255, rgb.r + Math.round((255 - rgb.r) * amount));
  const g = Math.min(255, rgb.g + Math.round((255 - rgb.g) * amount));
  const b = Math.min(255, rgb.b + Math.round((255 - rgb.b) * amount));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function darken(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const r = Math.max(0, Math.round(rgb.r * (1 - amount)));
  const g = Math.max(0, Math.round(rgb.g * (1 - amount)));
  const b = Math.max(0, Math.round(rgb.b * (1 - amount)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export const getServerSiteTheme = unstable_cache(
  async (): Promise<SiteTheme> => {
    try {
      const raw = await readMetafield("site_theme");
      if (raw && typeof raw === "object") {
        return { ...DEFAULT_THEME, ...(raw as Partial<SiteTheme>) };
      }
    } catch {}
    return DEFAULT_THEME;
  },
  ["site-theme"],
  { revalidate: 300, tags: ["site-theme"] },
);

export const getServerDefaultBg = unstable_cache(
  async (): Promise<string | null> => {
    try {
      const raw = await readMetafield("site_default_bg");
      if (typeof raw === "string" && raw.length > 0) return raw;
    } catch {}
    return null;
  },
  ["site-default-bg"],
  { revalidate: 60, tags: ["site-default-bg"] },
);

export const getServerMediaConfig = unstable_cache(
  async (): Promise<MediaConfig | null> => {
    try {
      const raw = await readMetafield("site_bg_media");
      if (raw && typeof raw === "object" && Array.isArray((raw as MediaConfig).items) && (raw as MediaConfig).items.length > 0) {
        return raw as MediaConfig;
      }
    } catch {}
    return null;
  },
  ["site-bg-media"],
  { revalidate: 60, tags: ["site-bg-media"] },
);

export function buildThemeCss(t: SiteTheme): string {
  const darkVars = [
    `--color-brand-gold:${t.brandGold}`,
    `--color-brand-dark-gold:${t.brandDarkGold}`,
    `--color-brand-dark:${t.brandDark}`,
    `--color-brand-pale-gold:${darken(t.brandGold, 0.1)}`,
    `--color-brand-light-gold:${lighten(t.brandGold, 0.2)}`,
    `--color-brand-gold-wash:${darken(t.brandGold, 0.05)}`,
  ].join(";");

  const lightVars = [
    `--color-brand-gold:${t.lightAccent}`,
    `--color-brand-dark-gold:${lighten(t.lightAccent, 0.1)}`,
    `--color-brand-pale-gold:${darken(t.lightAccent, 0.1)}`,
    `--color-brand-light-gold:${lighten(t.lightAccent, 0.2)}`,
    `--color-brand-dark:${t.lightBackground}`,
    `--color-brand-grey:${t.lightText}`,
    `--color-brand-medium-grey:${lighten(t.lightText, 0.25)}`,
    `--color-brand-gold-wash:${lighten(t.lightAccent, 0.05)}`,
  ].join(";");

  let css = `:root{${darkVars}}:root[data-color-mode="light"]{${lightVars}}`;

  if (t.headingStyle === "gradient") {
    const from = t.headingGradientFrom;
    const to = t.headingGradientTo;
    css += `.font-heading.text-brand-gold,.font-heading.text-brand-dark-gold,.font-heading.text-brand-pale-gold,.font-heading.text-brand-light-gold,h1.text-brand-gold,h2.text-brand-gold,h3.text-brand-gold,h1.text-brand-pale-gold,h2.text-brand-pale-gold,h3.text-brand-pale-gold{background:linear-gradient(90deg,${from},${to})!important;-webkit-background-clip:text!important;-webkit-text-fill-color:transparent!important;background-clip:text!important}`;
  }

  return css;
}

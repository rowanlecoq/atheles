import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { AnnouncementBar } from "components/announcement-bar";
import { CartProvider } from "components/cart/cart-context";
import { ThemeBackgroundCanvas } from "components/canvas-loader";
import { CurrencyProvider } from "components/currency-context";
import dynamic from "next/dynamic";
const KonamiLightning = dynamic(
  () => import("components/easter-eggs/konami-lightning").then((m) => m.KonamiLightning),
);
import { Navbar } from "components/layout/navbar";
import { PageTransition } from "components/page-transition";
import { ColorModeApplier } from "components/color-mode-applier";
import { headers } from "next/headers";
import { ProfileBackgroundApplier } from "components/profile-background-applier";
import { MediaBackground } from "components/media-background";
import { ScrollProgress } from "components/scroll-progress";
import { SelfLinkScroll } from "components/self-link-scroll";
import { SiteImagesProvider } from "components/site-images-context";
import { FaviconApplier } from "components/favicon-applier";
import { SiteThemeProvider } from "components/site-theme-provider";
import { getCart } from "lib/shopify";
import { getSiteImagesData } from "lib/site-images-server";
import { getServerSiteTheme, buildThemeCss, getServerAnnouncements, getServerDefaultBg, getServerMediaConfig } from "lib/theme-server";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";
import { baseUrl } from "lib/utils";

const playfair = localFont({
  src: "../public/fonts/PlayfairDisplay-Variable.ttf",
  variable: "--font-playfair",
  display: "optional",
});

export async function generateMetadata() {
  const theme = await getServerSiteTheme().catch(() => null);
  const title = theme?.siteTitle || "atheles: official store 🔱 to ascend.";
  const description = theme?.siteDescription || "the new era of gymwear and streetwear. unlock your fullest potential 🔱 craft your aesthetic.";
  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: `%s | atheles 🔱`,
    },
    description,
    icons: {
      icon: [
        { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: "/apple-touch-icon.png",
      shortcut: "/icon-32.png",
    },
    appleWebApp: {
      capable: true,
      title: "atheles",
      statusBarStyle: "black-translucent",
    },
    robots: {
      follow: true,
      index: true,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cart = getCart();
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";
  const isComingSoon = pathname === "/coming-soon";

  const siteTheme = await getServerSiteTheme().catch(() => null);
  const themeCss = siteTheme ? buildThemeCss(siteTheme) : "";
  const announcementsData = await getServerAnnouncements().catch(() => null);
  const defaultBgRaw = await getServerDefaultBg().catch(() => null);
  const mediaConfig = await getServerMediaConfig().catch(() => null);
  // Legacy compat: old media:url format in site_default_bg
  const legacyUrl = !mediaConfig && defaultBgRaw?.startsWith("media:") ? defaultBgRaw.slice(6) : undefined;
  const resolvedMediaConfig = mediaConfig ?? (legacyUrl ? { items: [{ id: "legacy", url: legacyUrl, filename: "background" }], bw: false, opacity: 100, transition: "crossfade" as const, interval: 10 } : null);
  const defaultBg = resolvedMediaConfig ? undefined : (defaultBgRaw ?? undefined);

  return (
    <html
      lang="en"
      data-color-mode="dark"
      className={`dark ${playfair.variable}`}
      style={{ colorScheme: "dark" }}
      suppressHydrationWarning
    >
      <head>
        {/* Color mode: runs before CSS evaluates so [data-color-mode="light"] selectors work on first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var _cm=localStorage.getItem("atheles-color-mode");var _eff="dark";if(window.innerWidth<1024){if(_cm==="light"){_eff="light";}else if(_cm==="system"){_eff=window.matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";}}document.documentElement.setAttribute("data-color-mode",_eff);if(_eff==="light"){document.documentElement.style.colorScheme="light";}}catch(e){}`,
          }}
        />
        {/* Server-rendered theme: eliminates flash of default colours on first paint */}
        {themeCss && (
          <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        )}
      </head>
      <body className="bg-brand-dark text-white isolate">
        {/* Color mode fallback for body-level scripts that run after hydration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{
              var _cm=localStorage.getItem("atheles-color-mode");
              var _eff="dark";
              if(window.innerWidth<1024){
                if(_cm==="light"){_eff="light";}
                else if(_cm==="system"){_eff=window.matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light";}
              }
              document.documentElement.setAttribute("data-color-mode",_eff);
              if(_eff==="light"){document.documentElement.style.colorScheme="light";}
            }catch(e){}`,
          }}
        />
        {/* Profile background flash-prevention: reads localStorage so it
            persists across browser close/reopen (sessionStorage does not).  */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{
              var _bg=localStorage.getItem("atheles-bg-theme");
              if(_bg){
                var _bgd=JSON.parse(_bg);
                var _t=_bgd.theme;var _g=_bgd.globalTheme;
                var _p=window.location.pathname;
                if(_t&&_t!=="none"&&(_g||_p.startsWith("/profile"))){
                  document.body.setAttribute("data-bg",_t);
                }
              }
            }catch(e){}`,
          }}
        />
        <CurrencyProvider>
          <CartProvider cartPromise={cart}>
            <SelfLinkScroll />
            <SiteThemeProvider />
            <FaviconApplier />
            <ColorModeApplier />
            <ProfileBackgroundApplier />
            <ThemeBackgroundCanvas defaultBg={defaultBg} />
            <MediaBackground config={resolvedMediaConfig} />
            <KonamiLightning />
            <div id="thunder-shake-root">
              <div className="sticky top-0 z-50 md:z-[60]">
                {!isComingSoon && <AnnouncementBar initialAnnouncements={announcementsData?.announcements} rotationInterval={announcementsData?.rotationInterval} />}
                {!isComingSoon && <Navbar />}
              </div>
              {/* Navbar renders immediately → counts as FCP. Site images data
                  streams in after via Suspense so it never blocks the nav. */}
              <main className="relative z-[1] w-full">
                <PageTransition>
                  <Suspense fallback={null}>
                    <SiteImagesLoader>{children}</SiteImagesLoader>
                  </Suspense>
                </PageTransition>
                <Toaster closeButton />
              </main>
            </div>
          </CartProvider>
        </CurrencyProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

async function SiteImagesLoader({ children }: { children: ReactNode }) {
  const siteImages = await getSiteImagesData();
  return <SiteImagesProvider data={siteImages}>{children}</SiteImagesProvider>;
}

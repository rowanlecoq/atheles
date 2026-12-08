"use client";

import { Dialog, Transition } from "@headlessui/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";

import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import LogoSquare from "components/logo-square";
import { fetchSession } from "lib/session-cache";
import type { Menu } from "lib/shopify/types";

type CategoryLink = {
  title: string;
  path: string;
  comingSoon?: boolean;
  subcategories?: { title: string; path: string }[];
};

const categoryLinks: CategoryLink[] = [
  {
    title: "mens",
    path: "/search/mens",
    subcategories: [
      { title: "compressions", path: "/search/compressions" },
      { title: "tees", path: "/search/tees" },
      { title: "sweatpants", path: "/search/sweatpants" },
      { title: "beaters", path: "/search/beaters" },
    ],
  },
  {
    title: "womens",
    path: "/search/womens",
    comingSoon: true,
  },
  {
    title: "accessories",
    path: "/search/accessories",
    comingSoon: true,
  },
];

export default function MobileMenu({ menu }: { menu: Menu[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const [isOpen, setIsOpen] = useState(false);
  const [logoAlign, setLogoAlign] = useState<"extra-left" | "left" | "center" | "right" | "extra-right">("left");
  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [tierLabel, setTierLabel] = useState("");
  const [loyaltyPoints, setLoyaltyPoints] = useState<number | null>(null);

  const openMobileMenu = () => setIsOpen(true);
  const closeMobileMenu = () => setIsOpen(false);

  useEffect(() => {
    const readAlign = () => {
      try {
        const cached = localStorage.getItem("atheles-site-theme");
        if (cached) {
          const t = JSON.parse(cached);
          if (t.logoSmallAlign) setLogoAlign(t.logoSmallAlign);
        }
      } catch {}
    };
    readAlign();
    window.addEventListener("atheles-theme-updated", readAlign);
    return () => window.removeEventListener("atheles-theme-updated", readAlign);
  }, []);

  // Show cached avatar instantly before session loads
  useEffect(() => {
    if (!document.cookie.includes("atheles-logged-in=1")) return;
    try {
      const cached = localStorage.getItem("atheles-session");
      if (cached) {
        const u = JSON.parse(cached);
        setLoggedIn(true);
        setUserName(u.name || u.firstName || "");
        const av = localStorage.getItem(`atheles-avatar-${u.email}`);
        if (av) setAvatar(av);
      }
    } catch {}
  }, []);

  const refreshSession = useCallback(() => {
    fetchSession()
      .then((data) => {
        if ((data as { user?: unknown } | null)?.user) {
          const user = (data as { user: Record<string, string> }).user;
          setLoggedIn(true);
          setUserName(user.name || user.firstName || "");
          const pts = Math.floor(parseFloat(user.totalSpent || "0") * 50);
          const isAdmin = user.isAdmin === "true" || (user.isAdmin as unknown) === true;
          const isAthlete = user.isAthlete === "true" || (user.isAthlete as unknown) === true;
          const override = user.tierOverride as string | null | undefined;
          const label = isAdmin ? "ADMIN"
            : isAthlete ? "ATHLETE"
            : override ? override.toUpperCase()
            : pts >= 50000 ? "CHAMPION"
            : pts >= 30000 ? "PLATINUM"
            : pts >= 15000 ? "GOLD"
            : pts >= 5000 ? "SILVER"
            : "BRONZE";
          setTierLabel(label);
          setLoyaltyPoints(pts);
          // Per-user avatar cache
          const avatarKey = `atheles-avatar-${user.email}`;
          try {
            const cached = localStorage.getItem(avatarKey);
            if (cached) setAvatar(cached);
          } catch {}
          fetch("/api/auth/avatar")
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d?.avatar) {
                setAvatar(d.avatar);
                try { localStorage.setItem(avatarKey, d.avatar); } catch {}
              } else setAvatar(null);
            })
            .catch(() => setAvatar(null));
        } else {
          setLoggedIn(false);
          setUserName("");
          setAvatar(null);
          setTierLabel("");
          setLoyaltyPoints(null);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSession();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleAvatarChange = () => {
      fetch("/api/auth/avatar")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.avatar) setAvatar(d.avatar);
          else setAvatar(null);
        })
        .catch(() => {});
    };
    const handleLogout = () => {
      setLoggedIn(false);
      setUserName("");
      setAvatar(null);
    };
    window.addEventListener("avatar-changed", handleAvatarChange);
    window.addEventListener("user-logout", handleLogout);
    return () => {
      window.removeEventListener("avatar-changed", handleAvatarChange);
      window.removeEventListener("user-logout", handleLogout);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (routeKey) {
      setIsOpen(false);
    }
  }, [routeKey]);

  const initials = userName
    ? userName
        .split(" ")
        .map((w: string) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : null;

  return (
    <>
      <button
        type="button"
        onClick={openMobileMenu}
        aria-label="Open mobile menu"
        className="flex h-11 w-11 items-center justify-center text-brand-grey transition-colors hover:text-brand-gold md:hidden outline-none"
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <Bars3Icon className="h-5 w-5" />
      </button>
      <Transition show={isOpen}>
        <Dialog onClose={closeMobileMenu} className="relative z-50">
          {/* Backdrop */}
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
          </Transition.Child>

          <Transition.Child
            as={Fragment}
            enter="transition-all ease-out duration-300"
            enterFrom="translate-x-full"
            enterTo="translate-x-0"
            leave="transition-all ease-in duration-200"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-full"
          >
            <Dialog.Panel className="fixed bottom-0 right-0 top-0 flex h-full w-[85vw] max-w-sm flex-col bg-[#0d0d0d]">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5">
                <div style={{
                  marginLeft: logoAlign === "extra-left" ? "-8px" : logoAlign === "right" || logoAlign === "extra-right" ? "auto" : undefined,
                }}>
                  <LogoSquare size="sm" />
                </div>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-brand-grey/60 transition-colors hover:text-brand-gold"
                  onClick={closeMobileMenu}
                  aria-label="Close mobile menu"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-8">

                {/* Account */}
                <Link
                  href={loggedIn ? "/profile" : "/login"}
                  onClick={closeMobileMenu}
                  className="mb-8 flex items-center gap-3.5"
                >
                  {avatar ? (
                    <div className="relative h-11 w-11 flex-none overflow-hidden rounded-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={avatar} alt="Profile" width={44} height={44} className="absolute inset-0 h-full w-full scale-[1.02] object-cover" />
                    </div>
                  ) : loggedIn && initials ? (
                    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-dark-gold/20 text-sm font-bold text-brand-gold">
                      {initials}
                    </span>
                  ) : (
                    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-brand-dark-gold/30 bg-brand-dark-gold/10">
                      <span className="flex items-center justify-center text-xl leading-none opacity-40" aria-hidden="true">🔱</span>
                    </span>
                  )}
                  <div className="min-w-0">
                    {loggedIn ? (
                      <>
                        {tierLabel && (
                          <p className={`tier-grad-${tierLabel.toLowerCase()} w-fit bg-clip-text text-[10px] uppercase tracking-[0.18em] text-transparent`}>
                            {tierLabel}
                          </p>
                        )}
                        <p className="truncate text-sm font-medium text-white">{userName}</p>
                        <p className="text-xs uppercase tracking-widest text-brand-dark-gold/70">view profile</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-brand-pale-gold">sign in</p>
                        <p className="text-xs uppercase tracking-widest text-brand-dark-gold/70">or create account</p>
                      </>
                    )}
                  </div>
                </Link>

                {/* Primary nav */}
                {menu.length > 0 && (
                  <nav className="mb-8">
                    <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-brand-dark-gold/50">Menu</p>
                    <ul className="flex flex-col gap-1">
                      {menu.map((item: Menu) => (
                        <li key={item.title}>
                          <Link
                            href={item.path}
                            prefetch={true}
                            onClick={closeMobileMenu}
                            className="block py-2.5 text-2xl font-light uppercase tracking-widest text-brand-pale-gold/90 transition-colors hover:text-brand-gold"
                          >
                            {item.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}

                {/* Shop / Categories */}
                <nav className="mb-8">
                  <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-brand-dark-gold/50">Shop</p>
                  <ul className="flex flex-col gap-1">
                    {categoryLinks.map((item) => (
                      <li key={item.title}>
                        {item.comingSoon ? (
                          <span className="flex items-center gap-2.5 py-2.5">
                            <span className="text-2xl font-light uppercase tracking-widest text-brand-grey/25">
                              {item.title}
                            </span>
                            <span className="rounded-sm bg-brand-dark-gold/15 px-1.5 py-0.5 text-[9px] uppercase tracking-widest text-brand-dark-gold/50">
                              soon
                            </span>
                          </span>
                        ) : (
                          <>
                            <Link
                              href={item.path}
                              onClick={closeMobileMenu}
                              className="block py-2.5 text-2xl font-light uppercase tracking-widest text-brand-pale-gold/90 transition-colors hover:text-brand-gold"
                            >
                              {item.title}
                            </Link>
                            {item.subcategories && (
                              <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 pl-0.5">
                                {item.subcategories.map((sub) => (
                                  <li key={sub.title}>
                                    <Link
                                      href={sub.path}
                                      onClick={closeMobileMenu}
                                      className="text-xs uppercase tracking-widest text-brand-dark-gold/60 transition-colors hover:text-brand-gold"
                                    >
                                      {sub.title}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>

                {/* Socials */}
                <div className="mt-auto flex items-center gap-5 pt-4">
                  <a
                    href="https://www.instagram.com/atheles.co/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="text-brand-grey/40 transition-colors hover:text-brand-gold"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="5" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                  <a
                    href="https://www.tiktok.com/@atheles.co"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    className="text-brand-grey/40 transition-colors hover:text-brand-gold"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.12a8.16 8.16 0 0 0 4.83 1.55V7.22a4.85 4.85 0 0 1-1.06-.53z" />
                    </svg>
                  </a>
                </div>
              </div>
            </Dialog.Panel>
          </Transition.Child>
        </Dialog>
      </Transition>
    </>
  );
}

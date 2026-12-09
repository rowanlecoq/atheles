"use client";

import { Dialog, Transition } from "@headlessui/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";

import {
  Bars3Icon,
  ChevronDownIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import LogoSquare from "components/logo-square";
import { fetchSession } from "lib/session-cache";
import type { Menu } from "lib/shopify/types";


type CategoryLink = {
  title: string;
  path: string;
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
  },
  {
    title: "accessories",
    path: "/search/accessories",
  },
];

function CategoryItem({
  item,
  onNavigate,
  isLast,
}: {
  item: CategoryLink;
  onNavigate: () => void;
  isLast?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasSubs = item.subcategories && item.subcategories.length > 0;

  return (
    <li className={isLast ? "" : "border-b border-brand-dark-gold/10"}>
      <div className="flex items-center">
        <Link
          href={item.path}
          onClick={onNavigate}
          className="tap-target flex min-h-[52px] flex-1 items-center py-4 text-xl uppercase tracking-[0.12em] text-brand-grey transition-colors hover:text-brand-gold"
        >
          {item.title}
        </Link>
        {hasSubs && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex h-11 w-11 items-center justify-center text-brand-dark-gold transition-colors hover:text-brand-gold"
            aria-label={
              expanded ? "Collapse subcategories" : "Expand subcategories"
            }
          >
            <ChevronDownIcon
              className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>
      {hasSubs && (
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            expanded ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <ul className="pb-2 pl-4">
            {item.subcategories!.map((sub) => (
              <li key={sub.title}>
                <Link
                  href={sub.path}
                  onClick={onNavigate}
                  className="tap-target flex min-h-[44px] items-center py-2 text-sm uppercase tracking-[0.12em] text-brand-dark-gold transition-colors hover:text-brand-gold"
                >
                  {sub.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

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
          <Transition.Child
            as={Fragment}
            enter="transition-all ease-in-out duration-300"
            enterFrom="translate-x-[-100%]"
            enterTo="translate-x-0"
            leave="transition-all ease-in-out duration-200"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-[-100%]"
          >
            <Dialog.Panel className="fixed bottom-0 left-0 right-0 top-0 flex h-full w-full flex-col overflow-y-auto bg-brand-dark pb-6">
              <div className="p-4 pb-0">
                <div className="mb-6 flex items-center justify-between">
                  <div style={{
                    marginLeft: logoAlign === "extra-left" ? "-16px" : logoAlign === "right" || logoAlign === "extra-right" ? "auto" : undefined,
                    marginRight: logoAlign === "extra-right" ? "-16px" : undefined,
                  }}>
                    <LogoSquare size="sm" />
                  </div>
                  <button
                    type="button"
                    className="flex h-11 w-11 items-center justify-center text-brand-grey transition-colors hover:text-brand-gold"
                    onClick={closeMobileMenu}
                    aria-label="Close mobile menu"
                  >
                    <XMarkIcon className="h-6" />
                  </button>
                </div>

                {/* Account at top */}
                <div className="mb-3 border-b border-brand-dark-gold/20 pb-3">
                  <Link
                    href={loggedIn ? "/profile" : "/login"}
                    onClick={closeMobileMenu}
                    className="tap-target flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-brand-dark-gold/10"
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
                    <div>
                      {loggedIn ? (
                        <>
                          {tierLabel && (
                            <p className={`tier-grad-${tierLabel.toLowerCase()} w-fit bg-clip-text text-[10px] uppercase tracking-[0.18em] text-transparent`}>
                              {tierLabel}
                            </p>
                          )}
                          <p className="text-base font-medium text-white">
                            {userName}
                          </p>
                          <p className="text-xs uppercase tracking-wider text-brand-dark-gold">
                            view profile
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-base font-medium text-brand-pale-gold">
                            sign in
                          </p>
                          <p className="text-xs uppercase tracking-wider text-brand-dark-gold">
                            or create account
                          </p>
                        </>
                      )}
                    </div>
                  </Link>
                </div>

                {/* Unified nav list — Shopify menu items + categories together */}
                <ul className="flex w-full flex-col">
                  {menu.map((item: Menu, idx: number) => (
                    <li className={idx < menu.length - 1 ? "border-b border-brand-dark-gold/10" : ""} key={item.title}>
                      <Link
                        href={item.path}
                        prefetch={true}
                        onClick={closeMobileMenu}
                        className="tap-target flex min-h-[52px] items-center py-4 text-xl uppercase tracking-[0.12em] text-brand-pale-gold transition-colors hover:text-brand-gold"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                  <li aria-hidden="true" className="py-2">
                    <div className="h-px w-full bg-brand-dark-gold/20" />
                  </li>
                  {categoryLinks.map((item, idx, arr) => (
                    <CategoryItem
                      key={item.title}
                      item={item}
                      onNavigate={closeMobileMenu}
                      isLast={idx === arr.length - 1}
                    />
                  ))}
                </ul>
              </div>

              {/* Socials */}
              <div className="px-4 pb-4 pt-3">
                <div className="border-t border-brand-dark-gold/20 pt-3">
                  <a href="https://www.tiktok.com/@atheles.co" target="_blank" rel="noopener noreferrer" className="tap-target flex min-h-[44px] items-center gap-3 py-2 text-sm tracking-wider text-brand-grey transition-colors hover:text-brand-gold">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.12a8.16 8.16 0 0 0 4.83 1.55V7.22a4.85 4.85 0 0 1-1.06-.53z" />
                    </svg>
                    @ATHELES.CO
                  </a>
                  <a href="https://www.instagram.com/atheles.co/" target="_blank" rel="noopener noreferrer" className="tap-target flex min-h-[44px] items-center gap-3 py-2 text-sm tracking-wider text-brand-grey transition-colors hover:text-brand-gold">
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="5" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                    @ATHELES.CO
                  </a>
                  <a href="https://www.linkedin.com/company/atheles" target="_blank" rel="noopener noreferrer" className="tap-target flex min-h-[44px] items-center gap-3 py-2 text-sm tracking-wider text-brand-grey transition-colors hover:text-brand-gold">
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect x="2" y="9" width="4" height="12" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                    linkedin
                  </a>
                  <a href="https://discord.com/invite/MQCvChqPzN" target="_blank" rel="noopener noreferrer" className="tap-target flex min-h-[44px] items-center gap-3 py-2 text-sm tracking-wider text-brand-grey transition-colors hover:text-brand-gold">
                    <svg viewBox="-1 -1 26 26" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026c.462-.62.874-1.275 1.226-1.963a.075.075 0 0 0-.041-.104 13.201 13.201 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.245.195.372.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.03z" />
                      <path d="M8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38z" />
                      <path d="M15.98 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z" />
                    </svg>
                    discord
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

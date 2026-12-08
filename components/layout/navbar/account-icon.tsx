"use client";

import { fetchSession, invalidateSessionCache } from "lib/session-cache";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export function AccountIcon() {
  // Read cookie synchronously so href is correct on first render — avoids
  // the "must click 3-4 times" bug caused by href flipping from /login to /profile after hydration
  const [loggedIn, setLoggedIn] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      if (!document.cookie.includes("atheles-logged-in=1")) return false;
      const cached = localStorage.getItem("atheles-session");
      return !!cached;
    } catch {
      return false;
    }
  });
  const [initials, setInitials] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const cached = localStorage.getItem("atheles-session");
      if (cached) {
        const u = JSON.parse(cached);
        const n = u.name || u.email || "A";
        return n.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
      }
    } catch {}
    return null;
  });
  const [avatar, setAvatar] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const cached = localStorage.getItem("atheles-session");
      if (cached) {
        const u = JSON.parse(cached);
        const key = `atheles-avatar-${u.email}`;
        return localStorage.getItem(key);
      }
    } catch {}
    return null;
  });
  const pathname = usePathname();

  // Keep avatar in sync after login/profile changes
  const refreshSession = useCallback(() => {
    fetchSession()
      .then((data) => {
        if ((data as { user?: unknown } | null)?.user) {
          const user = (data as { user: Record<string, string> }).user;
          setLoggedIn(true);
          const name = user.name || user.email || "A";
          setInitials(
            name
              .split(" ")
              .map((w: string) => w[0])
              .join("")
              .toUpperCase()
              .slice(0, 2),
          );
          // Per-user avatar cache for instant display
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
              } else {
                setAvatar(null);
                try { localStorage.removeItem(avatarKey); } catch {}
              }
            })
            .catch(() => {});
        } else {
          setLoggedIn(false);
          setInitials(null);
          setAvatar(null);
        }
      })
      .catch(() => {
        setLoggedIn(false);
        setInitials(null);
        setAvatar(null);
      });
  }, []);

  useEffect(() => {
    refreshSession();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for avatar changes from the profile page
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

    window.addEventListener("avatar-changed", handleAvatarChange);
    const handleLogout = () => {
      setLoggedIn(false);
      setInitials(null);
      setAvatar(null);
    };
    window.addEventListener("user-logout", handleLogout);
    return () => {
      window.removeEventListener("avatar-changed", handleAvatarChange);
      window.removeEventListener("user-logout", handleLogout);
    };
  }, []);

  return (
    <Link
      href={loggedIn ? "/profile" : "/login"}
      className="hidden h-11 w-11 items-center justify-center text-brand-grey transition-colors hover:text-brand-gold md:flex"
      aria-label="Account"
    >
      {loggedIn && avatar ? (
        <div className="relative h-9 w-9 overflow-hidden rounded-full transition-transform duration-200 hover:scale-110">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={avatar} alt="Profile" width={36} height={36} className="absolute inset-0 h-full w-full scale-[1.02] object-cover" />
        </div>
      ) : loggedIn && initials ? (
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-dark-gold/20 text-xs font-bold text-brand-gold transition-transform duration-200 hover:scale-110">
          {initials}
        </span>
      ) : (
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-dark-gold/30 bg-brand-dark-gold/10 transition-transform duration-200 hover:scale-110">
          <span className="flex items-center justify-center text-lg leading-none opacity-40" aria-hidden="true">🔱</span>
        </span>
      )}
    </Link>
  );
}

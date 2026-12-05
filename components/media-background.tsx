"use client";

import { useEffect, useRef, useState } from "react";

export const MEDIA_BG_KEY = "atheles-bg-media";

export function MediaBackground() {
  const [url, setUrl] = useState<string | null>(null);
  const [isVideo, setIsVideo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem(MEDIA_BG_KEY);
        if (!raw) { setUrl(null); return; }
        const { url: u } = JSON.parse(raw) as { url?: string };
        if (!u) { setUrl(null); return; }
        setIsVideo(/\.(mp4|webm|mov|ogv|ogg)(\?.*)?$/i.test(u));
        setUrl(u);
      } catch { setUrl(null); }
    };
    read();
    window.addEventListener("atheles-media-change", read);
    return () => window.removeEventListener("atheles-media-change", read);
  }, []);

  useEffect(() => {
    if (videoRef.current && url && isVideo) {
      videoRef.current.src = url;
      videoRef.current.play().catch(() => {});
    }
  }, [url, isVideo]);

  if (!url) return null;

  if (isVideo) {
    return (
      <video
        ref={videoRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover"
        style={{ zIndex: -1 }}
        autoPlay
        loop
        muted
        playsInline
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{
        zIndex: -1,
        backgroundImage: `url(${url})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    />
  );
}

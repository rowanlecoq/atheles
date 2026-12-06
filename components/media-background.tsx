"use client";

import { useEffect, useRef } from "react";

interface Props {
  defaultMediaUrl?: string;
}

export function MediaBackground({ defaultMediaUrl }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const url = defaultMediaUrl ?? null;
  const isVideo = url ? /\.(mp4|webm|mov|ogv|ogg)(\?.*)?$/i.test(url) : false;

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

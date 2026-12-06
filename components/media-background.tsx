"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaConfig } from "lib/media-config";
import { isVideoUrl } from "lib/media-config";

export type { MediaConfig };

interface Props {
  config: MediaConfig | null;
}

export function MediaBackground({ config: serverConfig }: Props) {
  const [config, setConfig] = useState<MediaConfig | null>(serverConfig);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [leavingIdx, setLeavingIdx] = useState<number | null>(null);
  const leavingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Live update from admin without page reload
  useEffect(() => {
    const handler = (e: Event) => {
      setConfig((e as CustomEvent<MediaConfig>).detail);
      setCurrentIdx(0);
      setLeavingIdx(null);
    };
    window.addEventListener("atheles-media-config-change", handler);
    return () => window.removeEventListener("atheles-media-config-change", handler);
  }, []);

  const items = config?.items ?? [];
  const crossfade = config?.transition !== "none";
  const intervalMs = Math.max(1, config?.interval ?? 5) * 1000;

  // Reset index when item list changes
  useEffect(() => {
    setCurrentIdx(0);
    setLeavingIdx(null);
  }, [items.map(i => i.id).join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (items.length <= 1) return;
    const id = setInterval(() => {
      setCurrentIdx(prev => {
        const next = (prev + 1) % items.length;
        if (crossfade) {
          setLeavingIdx(prev);
          if (leavingTimer.current) clearTimeout(leavingTimer.current);
          leavingTimer.current = setTimeout(() => setLeavingIdx(null), 1300);
        }
        return next;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [items.length, intervalMs, crossfade]);

  if (!config || items.length === 0) return null;

  const filter = config.bw ? "grayscale(1)" : undefined;
  const opacity = config.opacity / 100;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: -1, filter, opacity }}
    >
      {items.map((item, idx) => {
        const isActive = idx === currentIdx;
        const isLeaving = idx === leavingIdx;
        if (!isActive && !isLeaving) return null;

        const layerStyle: React.CSSProperties = {
          position: "absolute",
          inset: 0,
          opacity: isLeaving ? 0 : 1,
          transition: isLeaving ? "opacity 1.3s ease" : crossfade ? "opacity 0.4s ease" : "none",
          zIndex: isLeaving ? 1 : 0,
        };

        if (isVideoUrl(item.url)) {
          return (
            <video
              key={item.id}
              src={item.url}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
              style={layerStyle}
            />
          );
        }
        return (
          <div
            key={item.id}
            style={{
              ...layerStyle,
              backgroundImage: `url(${JSON.stringify(item.url)})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        );
      })}
    </div>
  );
}

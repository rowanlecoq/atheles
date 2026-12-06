export interface MediaItem {
  id: string;
  url: string;
  filename: string;
}

export interface MediaConfig {
  items: MediaItem[];
  bw: boolean;
  opacity: number; // 0–100
  transition: "crossfade" | "none";
  interval: number; // seconds
}

export const DEFAULT_MEDIA_CONFIG: MediaConfig = {
  items: [],
  bw: false,
  opacity: 100,
  transition: "crossfade",
  interval: 5,
};

export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|ogv|ogg)(\?.*)?$/i.test(url);
}

export function makeItemId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

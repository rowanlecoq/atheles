"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "lib/hooks/use-reduced-motion";

type ParticleShape = "circle" | "star" | "heart" | "snow" | "rain" | "petal";

type Particle = {
  x: number; y: number;
  vx: number; vy: number;
  r: number;
  alpha: number; targetAlpha: number; fadeSpeed: number;
  color: [number, number, number];
  shape: ParticleShape;
  rotation: number; rotSpeed: number;
  phase: number;
  len: number;
  swayAmp: number;
  swayFreq: number;
};

// Natural, rich palettes — no neons
const THEMES = {
  gold: {
    count: 90, shape: "star" as ParticleShape,
    colors: [[204,177,115],[222,198,138],[182,155,88],[215,190,128],[198,170,105],[188,158,92]] as [number,number,number][],
    minR: 1.0, maxR: 4.5, minAlpha: 0.08, maxAlpha: 0.60, speed: 0.22, gravY: 0,
  },
  water: {
    count: 80, shape: "circle" as ParticleShape,
    colors: [[38,138,210],[58,162,228],[28,118,192],[78,182,238],[48,152,218],[35,128,200]] as [number,number,number][],
    minR: 0.8, maxR: 4.0, minAlpha: 0.08, maxAlpha: 0.52, speed: 0.38, gravY: -0.08,
  },
  tropical: {
    count: 65, shape: "circle" as ParticleShape,
    colors: [[0,205,185],[255,110,75],[215,172,18],[0,185,170],[240,118,62],[255,195,55]] as [number,number,number][],
    minR: 0.6, maxR: 2.2, minAlpha: 0.06, maxAlpha: 0.35, speed: 0.45, gravY: 0,
  },
  midnight: {
    count: 110, shape: "star" as ParticleShape,
    colors: [[118,68,208],[98,58,188],[148,98,228],[88,48,178],[138,88,218],[108,62,198]] as [number,number,number][],
    minR: 0.6, maxR: 4.5, minAlpha: 0.06, maxAlpha: 0.70, speed: 0.12, gravY: 0,
  },
  sunset: {
    count: 80, shape: "star" as ParticleShape,
    colors: [[208,68,128],[228,98,38],[182,48,198],[242,148,58],[198,58,158],[232,108,78]] as [number,number,number][],
    minR: 0.9, maxR: 4.5, minAlpha: 0.06, maxAlpha: 0.58, speed: 0.25, gravY: 0,
  },
  snow: {
    count: 72, shape: "snow" as ParticleShape,
    colors: [[255,255,255],[222,238,255],[195,218,255],[238,250,255]] as [number,number,number][],
    minR: 1.2, maxR: 5.5, minAlpha: 0.22, maxAlpha: 0.75, speed: 0.10, gravY: 0.60,
  },
  hearts: {
    count: 48, shape: "heart" as ParticleShape,
    colors: [[208,68,108],[228,88,128],[198,52,98],[242,118,152],[212,72,118],[235,98,142]] as [number,number,number][],
    minR: 3.5, maxR: 10.0, minAlpha: 0.20, maxAlpha: 0.78, speed: 0.10, gravY: -0.65,
  },
  rain: {
    count: 120, shape: "rain" as ParticleShape,
    colors: [[68,108,168],[82,128,182],[58,98,158],[98,142,192],[75,118,175]] as [number,number,number][],
    minR: 0.4, maxR: 1.0, minAlpha: 0.18, maxAlpha: 0.62, speed: 0.0, gravY: 11,
  },
  rainbow: {
    count: 90, shape: "circle" as ParticleShape,
    colors: [[218,68,68],[218,142,18],[208,208,0],[38,182,58],[18,138,208],[128,58,208],[212,58,172]] as [number,number,number][],
    minR: 2.0, maxR: 5.5, minAlpha: 0.10, maxAlpha: 0.62, speed: 0.42, gravY: 0,
  },
  halloween: {
    count: 70, shape: "circle" as ParticleShape,
    colors: [[160,30,240],[110,0,190],[185,60,255],[255,120,0],[220,80,10],[255,165,30]] as [number,number,number][],
    minR: 2.0, maxR: 10.0, minAlpha: 0.02, maxAlpha: 0.18, speed: 0.06, gravY: -0.12,
  },
  stpatricks: {
    count: 75, shape: "circle" as ParticleShape,
    colors: [[18,138,52],[32,162,68],[12,118,42],[48,182,78],[25,152,60]] as [number,number,number][],
    minR: 1.0, maxR: 4.2, minAlpha: 0.06, maxAlpha: 0.56, speed: 0.25, gravY: 0,
  },
  blackfriday: {
    count: 100, shape: "star" as ParticleShape,
    colors: [[12,12,15],[45,47,52],[90,95,105],[155,160,168],[215,220,225]] as [number,number,number][],
    minR: 0.5, maxR: 3.5, minAlpha: 0.04, maxAlpha: 0.52, speed: 0.20, gravY: -0.04,
  },
} as const;

type ThemeKey = keyof typeof THEMES;

type RLayer = readonly [number,number,number,number,number,number,number,number,number];
type LStop  = readonly [number,number,number,number,number];

// Soft ambient glows — alpha max 0.22, NOT solid blobs
const MOBILE_BG: Record<ThemeKey, { base: string; radial: RLayer[]; linear?: LStop[]; sky?: LStop[] }> = {
  gold: { base: "#0a0806", radial: [
    [0.50, 0.70, 1.40, 0.90, 204,177,115, 0.20, 0.45],
    [0.50, 0.44, 0.88, 0.72, 222,198,138, 0.17, 0.42],
    [0.25, 0.25, 0.68, 0.56, 215,190,128, 0.14, 0.40],
    [0.75, 0.60, 0.56, 0.60, 188,158, 92, 0.15, 0.42],
    [0.50, 0.92, 1.08, 0.40, 178,148, 80, 0.12, 0.38],
  ]},
  water: { base: "#020a10", radial: [
    [0.50, 1.22, 1.00, 0.40,  20,100,200, 0.14, 0.48],
    [0.50, 0.70, 0.65, 0.50,   0,160,200, 0.16, 0.55],
    [0.50, 0.50, 0.55, 0.55,  40,210,240, 0.18, 0.55],
    [0.70, 0.65, 0.60, 0.70,  20,100,200, 0.26, 0.60],
    [0.50, 0.35, 0.70, 0.60,  30,180,220, 0.30, 0.60],
  ]},
  tropical: { base: "#01101a", radial: [
    [0.50, 0.92, 1.22, 0.54, 252,185, 45, 0.19, 0.44],
    [0.82, 0.70, 0.74, 0.56,   0,210,190, 0.18, 0.42],
    [0.50, 0.44, 0.70, 0.70, 255,110, 65, 0.16, 0.42],
    [0.44, 0.17, 0.70, 0.74, 252,185, 40, 0.17, 0.42],
    [0.17, 0.62, 0.84, 0.70,   0,195,178, 0.18, 0.42],
    [0.76, 0.86, 0.66, 0.54, 255,130, 50, 0.15, 0.40],
  ]},
  midnight: { base: "#060218", radial: [
    [0.12, 0.10, 0.65, 0.58,  78,  8,228, 0.19, 0.44],
    [0.42, 0.22, 0.72, 0.65, 118, 18,252, 0.17, 0.44],
    [0.75, 0.44, 0.78, 0.70,   8, 38,228, 0.18, 0.44],
    [0.85, 0.76, 0.62, 0.60,  88,  8,238, 0.16, 0.42],
    [0.17, 0.72, 0.64, 0.60,  38,  0,208, 0.15, 0.42],
    [0.50, 0.36, 0.70, 0.62, 138, 28,252, 0.15, 0.42],
    [0.60, 0.88, 0.58, 0.52,  68,  4,218, 0.14, 0.40],
  ]},
  sunset: { base: "#120010", sky: [
    [ 20,  0, 42, 1.0, 0.00],
    [ 68, 15, 50, 1.0, 0.32],
    [112, 32, 18, 1.0, 0.64],
    [158, 50,  4, 1.0, 1.00],
  ], radial: [
    [0.50, 1.18, 1.12, 0.42, 252,138,  8, 0.28, 0.44],
    [0.15, 0.08, 0.58, 0.54, 158, 38,242, 0.20, 0.42],
    [0.85, 0.22, 0.68, 0.58, 252, 68,152, 0.22, 0.42],
    [0.12, 0.50, 0.62, 0.58, 228, 28,128, 0.18, 0.40],
    [0.85, 0.66, 0.58, 0.58, 252, 88,162, 0.18, 0.40],
    [0.50, 0.50, 1.02, 0.30, 252,108, 12, 0.24, 0.40],
  ]},
  snow: { base: "#040c26", radial: [
    [0.50, 1.18, 1.10, 0.44,  28, 78,208, 0.17, 0.44],
    [0.50, 0.50, 0.80, 0.70,  48,112,238, 0.19, 0.44],
    [0.17, 0.26, 0.65, 0.60,  68,138,252, 0.17, 0.42],
    [0.83, 0.36, 0.65, 0.65,  38, 92,228, 0.16, 0.42],
    [0.50, 0.12, 0.70, 0.56,  82,152,252, 0.14, 0.40],
  ]},
  hearts: { base: "#180810", radial: [
    [0.50, 0.92, 1.05, 0.44, 238, 12, 82, 0.19, 0.44],
    [0.50, 0.46, 0.75, 0.68, 252, 48,112, 0.22, 0.44],
    [0.17, 0.30, 0.65, 0.60, 252, 72,132, 0.19, 0.42],
    [0.83, 0.52, 0.60, 0.65, 238, 25, 98, 0.20, 0.42],
    [0.50, 0.14, 0.72, 0.58, 252, 52,122, 0.17, 0.40],
  ]},
  rain: { base: "#04081a", radial: [
    [0.50, 1.15, 1.00, 0.42,  38, 82,182, 0.17, 0.44],
    [0.50, 0.50, 0.78, 0.65,  52,102,208, 0.18, 0.44],
    [0.22, 0.30, 0.60, 0.58,  62,115,218, 0.16, 0.42],
    [0.78, 0.42, 0.58, 0.62,  45, 92,202, 0.16, 0.42],
    [0.50, 0.08, 0.65, 0.52,  72,128,228, 0.14, 0.40],
  ]},
  rainbow: { base: "#0a0115", radial: [
    [0.12, 0.26, 0.56, 0.56, 252, 52, 52, 0.18, 0.44],
    [0.34, 0.18, 0.56, 0.56, 252,162, 12, 0.17, 0.42],
    [0.57, 0.24, 0.56, 0.56,  38,215, 58, 0.17, 0.42],
    [0.80, 0.36, 0.56, 0.60,  15,158,252, 0.18, 0.44],
    [0.62, 0.62, 0.56, 0.60, 145, 55,252, 0.18, 0.44],
    [0.26, 0.68, 0.56, 0.58, 252, 52,182, 0.17, 0.42],
    [0.50, 0.42, 0.80, 0.78, 152, 48,252, 0.14, 0.44],
  ]},
  halloween: { base: "#0a0218", radial: [
    [0.50, 0.90, 1.10, 0.52, 100,  0,210, 0.20, 0.44],
    [0.50, 0.46, 0.80, 0.70, 150, 20,255, 0.18, 0.42],
    [0.20, 0.30, 0.65, 0.60,  80,  0,180, 0.17, 0.40],
    [0.80, 0.55, 0.62, 0.65, 130,  0,220, 0.18, 0.42],
    [0.50, 0.15, 0.72, 0.58,  70,  0,160, 0.16, 0.40],
    [0.35, 0.72, 0.60, 0.60, 110,  0,195, 0.15, 0.40],
  ]},
  stpatricks: { base: "#021402", radial: [
    [0.50, 0.65, 1.20, 0.80,   4,142, 38, 0.20, 0.44],
    [0.50, 0.42, 0.80, 0.68,  22,182, 58, 0.22, 0.44],
    [0.26, 0.26, 0.60, 0.56,  52,202, 78, 0.17, 0.42],
    [0.74, 0.60, 0.56, 0.58, 162,152,  0, 0.16, 0.42],
    [0.17, 0.72, 0.65, 0.58,   0,122, 28, 0.18, 0.42],
  ]},
  blackfriday: { base: "#040404", radial: [] },
};

const LIGHT_BG: Record<ThemeKey, { base: string; radial: RLayer[]; linear?: LStop[]; sky?: LStop[] }> = {
  gold: { base: "#120e08", radial: [
    [0.50, 0.70, 1.40, 0.90, 204,177,115, 0.24, 0.45],
    [0.50, 0.44, 0.88, 0.72, 222,198,138, 0.21, 0.42],
    [0.25, 0.25, 0.68, 0.56, 215,190,128, 0.18, 0.40],
    [0.75, 0.60, 0.56, 0.60, 188,158, 92, 0.19, 0.42],
  ]},
  water: { base: "#081e30", radial: [
    [0.50, 1.22, 1.00, 0.40,  20,100,200, 0.22, 0.48],
    [0.50, 0.70, 0.65, 0.50,   0,160,200, 0.26, 0.55],
    [0.50, 0.50, 0.55, 0.55,  40,210,240, 0.28, 0.55],
    [0.70, 0.65, 0.60, 0.70,  20,100,200, 0.42, 0.60],
    [0.50, 0.35, 0.70, 0.60,  30,180,220, 0.48, 0.60],
  ]},
  tropical: { base: "#021420", radial: [
    [0.50, 0.90, 1.20, 0.54, 252,190, 50, 0.22, 0.44],
    [0.80, 0.68, 0.74, 0.56,   0,215,195, 0.22, 0.42],
    [0.50, 0.44, 0.70, 0.70, 255,115, 70, 0.19, 0.42],
    [0.44, 0.17, 0.70, 0.74, 252,190, 42, 0.22, 0.42],
    [0.17, 0.60, 0.84, 0.70,   0,200,182, 0.24, 0.42],
    [0.74, 0.84, 0.66, 0.54, 255,135, 55, 0.18, 0.40],
  ]},
  midnight: { base: "#0e0828", radial: [
    [0.12, 0.10, 0.63, 0.56,  68, 14,212, 0.22, 0.44],
    [0.42, 0.24, 0.70, 0.65, 108, 24,242, 0.20, 0.44],
    [0.73, 0.44, 0.74, 0.70,   8, 46,218, 0.22, 0.44],
    [0.83, 0.74, 0.60, 0.60,  83, 14,225, 0.19, 0.42],
    [0.19, 0.70, 0.62, 0.58,  36,  3,192, 0.18, 0.42],
    [0.50, 0.38, 0.68, 0.62, 123, 33,247, 0.17, 0.42],
    [0.60, 0.86, 0.56, 0.52,  63,  9,208, 0.16, 0.40],
  ]},
  sunset: { base: "#1c0812", sky: [
    [ 24,  2, 48, 1.0, 0.00],
    [ 74, 18, 54, 1.0, 0.32],
    [118, 36, 20, 1.0, 0.64],
    [164, 54,  6, 1.0, 1.00],
  ], radial: [
    [0.50, 1.18, 1.12, 0.42, 252,139, 16, 0.30, 0.44],
    [0.15, 0.08, 0.58, 0.54, 152, 43,238, 0.22, 0.42],
    [0.85, 0.22, 0.68, 0.58, 252, 73,152, 0.24, 0.42],
    [0.12, 0.50, 0.62, 0.58, 226, 30,122, 0.20, 0.40],
    [0.85, 0.66, 0.58, 0.58, 252, 95,162, 0.20, 0.40],
    [0.50, 0.50, 1.02, 0.30, 252,112, 18, 0.26, 0.40],
  ]},
  snow: { base: "#0c1c36", radial: [
    [0.50, 1.18, 1.10, 0.44,  36, 86,205, 0.21, 0.44],
    [0.50, 0.50, 0.78, 0.68,  52,116,232, 0.24, 0.44],
    [0.17, 0.26, 0.63, 0.58,  70,140,248, 0.21, 0.42],
    [0.83, 0.36, 0.63, 0.63,  44, 95,225, 0.19, 0.42],
    [0.50, 0.12, 0.68, 0.54,  85,155,252, 0.17, 0.40],
  ]},
  hearts: { base: "#200010", radial: [
    [0.50, 0.90, 1.05, 0.44, 238, 12, 82, 0.23, 0.44],
    [0.50, 0.46, 0.75, 0.68, 252, 50,110, 0.26, 0.44],
    [0.17, 0.30, 0.65, 0.60, 252, 76,130, 0.22, 0.42],
    [0.83, 0.52, 0.60, 0.65, 238, 28, 96, 0.24, 0.42],
    [0.50, 0.14, 0.72, 0.58, 252, 55,120, 0.20, 0.40],
  ]},
  rain: { base: "#080f1e", radial: [
    [0.50, 1.15, 0.98, 0.42,  43, 85,182, 0.21, 0.44],
    [0.50, 0.50, 0.76, 0.63,  56,105,205, 0.22, 0.44],
    [0.22, 0.30, 0.58, 0.56,  65,116,215, 0.19, 0.42],
    [0.78, 0.42, 0.56, 0.60,  50, 94,198, 0.19, 0.42],
    [0.50, 0.08, 0.63, 0.50,  76,130,225, 0.17, 0.40],
  ]},
  rainbow: { base: "#100418", radial: [
    [0.12, 0.26, 0.56, 0.56, 252, 52, 52, 0.22, 0.44],
    [0.34, 0.18, 0.56, 0.56, 252,162, 12, 0.21, 0.42],
    [0.57, 0.24, 0.56, 0.56,  38,215, 58, 0.21, 0.42],
    [0.80, 0.36, 0.56, 0.60,  15,158,252, 0.22, 0.44],
    [0.62, 0.62, 0.56, 0.60, 145, 55,252, 0.22, 0.44],
    [0.26, 0.68, 0.56, 0.58, 252, 52,182, 0.21, 0.42],
    [0.50, 0.42, 0.80, 0.78, 152, 48,252, 0.17, 0.44],
  ]},
  halloween: { base: "#0c0320", radial: [
    [0.50, 0.90, 1.10, 0.52, 110,  0,220, 0.23, 0.44],
    [0.50, 0.46, 0.80, 0.70, 160, 25,255, 0.21, 0.42],
    [0.20, 0.30, 0.65, 0.60,  85,  0,185, 0.19, 0.40],
    [0.80, 0.55, 0.62, 0.65, 135,  0,225, 0.22, 0.42],
    [0.50, 0.15, 0.72, 0.58,  75,  0,165, 0.18, 0.40],
    [0.35, 0.72, 0.60, 0.60, 115,  0,200, 0.18, 0.40],
  ]},
  stpatricks: { base: "#061606", radial: [
    [0.50, 0.65, 1.20, 0.80,   4,142, 38, 0.24, 0.44],
    [0.50, 0.42, 0.80, 0.68,  22,182, 58, 0.26, 0.44],
    [0.26, 0.26, 0.60, 0.56,  52,202, 78, 0.21, 0.42],
    [0.74, 0.60, 0.56, 0.58, 162,152,  0, 0.19, 0.42],
    [0.17, 0.72, 0.65, 0.58,   0,122, 28, 0.21, 0.42],
  ]},
  blackfriday: { base: "#050505", radial: [] },
};

// Seasonal themes render particles only — no solid base fill or radial blobs.
// The site's CSS dark background shows through the transparent canvas.
const SEASONAL_THEMES: Partial<Record<ThemeKey, true>> = {
  snow: true, hearts: true, halloween: true,
  stpatricks: true, blackfriday: true, rain: true, rainbow: true,
};

function getLightModeBase(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--color-brand-dark").trim() || "";
}

function drawGradientBg(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, lightMode: boolean) {
  const T = lightMode ? LIGHT_BG[theme] : MOBILE_BG[theme];
  const base = lightMode ? (getLightModeBase() || T.base) : T.base;
  if (T.sky && !lightMode) {
    const sg = ctx.createLinearGradient(0, 0, 0, h);
    for (const [r, g, b, a, pos] of T.sky) sg.addColorStop(pos, `rgba(${r},${g},${b},${a})`);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
  }
  for (const [cx, cy, rx, ry, r, g, b, a, fade] of T.radial) {
    const px = cx * w, py = cy * h;
    const prx = rx * w, pry = ry * h;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(prx, pry);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0,    `rgba(${r},${g},${b},${a})`);
    gr.addColorStop(fade, `rgba(${r},${g},${b},0)`);
    if (fade < 1) gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  if (T.linear) {
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    for (const [r, g, b, a, pos] of T.linear) lg.addColorStop(pos, `rgba(${r},${g},${b},${a})`);
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, w, h);
  }
}

// Soft ray via rotated linear gradient — bell-curve profile perpendicular to ray.
// Source and tip are both off-canvas so NO hard edges are ever visible.
function drawSoftRay(
  ctx: CanvasRenderingContext2D,
  fromX: number, fromY: number,
  angle: number, len: number, halfW: number,
  r: number, g: number, b: number, op: number,
) {
  ctx.save();
  ctx.translate(fromX, fromY);
  ctx.rotate(angle);  // +X now points along the ray
  const grad = ctx.createLinearGradient(0, -halfW, 0, halfW);
  grad.addColorStop(0.00, `rgba(${r},${g},${b},0)`);
  grad.addColorStop(0.18, `rgba(${r},${g},${b},${(op * 0.28).toFixed(4)})`);
  grad.addColorStop(0.40, `rgba(${r},${g},${b},${(op * 0.78).toFixed(4)})`);
  grad.addColorStop(0.50, `rgba(${r},${g},${b},${op.toFixed(4)})`);
  grad.addColorStop(0.60, `rgba(${r},${g},${b},${(op * 0.78).toFixed(4)})`);
  grad.addColorStop(0.82, `rgba(${r},${g},${b},${(op * 0.28).toFixed(4)})`);
  grad.addColorStop(1.00, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, -halfW, len, halfW * 2);
  ctx.restore();
}

function drawGoldShimmer(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, mx = 0.5, my = 0.5) {
  const diag = Math.sqrt(w * w + h * h);

  // Warm golden ambient
  const ambOp = 0.13 + Math.sin(time * 0.22) * 0.04;
  const amb = ctx.createRadialGradient(w * 0.5, h * 0.38, 0, w * 0.5, h * 0.38, h * 1.0);
  amb.addColorStop(0,   `rgba(240,215,148,${(ambOp * 2.0).toFixed(4)})`);
  amb.addColorStop(0.4, `rgba(218,188,118,${ambOp.toFixed(4)})`);
  amb.addColorStop(1,   `rgba(175,145,70,0)`);
  ctx.fillStyle = amb;
  ctx.fillRect(0, 0, w, h);

  // 20 gold rays fanning downward from above — wide+soft like ocean caustics
  const srcX = w * 0.5;
  const srcY = -h * 0.50;
  const numRays = 20;
  const arcCenter = Math.PI * 0.50;
  const arcSpan   = Math.PI * 0.40;
  for (let i = 0; i < numRays; i++) {
    const baseAngle = arcCenter - arcSpan * 0.5 + (i / (numRays - 1)) * arcSpan;
    const wobble    = Math.sin(time * 0.38 + i * 1.4) * 0.016;
    const angle     = baseAngle + wobble;
    const isAccent  = i % 3 === 1;
    const tone      = i % 3;
    const [rC, gC, bC] = tone === 0 ? [204,177,115] : tone === 1 ? [248,228,168] : [185,138,58];
    const halfW     = w * (isAccent ? 0.065 + (i % 2) * 0.025 : 0.110 + (i % 4) * 0.030);
    const op        = isAccent
      ? 0.095 + Math.sin(time * 0.70 + i * 1.8) * 0.035
      : 0.038 + Math.sin(time * 0.42 + i * 0.8) * 0.015;
    drawSoftRay(ctx, srcX, srcY, angle, diag * 2.6, halfW, rC, gC, bC, op);
  }

  // 60 gold motes — pseudo-random scatter, gentle vertical drift
  for (let i = 0; i < 60; i++) {
    const motX    = w * (Math.abs(Math.sin(i * 191.3)) * 0.88 + 0.06);
    const baseY   = h * (Math.abs(Math.sin(i * 373.1 + 2.5)) * 0.88 + 0.06);
    const motY    = baseY + Math.sin(time * 0.32 + i * 1.7) * h * 0.018;
    const twinkle = Math.sin(time * (0.85 + (i % 6) * 0.20) + i * 2.4) * 0.5 + 0.5;
    if (twinkle < 0.14) continue;
    const sOp = ((twinkle - 0.14) / 0.86) * 0.65;
    const sr  = 1.2 + (i % 4) * 0.65;
    const sg  = ctx.createRadialGradient(motX, motY, 0, motX, motY, sr * 3.2);
    sg.addColorStop(0,   `rgba(248,225,165,${sOp.toFixed(4)})`);
    sg.addColorStop(0.4, `rgba(222,195,132,${(sOp * 0.42).toFixed(4)})`);
    sg.addColorStop(1,   `rgba(185,155,82,0)`);
    ctx.fillStyle = sg;
    ctx.fillRect(motX - sr * 3.2, motY - sr * 3.2, sr * 6.4, sr * 6.4);
  }
}

const BLUR_OFFSETS  = [-18, -12, -6,  0,  6, 12, 18] as const;
const BLUR_WEIGHTS  = [0.25, 0.55, 0.82, 1.0, 0.82, 0.55, 0.25] as const;
const BLUR_WEIGHT_SUM = BLUR_WEIGHTS.reduce((s, w) => s + w, 0);

function drawBeam(
  ctx: CanvasRenderingContext2D,
  w: number,
  cx: number, cy: number, angle: number, stripH: number, opacity: number,
  rgbaEdge: (o: number) => string,
  rgbaMid:  (o: number) => string,
  hasFilter: boolean,
) {
  if (hasFilter) {
    ctx.save();
    ctx.translate(w * cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-w * 1.5, 0, w * 1.5, 0);
    g.addColorStop(0,   "transparent");
    g.addColorStop(0.1, rgbaEdge(opacity));
    g.addColorStop(0.5, rgbaMid(opacity * 1.35));
    g.addColorStop(0.9, rgbaEdge(opacity));
    g.addColorStop(1,   "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(-w * 1.5, -stripH / 2, w * 3, stripH);
    ctx.restore();
  } else {
    for (let p = 0; p < 7; p++) {
      const o = opacity * (BLUR_WEIGHTS[p]! / BLUR_WEIGHT_SUM);
      ctx.save();
      ctx.translate(w * cx, cy + BLUR_OFFSETS[p]!);
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(-w * 1.5, 0, w * 1.5, 0);
      g.addColorStop(0,   "transparent");
      g.addColorStop(0.1, rgbaEdge(o));
      g.addColorStop(0.5, rgbaMid(o * 1.35));
      g.addColorStop(0.9, rgbaEdge(o));
      g.addColorStop(1,   "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(-w * 1.5, -stripH / 2, w * 3, stripH);
      ctx.restore();
    }
  }
}

function drawWaterCaustics(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, mx = 0.5, my = 0.5) {
  const diag = Math.sqrt(w * w + h * h);

  // Deep blue-cyan underwater ambient
  const ambOp = 0.16 + Math.sin(time * 0.26) * 0.04;
  const amb = ctx.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.6, h * 1.20);
  amb.addColorStop(0,   `rgba(0,195,245,${(ambOp * 1.6).toFixed(4)})`);
  amb.addColorStop(0.35,`rgba(0,145,215,${ambOp.toFixed(4)})`);
  amb.addColorStop(0.7, `rgba(0,90,170,${(ambOp * 0.5).toFixed(4)})`);
  amb.addColorStop(1,   `rgba(0,55,130,0)`);
  ctx.fillStyle = amb;
  ctx.fillRect(0, 0, w, h);

  // 20 horizontal caustic bands — source off left edge, rays shoot right across canvas.
  // Arranged symmetrically: 10 above centre, 10 below centre (mirrored).
  const halfCount = 10;
  const srcX = -w * 0.06; // just off left edge
  for (let i = 0; i < halfCount * 2; i++) {
    const slot   = i < halfCount ? i : (i - halfCount); // 0..9 for both halves
    const above  = i < halfCount;
    // Vertical position: symmetric around h*0.5, spaced evenly
    const spread = (slot / (halfCount - 1)) * h * 0.46; // 0 to 46% from centre
    const srcY   = h * 0.5 + (above ? -spread : spread);
    // Rays nearly horizontal; outer bands tilt very slightly toward centre
    const tilt   = (slot / (halfCount - 1)) * (above ? 0.10 : -0.10);
    const wobble = Math.sin(time * 0.60 + i * 1.3) * 0.022
                 + Math.sin(time * 1.05 + i * 2.1) * 0.010;
    const angle  = tilt + wobble; // near 0 = nearly horizontal
    const isNarrow = slot % 3 === 1;
    const halfW  = w * (isNarrow ? 0.055 + (slot % 2) * 0.022 : 0.100 + (slot % 3) * 0.028);
    const op     = isNarrow
      ? 0.110 + Math.sin(time * 0.85 + i * 2.0) * 0.040
      : 0.040 + Math.sin(time * 0.52 + i * 0.9) * 0.015;
    // 4 water colors: cyan, deep blue, aqua, teal
    const tone = i % 4;
    const [rC, gC, bC] = tone === 0 ? [34,205,238] : tone === 1 ? [20,100,220] : tone === 2 ? [120,240,255] : [0,165,210];
    drawSoftRay(ctx, srcX, srcY, angle, w * 1.18, halfW, rC, gC, bC, op);
  }

  // Caustic sparkles — pseudo-random, fast dancing
  for (let i = 0; i < 44; i++) {
    const sx    = w * (Math.abs(Math.sin(i * 163.7)) * 0.90 + 0.05);
    const baseY = h * (Math.abs(Math.sin(i * 457.3 + 1.3)) * 0.85 + 0.08);
    const sy    = baseY + Math.sin(time * (0.75 + (i % 5) * 0.20) + i * 1.7) * h * 0.024;
    const flicker = Math.sin(time * (1.6 + (i % 7) * 0.28) + i * 2.1) * 0.5 + 0.5;
    if (flicker < 0.20) continue;
    const sOp = (flicker - 0.20) / 0.80 * 0.80;
    const sr  = 0.9 + (i % 4) * 0.7;
    const sg  = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3.2);
    sg.addColorStop(0,   `rgba(195,252,255,${sOp.toFixed(4)})`);
    sg.addColorStop(0.35,`rgba(80,228,250,${(sOp * 0.45).toFixed(4)})`);
    sg.addColorStop(1,   `rgba(30,170,215,0)`);
    ctx.fillStyle = sg;
    ctx.fillRect(sx - sr * 3.2, sy - sr * 3.2, sr * 6.4, sr * 6.4);
  }
}

function drawTropicalDapples(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const srcX = w * 0.50;
  const srcY = -h * 0.18;

  // Vivid multi-color ambient: coral sun → turquoise lower half
  const ambOp = 0.22 + Math.sin(time * 0.20) * 0.06;
  const amb = ctx.createRadialGradient(srcX, srcY, 0, w * 0.5, h * 0.55, h * 1.35);
  amb.addColorStop(0,   `rgba(255,215,85,${(ambOp * 1.6).toFixed(4)})`);
  amb.addColorStop(0.28,`rgba(255,100,60,${ambOp.toFixed(4)})`);
  amb.addColorStop(0.58,`rgba(0,205,185,${(ambOp * 0.55).toFixed(4)})`);
  amb.addColorStop(1,   `rgba(0,100,140,0)`);
  ctx.fillStyle = amb;
  ctx.fillRect(0, 0, w, h);

  // Bright tropical sun halo
  const haloOp = 0.22 + Math.sin(time * 0.35) * 0.05;
  const halo = ctx.createRadialGradient(srcX, srcY, 0, srcX, srcY, h * 0.52);
  halo.addColorStop(0,   `rgba(255,255,210,${(haloOp * 2.0).toFixed(4)})`);
  halo.addColorStop(0.2, `rgba(255,215,80,${haloOp.toFixed(4)})`);
  halo.addColorStop(0.55,`rgba(255,110,30,${(haloOp * 0.35).toFixed(4)})`);
  halo.addColorStop(1,   `rgba(200,60,0,0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // 26 organic light patches — drift + pulse like light through leaves/water
  for (let i = 0; i < 26; i++) {
    const bx = w * Math.abs(Math.sin(i * 157.3 + 0.5));
    const by = h * Math.abs(Math.sin(i * 419.7 + 1.8));
    const cx = bx + Math.sin(time*(0.08+(i%5)*0.014)+i*0.7)*w*0.07
                  + Math.cos(time*(0.11+(i%7)*0.012)+i*1.4)*w*0.04;
    const cy = by + Math.sin(time*(0.10+(i%6)*0.013)+i*1.1)*h*0.06
                  + Math.cos(time*(0.08+(i%5)*0.010)+i*0.5)*h*0.03;
    const pulse = Math.sin(time*(0.18+(i%6)*0.04)+i*2.1)*0.5+0.5;
    const isLarge = i < 10;
    const r = isLarge ? w*(0.17+(i%3)*0.07+pulse*0.05) : w*(0.045+(i%4)*0.022+pulse*0.018);
    const op = isLarge ? 0.060+pulse*0.048 : 0.095+pulse*0.075;
    const tone = i % 4;
    const [cr,cg,cb] = tone===0?[255,95,60]:tone===1?[0,220,195]:tone===2?[255,205,55]:[255,148,30];
    const patch = ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    patch.addColorStop(0,   `rgba(${cr},${cg},${cb},${op.toFixed(4)})`);
    patch.addColorStop(0.45,`rgba(${cr},${cg},${cb},${(op*0.35).toFixed(4)})`);
    patch.addColorStop(1,   `rgba(${cr},${cg},${cb},0)`);
    ctx.fillStyle = patch;
    ctx.fillRect(0, 0, w, h);
  }

  // 42 swaying dapple spots — 3 vivid colors, flickering
  for (let i = 0; i < 42; i++) {
    const sx    = w * (Math.abs(Math.sin(i * 157.3)) * 0.86 + 0.07);
    const baseY = h * (Math.abs(Math.sin(i * 419.7 + 1.8)) * 0.88 + 0.05);
    const sway  = Math.sin(time * (0.28 + (i % 4) * 0.08) + i * 0.9) * w * 0.018;
    const sy    = baseY + Math.sin(time * (0.22 + (i % 5) * 0.09) + i * 1.6) * h * 0.016;
    const flicker = Math.sin(time * (0.60 + (i % 7) * 0.15) + i * 2.2) * 0.5 + 0.5;
    if (flicker < 0.15) continue;
    const sOp = (flicker - 0.15) / 0.85 * 0.60;
    const sr  = 1.8 + (i % 5) * 0.9;
    const tone = i % 3;
    const sg  = ctx.createRadialGradient(sx + sway, sy, 0, sx + sway, sy, sr * 3.2);
    if (tone === 0) {
      sg.addColorStop(0,   `rgba(255,215,70,${sOp.toFixed(4)})`);
      sg.addColorStop(0.4, `rgba(255,185,30,${(sOp * 0.38).toFixed(4)})`);
      sg.addColorStop(1,   `rgba(200,120,0,0)`);
    } else if (tone === 1) {
      sg.addColorStop(0,   `rgba(0,228,205,${sOp.toFixed(4)})`);
      sg.addColorStop(0.4, `rgba(0,185,170,${(sOp * 0.38).toFixed(4)})`);
      sg.addColorStop(1,   `rgba(0,120,110,0)`);
    } else {
      sg.addColorStop(0,   `rgba(255,105,65,${sOp.toFixed(4)})`);
      sg.addColorStop(0.4, `rgba(240,80,45,${(sOp * 0.38).toFixed(4)})`);
      sg.addColorStop(1,   `rgba(180,35,10,0)`);
    }
    ctx.fillStyle = sg;
    ctx.fillRect(sx + sway - sr * 3.2, sy - sr * 3.2, sr * 6.4, sr * 6.4);
  }
}

function drawMidnightNebula(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Breathing central glow — slow deep pulse
  const breathe = (Math.sin(time * 0.32) + 1) / 2;
  const breatheR = Math.min(w, h) * (0.55 + breathe * 0.26);
  const breatheOp = 0.08 + breathe * 0.14;
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, breatheR);
  bg.addColorStop(0,   `rgba(195,8,255,${(breatheOp * 1.6).toFixed(4)})`);
  bg.addColorStop(0.4, `rgba(130,20,235,${breatheOp.toFixed(4)})`);
  bg.addColorStop(1,   `rgba(70,0,195,0)`);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 4 accent nebulae — vivid colours
  const nebulae: [number,number,number,number,number,number,number,number][] = [
    [0.20, 0.25, 0.34, 190, 8, 255, 90, 8],
    [0.78, 0.52, 0.38, 100, 20, 255, 48, 0],
    [0.42, 0.75, 0.30, 220, 65, 255, 120, 30],
    [0.86, 0.18, 0.26, 70,  5, 230,  28, 0],
  ];
  for (let i = 0; i < nebulae.length; i++) {
    const [nx, ny, nr, r1, g1, b1, r2, g2] = nebulae[i]!;
    const pulse  = 1 + Math.sin(time * 0.82 + i * 1.5) * 0.12;
    const radius = nr * Math.min(w, h) * pulse;
    const op     = 0.17 + Math.sin(time * 0.72 + i * 0.9) * 0.062;
    const gr = ctx.createRadialGradient(nx * w, ny * h, 0, nx * w, ny * h, radius);
    gr.addColorStop(0,   `rgba(${r1},${g1},${b1},${(op * 1.8).toFixed(4)})`);
    gr.addColorStop(0.4, `rgba(${r2},${g2},${b1},${op.toFixed(4)})`);
    gr.addColorStop(1,   `rgba(${r2},${g2},${b1},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }

  // 95 stars twinkling — pseudo-random positions (no diagonal constellation pattern)
  for (let i = 0; i < 95; i++) {
    const sx = w * (Math.abs(Math.sin(i * 127.1)) * 0.92 + 0.04);
    const sy = h * (Math.abs(Math.sin(i * 311.7 + 2.1)) * 0.92 + 0.04);
    const twinkle = Math.sin(time * (0.4 + (i % 7) * 0.14) + i * 1.9) * 0.5 + 0.5;
    const op = 0.08 + twinkle * 0.58;
    const r  = 0.6 + (i % 3) * 0.55;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${215 + (i * 17) % 35},${195 + (i * 13) % 50},255,${op.toFixed(4)})`;
    ctx.fill();
  }

  // 9 shooting star slots — spawn from edges, travel to lower-left
  const NUM_STARS = 9;
  const PERIOD    = 5.0;
  const LIFESPAN  = PERIOD * 0.18;
  for (let s = 0; s < NUM_STARS; s++) {
    const slotTime = (time + s * (PERIOD / NUM_STARS)) % PERIOD;
    if (slotTime > LIFESPAN) continue;
    const prog = slotTime / LIFESPAN;
    const fade = prog < 0.12 ? prog / 0.12 : 1 - (prog - 0.12) / 0.88;
    // Spawn from any edge, travel in varied directions
    let startX: number, startY: number, angle: number;
    const edgeSeed = (s * 0.618) % 4;
    const edgePick = Math.floor(edgeSeed);
    if (edgePick === 0) {          // top
      startX = w * (0.05 + (s * 0.23) % 0.90);
      startY = -28;
      angle  = Math.PI * (0.35 + (s * 0.11) % 0.30);
    } else if (edgePick === 1) {   // right
      startX = w + 28;
      startY = h * (0.04 + (s * 0.17) % 0.80);
      angle  = Math.PI * (0.70 + (s * 0.09) % 0.30);
    } else if (edgePick === 2) {   // top-left
      startX = w * (s * 0.14 % 0.35);
      startY = -24;
      angle  = Math.PI * (0.20 + (s * 0.10) % 0.25);
    } else {                       // top-right
      startX = w * (0.65 + (s * 0.12) % 0.33);
      startY = -24;
      angle  = Math.PI * (0.55 + (s * 0.08) % 0.28);
    }
    const x      = startX + Math.cos(angle) * w * 0.32 * prog;
    const y      = startY + Math.sin(angle) * w * 0.32 * prog;
    const tail   = w * 0.18;
    const op     = fade * 0.92;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const sg = ctx.createLinearGradient(-tail, 0, 0, 0);
    sg.addColorStop(0,   `rgba(185,145,255,0)`);
    sg.addColorStop(0.45,`rgba(225,195,255,${(op * 0.50).toFixed(4)})`);
    sg.addColorStop(1,   `rgba(255,255,255,${op.toFixed(4)})`);
    ctx.fillStyle = sg;
    ctx.fillRect(-tail, -2.0, tail, 4.0);
    const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
    hg.addColorStop(0, `rgba(255,255,255,${op.toFixed(4)})`);
    hg.addColorStop(1, `rgba(210,180,255,0)`);
    ctx.fillStyle = hg;
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }
}

function drawSunsetGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, mx = 0.5, my = 0.5) {
  // Fixed sun — no mouse interaction
  const sunX = w * 0.5;
  const sunY = h * 1.02;
  const diag = Math.sqrt(w * w + h * h);

  // Multi-layer ambient — warm horizon glow, much more muted
  const ambient = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 1.15);
  ambient.addColorStop(0,    `rgba(230,100,10,0.42)`);
  ambient.addColorStop(0.16, `rgba(200,60,18,0.26)`);
  ambient.addColorStop(0.34, `rgba(155,40,25,0.14)`);
  ambient.addColorStop(0.58, `rgba(80,20,45,0.07)`);
  ambient.addColorStop(1,    `rgba(30,8,50,0)`);
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, w, h);

  // Pulsing horizon band
  const hzOp = 0.07 + Math.sin(time * 0.55) * 0.025;
  const hz = ctx.createLinearGradient(0, h * 0.55, 0, h);
  hz.addColorStop(0,   `rgba(220,100,20,0)`);
  hz.addColorStop(0.35,`rgba(230,130,30,${hzOp.toFixed(4)})`);
  hz.addColorStop(0.65,`rgba(240,180,50,${(hzOp * 0.6).toFixed(4)})`);
  hz.addColorStop(1,   `rgba(220,110,20,0)`);
  ctx.fillStyle = hz;
  ctx.fillRect(0, h * 0.52, w, h * 0.48);

  // 20 sunset rays fanning upward from below — wide+soft like ocean caustics, 4 warm tones
  const numRays = 20;
  const arcCenter = -Math.PI * 0.95;
  const arcSpan   =  Math.PI * 0.90;
  for (let i = 0; i < numRays; i++) {
    const baseAngle = arcCenter + (i / (numRays - 1)) * arcSpan;
    const wobble    = Math.sin(time * 0.68 + i * 1.3) * 0.034;
    const angle     = baseAngle + wobble;
    const isBright  = i % 3 !== 2;
    const halfW     = w * (isBright ? 0.065 + (i % 4) * 0.025 : 0.100 + (i % 3) * 0.030);
    const op        = isBright
      ? 0.095 + Math.sin(time * 0.62 + i * 1.2) * 0.032
      : 0.045 + Math.sin(time * 0.52 + i * 0.9) * 0.018;
    const tone = i % 4;
    const [rC, gC, bC] = tone === 0 ? [255,185,55] : tone === 1 ? [255,145,90] : tone === 2 ? [255,210,80] : [255,100,40];
    drawSoftRay(ctx, sunX, sunY, angle, diag * 2.6, halfW, rC, gC, bC, op);
  }
}

function drawSnowAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Breath: ~9 s inhale/exhale. Clamp to [0.2, 1] so opacity never drops near
  // zero — sub-threshold values cause banding artifacts in canvas gradient fills.
  const rawBreath = 0.5 + 0.5 * Math.sin(time * 0.11);
  const breath    = 0.2 + 0.8 * Math.pow(rawBreath, 1.5);       // 0.2 → 1.0

  // Slow secondary swell, out of phase
  const flutter = 0.5 + 0.5 * Math.sin(time * 0.07 + 2.3);

  // Ground mist
  const mistOp = (0.16 + 0.18 * breath) * (0.88 + 0.12 * flutter);
  const mist = ctx.createLinearGradient(0, h * 0.48, 0, h);
  mist.addColorStop(0,   `rgba(130,175,255,0)`);
  mist.addColorStop(0.35,`rgba(135,178,255,${(mistOp * 0.4).toFixed(4)})`);
  mist.addColorStop(1,   `rgba(150,195,255,${mistOp.toFixed(4)})`);
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);

  // Aurora — offset phase
  const aBreath = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(time * 0.11 + 0.8), 1.4);
  const aOp = (0.07 + 0.09 * aBreath) * (0.9 + 0.1 * flutter);
  const aurora = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  aurora.addColorStop(0,   `rgba(170,215,255,${aOp.toFixed(4)})`);
  aurora.addColorStop(0.4, `rgba(145,195,255,${(aOp * 0.5).toFixed(4)})`);
  aurora.addColorStop(1,   `rgba(140,190,255,0)`);
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, w, h);

  // Horizon glow
  const gOp = (0.09 + 0.10 * breath) * (0.88 + 0.12 * flutter);
  const gr = ctx.createRadialGradient(w * 0.5, h * 1.08, 0, w * 0.5, h * 0.88, w * 0.95);
  gr.addColorStop(0,   `rgba(155,205,255,${(gOp * 1.5).toFixed(4)})`);
  gr.addColorStop(0.4, `rgba(130,180,255,${gOp.toFixed(4)})`);
  gr.addColorStop(1,   `rgba(110,160,240,0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, w, h);
}

function drawHeartGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Warm rose atmosphere rising from below
  const atmOp = 0.16 + Math.sin(time * 0.28) * 0.05;
  const atm = ctx.createRadialGradient(w * 0.5, h * 0.9, 0, w * 0.5, h * 0.42, h * 1.0);
  atm.addColorStop(0,   `rgba(252,80,140,${(atmOp * 1.6).toFixed(4)})`);
  atm.addColorStop(0.4, `rgba(218,52,108,${atmOp.toFixed(4)})`);
  atm.addColorStop(1,   `rgba(158,20,78,0)`);
  ctx.fillStyle = atm;
  ctx.fillRect(0, 0, w, h);

  // 8 romantic bokeh glows — 2 tones
  const glows: [number, number, number, number][] = [
    [0.22, 0.30, 0.38, 0], [0.78, 0.45, 0.32, 1],
    [0.50, 0.65, 0.40, 0], [0.85, 0.20, 0.26, 1],
    [0.12, 0.72, 0.30, 0], [0.65, 0.18, 0.28, 1],
    [0.38, 0.88, 0.22, 0], [0.60, 0.50, 0.24, 1],
  ];
  for (let i = 0; i < glows.length; i++) {
    const [gx, gy, gr, tone] = glows[i]!;
    const pulse = 1 + Math.sin(time * 0.90 + i * 1.4) * 0.14;
    const radius = gr * Math.min(w, h) * pulse;
    const op = 0.10 + Math.sin(time * 0.75 + i * 1.0) * 0.038;
    const gradR = ctx.createRadialGradient(gx * w, gy * h, 0, gx * w, gy * h, radius);
    if (tone === 0) {
      gradR.addColorStop(0,   `rgba(252,78,138,${(op * 2.0).toFixed(4)})`);
      gradR.addColorStop(0.4, `rgba(218,38,108,${op.toFixed(4)})`);
      gradR.addColorStop(1,   `rgba(178,0,78,0)`);
    } else {
      gradR.addColorStop(0,   `rgba(255,140,185,${(op * 1.8).toFixed(4)})`);
      gradR.addColorStop(0.4, `rgba(242,98,152,${op.toFixed(4)})`);
      gradR.addColorStop(1,   `rgba(198,52,118,0)`);
    }
    ctx.fillStyle = gradR;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawRainbowArcs(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Prismatic color washes — soft radial blobs drifting across the whole screen
  const bands: [number, number, number, number, number][] = [
    [218,  55,  75,  0.15, 0.30],
    [218, 140,  20,  0.32, 0.68],
    [200, 212,   0,  0.52, 0.20],
    [ 38, 185,  60,  0.70, 0.72],
    [ 18, 138, 210,  0.82, 0.35],
    [128,  55, 210,  0.22, 0.78],
    [215,  55, 175,  0.63, 0.52],
  ];
  for (let i = 0; i < bands.length; i++) {
    const [cr, cg, cb, bx, by] = bands[i]!;
    const driftX = Math.sin(time * 0.17 + i * 0.90) * w * 0.09;
    const driftY = Math.cos(time * 0.13 + i * 1.10) * h * 0.07;
    const cx = w * bx + driftX;
    const cy = h * by + driftY;
    const pulse = 1 + Math.sin(time * 0.32 + i * 0.70) * 0.14;
    const radius = Math.min(w, h) * (0.52 + (i % 3) * 0.14) * pulse;
    const op = 0.13 + Math.sin(time * 0.42 + i * 0.60) * 0.038;
    const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gr.addColorStop(0,   `rgba(${cr},${cg},${cb},${(op * 1.7).toFixed(4)})`);
    gr.addColorStop(0.45,`rgba(${cr},${cg},${cb},${op.toFixed(4)})`);
    gr.addColorStop(1,   `rgba(${cr},${cg},${cb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }
  // Central white shine — prismatic light source
  const shineOp = 0.09 + Math.sin(time * 0.48) * 0.030;
  const shine = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, Math.min(w, h) * 0.46);
  shine.addColorStop(0,   `rgba(255,255,255,${(shineOp * 1.6).toFixed(4)})`);
  shine.addColorStop(0.4, `rgba(240,240,255,${shineOp.toFixed(4)})`);
  shine.addColorStop(1,   `rgba(200,200,255,0)`);
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, w, h);
}

function drawHalloweenSmoke(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Shared palette
  const G: [number,number,number]  = [0, 255, 80];    // neon green
  const O: [number,number,number]  = [255, 130, 0];   // orange
  const P: [number,number,number]  = [140, 20, 220];  // purple (spell orbs)
  const PR: [number,number,number] = [140, 15, 70];   // prune/plum (tiny spark dots)

  // Heavy vignette — Halloween night darkness, lights only where the glows are
  const vign = ctx.createRadialGradient(w*0.5, h*0.42, Math.min(w,h)*0.08, w*0.5, h*0.5, Math.max(w,h)*0.75);
  vign.addColorStop(0,    `rgba(0,0,0,0)`);
  vign.addColorStop(0.28, `rgba(0,0,0,0.55)`);
  vign.addColorStop(1,    `rgba(0,0,0,0.94)`);
  ctx.fillStyle = vign; ctx.fillRect(0, 0, w, h);

  // Subtle purple tint — just enough to colour the darkness, not overpower
  const atmP = ctx.createRadialGradient(w*0.5, h*0.3, 0, w*0.5, h*0.5, Math.max(w,h)*0.85);
  atmP.addColorStop(0,   `rgba(${P[0]},${P[1]},${P[2]},0.10)`);
  atmP.addColorStop(0.5, `rgba(${P[0]},${P[1]},${P[2]},0.04)`);
  atmP.addColorStop(1,   `rgba(${P[0]},${P[1]},${P[2]},0)`);
  ctx.fillStyle = atmP; ctx.fillRect(0, 0, w, h);

  // Ground mist: breathes between blood red and neon green — slow color shift
  const t01 = (Math.sin(time * 0.35) + 1) / 2;  // 0→1 over ~18s cycle
  const mr = Math.round(220 * (1 - t01) + 0  * t01);
  const mg_ = Math.round( 20 * (1 - t01) + 255 * t01);
  const mb = Math.round( 20 * (1 - t01) + 80  * t01);

  const breath1 = 0.32 + Math.sin(time*0.60)*0.16 + Math.sin(time*1.40 + 1.1)*0.08;
  const mg = ctx.createLinearGradient(0, h, 0, h * 0.26);
  mg.addColorStop(0,    `rgba(${mr},${mg_},${mb},${(breath1*1.5).toFixed(4)})`);
  mg.addColorStop(0.32, `rgba(${mr},${mg_},${mb},${breath1.toFixed(4)})`);
  mg.addColorStop(0.70, `rgba(${mr},${mg_},${mb},${(breath1*0.18).toFixed(4)})`);
  mg.addColorStop(1,    `rgba(${mr},${mg_},${mb},0)`);
  ctx.fillStyle = mg; ctx.fillRect(0, h * 0.26, w, h * 0.74);

  const breath2 = 0.22 + Math.sin(time*0.80 + 0.8)*0.14 + Math.sin(time*1.70 + 2.3)*0.07;
  const mg2 = ctx.createLinearGradient(0, h, 0, h * 0.50);
  mg2.addColorStop(0,    `rgba(${mr},${mg_},${mb},${(breath2*1.8).toFixed(4)})`);
  mg2.addColorStop(0.38, `rgba(${mr},${mg_},${mb},${breath2.toFixed(4)})`);
  mg2.addColorStop(0.80, `rgba(${mr},${mg_},${mb},${(breath2*0.10).toFixed(4)})`);
  mg2.addColorStop(1,    `rgba(${mr},${mg_},${mb},0)`);
  ctx.fillStyle = mg2; ctx.fillRect(0, h * 0.50, w, h * 0.50);

  // Tiny purple spark dots rising through the mist
  for (let b = 0; b < 90; b++) {
    const cycLen = 3.5 + (b % 7) * 0.45;
    const phase = (time / cycLen + b * 0.137) % 1.0;
    const bx = w*(0.30 + (b % 25) * 0.016) + Math.sin(time*0.18 + b*1.3 + phase*5) * w*0.028;
    const by = h*(1.02 - phase * 1.05);
    if (by < -6) continue;
    const br = 0.5 + (b % 4) * 0.4;
    const bOp = 0.9 * (1 - phase * 0.85);
    if (bOp < 0.03) continue;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI*2);
    ctx.fillStyle = `rgba(${P[0]},${P[1]},${P[2]},${bOp.toFixed(3)})`;
    ctx.fill();
  }
}

function drawSunRays(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const sunX = w * 0.5, sunY = -h * 0.05;
  const sunGr = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 0.75);
  sunGr.addColorStop(0, `rgba(252,228,98,0.22)`);
  sunGr.addColorStop(0.2, `rgba(252,208,58,0.12)`);
  sunGr.addColorStop(0.5, `rgba(252,182,18,0.06)`);
  sunGr.addColorStop(1, `rgba(252,162,0,0)`);
  ctx.fillStyle = sunGr;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + time * 0.08;
    const len = h * (0.55 + (i % 3) * 0.09);
    const topW = 2;
    const botW = len * Math.tan(5.5 * Math.PI / 180);
    const op = 0.052 + Math.sin(time * 1.0 + i * 0.8) * 0.018;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-topW, 0);
    ctx.lineTo(topW, 0);
    ctx.lineTo(botW, len);
    ctx.lineTo(-botW, len);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, `rgba(252,228,78,${(op * 1.6).toFixed(4)})`);
    g.addColorStop(0.5, `rgba(252,208,38,${op.toFixed(4)})`);
    g.addColorStop(1, `rgba(252,178,0,0)`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
}

function drawCloverGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Rich emerald atmosphere
  const atmOp = 0.16 + Math.sin(time * 0.28) * 0.05;
  const atm = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, h * 0.9);
  atm.addColorStop(0,   `rgba(0,208,68,${(atmOp * 1.4).toFixed(4)})`);
  atm.addColorStop(0.5, `rgba(0,165,45,${atmOp.toFixed(4)})`);
  atm.addColorStop(1,   `rgba(0,100,20,0)`);
  ctx.fillStyle = atm;
  ctx.fillRect(0, 0, w, h);

  const corners: [number, number, number][] = [
    [0.08, 0.10, 0.42], [0.92, 0.10, 0.42],
    [0.08, 0.90, 0.42], [0.92, 0.90, 0.42], [0.50, 0.50, 0.30],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy, cr] = corners[i]!;
    const pulse = 1 + Math.sin(time * 0.80 + i * 0.9) * 0.12;
    const r = Math.min(w, h) * cr * pulse;
    const op = 0.14 + Math.sin(time * 0.70 + i * 1.1) * 0.048;
    const gr = ctx.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, r);
    gr.addColorStop(0,   `rgba(0,228,78,${(op * 1.8).toFixed(4)})`);
    gr.addColorStop(0.4, `rgba(0,195,55,${op.toFixed(4)})`);
    gr.addColorStop(1,   `rgba(0,145,30,0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }

  // Gold pot-of-gold glow at bottom
  const goldOp = 0.16 + Math.sin(time * 1.0) * 0.055;
  const goldGr = ctx.createRadialGradient(w * 0.5, h * 0.90, 0, w * 0.5, h * 0.78, Math.min(w, h) * 0.34);
  goldGr.addColorStop(0,   `rgba(255,210,0,${(goldOp * 2.0).toFixed(4)})`);
  goldGr.addColorStop(0.4, `rgba(205,165,0,${goldOp.toFixed(4)})`);
  goldGr.addColorStop(1,   `rgba(145,105,0,0)`);
  ctx.fillStyle = goldGr;
  ctx.fillRect(0, 0, w, h);
}

function drawBlackFridayDark(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const TOTAL = 120;

  // Deterministic per-particle seed — unique starting pos, velocity, size for each
  function seed(i: number, offset: number): number {
    const v = Math.sin(i * 2.3917 + offset * 1.6183) * 43758.5453;
    return v - Math.floor(v);
  }

  function pos(i: number, t: number): [number, number] {
    const sx = seed(i, 0) * w;          // random start x
    const sy = seed(i, 1) * h;          // random start y
    // Random direction angle, speed 30-120 px/s equiv at 30fps
    const angle = seed(i, 2) * Math.PI * 2;
    const spd = 30 + seed(i, 3) * 90;
    const vx = Math.cos(angle) * spd;
    const vy = Math.sin(angle) * spd;
    // Linear drift, wrap around screen
    const px = ((sx + vx * t) % w + w) % w;
    const py = ((sy + vy * t) % h + h) % h;
    return [px, py];
  }

  for (let i = 0; i < TOTAL; i++) {
    const [px, py] = pos(i, time);

    const size   = 0.6 + seed(i, 4) * 2.2;
    const bright = 185 + Math.floor(seed(i, 5) * 55);
    const op     = 0.45 + seed(i, 6) * 0.45;

    // 5-step trail showing direction of motion
    for (let tr = 1; tr <= 5; tr++) {
      const [tpx, tpy] = pos(i, time - tr * 0.04);
      const tOp = op * (0.28 - tr * 0.048);
      if (tOp < 0.008) continue;
      // Skip if trail wraps to wrong side of screen (avoid teleport streaks)
      const dx = tpx - px, dy = tpy - py;
      if (dx * dx + dy * dy > w * w * 0.1) continue;
      ctx.beginPath();
      ctx.arc(tpx, tpy, Math.max(0.3, size * (1 - tr * 0.16)), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${bright},${bright+2},${bright+12},${tOp.toFixed(3)})`;
      ctx.fill();
    }

    // Main asteroid — crisp solid dot
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${bright},${bright+2},${bright+12},${op.toFixed(3)})`;
    ctx.fill();
  }
}

function drawGoldVignette(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const pulse = 1 + Math.sin(time * 0.60) * 0.06;
  const r = Math.min(w, h) * 0.55 * pulse;
  const gr = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, r);
  gr.addColorStop(0, `rgba(218,172,28,0.09)`);
  gr.addColorStop(0.5, `rgba(188,142,8,0.045)`);
  gr.addColorStop(1, `rgba(158,118,0,0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, w, h);
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vig.addColorStop(0, `rgba(0,0,0,0)`);
  vig.addColorStop(0.6, `rgba(0,0,0,0.05)`);
  vig.addColorStop(1, `rgba(0,0,0,0.30)`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawThemeEffects(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, time: number, mx = 0.5, my = 0.5) {
  switch (theme) {
    case "gold":        drawGoldShimmer(ctx, w, h, time, mx, my);    break;
    case "water":       drawWaterCaustics(ctx, w, h, time, mx, my);  break;
    case "tropical":    drawTropicalDapples(ctx, w, h, time); break;
    case "midnight":    drawMidnightNebula(ctx, w, h, time); break;
    case "sunset":      drawSunsetGlow(ctx, w, h, time, mx, my);     break;
    case "snow":        drawSnowAtmosphere(ctx, w, h, time);    break;
    case "hearts":      drawHeartGlow(ctx, w, h, time);        break;
    case "rainbow":     drawRainbowArcs(ctx, w, h, time);      break;
    case "halloween":   drawHalloweenSmoke(ctx, w, h, time);   break;
    case "stpatricks":  drawCloverGlow(ctx, w, h, time);       break;
    case "blackfriday": drawBlackFridayDark(ctx, w, h, time);  break;
  }
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rotation: number) {
  const inner = r * 0.38;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const angle = (i * Math.PI) / 4 + rotation;
    if (i === 0) ctx.moveTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    else          ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  }
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rotation: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const s = r * 0.9;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.4);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.2, -s * 1.1, -s * 1.0,  0, -s * 0.5);
  ctx.bezierCurveTo( s * 1.1, -s * 1.0,  s * 1.1, -s * 0.2,  0,  s * 0.4);
  ctx.closePath();
  ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rotation: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * r, sin * r);
    ctx.stroke();
    const ba   = angle + Math.PI / 3;
    const baMinus = angle - Math.PI / 3;
    const b1x = cos * r * 0.50, b1y = sin * r * 0.50;
    ctx.beginPath();
    ctx.moveTo(b1x, b1y);
    ctx.lineTo(b1x + Math.cos(ba) * r * 0.30, b1y + Math.sin(ba) * r * 0.30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(b1x, b1y);
    ctx.lineTo(b1x + Math.cos(baMinus) * r * 0.30, b1y + Math.sin(baMinus) * r * 0.30);
    ctx.stroke();
    const b2x = cos * r * 0.72, b2y = sin * r * 0.72;
    ctx.beginPath();
    ctx.moveTo(b2x, b2y);
    ctx.lineTo(b2x + Math.cos(ba) * r * 0.18, b2y + Math.sin(ba) * r * 0.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(b2x, b2y);
    ctx.lineTo(b2x + Math.cos(baMinus) * r * 0.18, b2y + Math.sin(baMinus) * r * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPetal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rotation: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.45, r, 0, 0, Math.PI * 2);
  ctx.restore();
}

export function ThemeBackgroundCanvas({ defaultBg }: { defaultBg?: string }) {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    particles: Particle[];
    animId: number;
    theme: string | null;
    time: number;
    mx: number; my: number;
    targetMx: number; targetMy: number;
  }>({ particles: [], animId: 0, theme: null, time: 0, mx: 0.5, my: 0.5, targetMx: 0.5, targetMy: 0.5 });
  const prefersReducedMotion = useReducedMotion();

  const buildParticles = useCallback((key: ThemeKey, w: number, h: number): Particle[] => {
    const cfg = THEMES[key];
    const count = cfg.count;
    const cols = Math.max(1, Math.round(Math.sqrt(count * (w / h))));
    const rows = Math.max(1, Math.round(count / cols));
    const total = cols * rows;
    const cellW = w / cols;
    const cellH = h / rows;
    const isFalling = cfg.gravY > 0;
    const isRising = cfg.gravY < 0;
    const isRain = cfg.shape === "rain";

    return Array.from({ length: total }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const color = cfg.colors[i % cfg.colors.length]!;
      const baseVy = isFalling ? cfg.gravY * (0.6 + Math.random() * 0.8) : isRising ? cfg.gravY * (0.6 + Math.random() * 0.8) : 0;
      return {
        x: col * cellW + Math.random() * cellW,
        y: isFalling
          ? Math.random() * h
          : isRising
          ? h - (row * cellH + Math.random() * cellH)
          : row * cellH + Math.random() * cellH,
        // Rain has strong diagonal lean; others drift in 2D
        vx: isRain
          ? 1.8 + Math.random() * 1.4
          : (Math.random() - 0.5) * cfg.speed * 2,
        vy: isRain
          ? cfg.gravY * (0.7 + Math.random() * 0.6)
          : baseVy + (Math.random() - 0.5) * cfg.speed * 0.5,
        r: cfg.minR + Math.random() * (cfg.maxR - cfg.minR),
        alpha: cfg.minAlpha + Math.random() * (cfg.maxAlpha - cfg.minAlpha),
        targetAlpha: cfg.minAlpha + Math.random() * (cfg.maxAlpha - cfg.minAlpha),
        fadeSpeed: 0.004 + Math.random() * 0.012,
        color,
        shape: cfg.shape,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (isRain ? 0 : 0.012),
        phase: Math.random() * Math.PI * 2,
        len: isRain ? 55 + Math.random() * 55 : 0,
        swayAmp: isRain ? 0 : 0.3 + Math.random() * 0.5,
        swayFreq: 0.5 + Math.random() * 1.0,
      };
    });
  }, []);

  useLayoutEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const state = stateRef.current;

    const getTheme = (): ThemeKey | null => {
      if (isTouch) {
        // Mobile: ignore profile themes (data-bg); only seasonal/admin themes
        const s = document.body.getAttribute("data-seasonal-bg") || defaultBg || null;
        return (s && SEASONAL_THEMES[s as ThemeKey] ? s : null) as ThemeKey | null;
      }
      return (
        document.body.getAttribute("data-bg") ||
        document.body.getAttribute("data-seasonal-bg") ||
        defaultBg ||
        null
      ) as ThemeKey | null;
    };
    const getLightMode = () => document.documentElement.getAttribute("data-color-mode") === "light";

    canvas.style.willChange = "transform";

    // On mobile (touch), iOS fires visualViewport.resize hundreds of times as the
    // address bar slides in/out during scroll. Each fire clears and redraws the
    // canvas, causing visible glitches. Instead we set the canvas once to the full
    // screen height (window.screen.height) so it always covers the visible area,
    // and we also set the CSS display size explicitly — this prevents the browser
    // from stretching the pixel buffer when the CSS display area changes.
    // On desktop we still track visualViewport for accurate sizing.
    const getVW = () => window.visualViewport?.width ?? window.innerWidth;
    const getVH = () => window.visualViewport?.height ?? window.innerHeight;

    // On mobile: extend the canvas 200px below the screen bottom so address-bar
    // transitions never expose an unrendered edge. Width stays exact (no horizontal
    // extension) so iOS Safari cannot create a horizontal scroll area.
    const EXTRA_H = isTouch ? 200 : 0;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    const applySize = () => {
      const vw = getVW();
      // Pick the tallest height we can determine, then pad below.
      const baseH = isTouch
        ? Math.max(window.screen?.height ?? 0, window.innerHeight, getVH())
        : getVH();
      const w = vw;
      const h = baseH + EXTRA_H;
      if (!w || !h || (w === canvas.width && h === canvas.height)) return;
      canvas.width = w;
      canvas.height = h;
      canvas.style.top = "0px";
      canvas.style.left = "0px";
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.theme && state.theme in THEMES) {
          state.particles = buildParticles(state.theme as ThemeKey, canvas.width, canvas.height);
        }
      }, 250);
    };
    applySize();
    let roTimer: ReturnType<typeof setTimeout> | null = null;
    const resize = () => {
      if (roTimer) clearTimeout(roTimer);
      roTimer = setTimeout(() => applySize(), 200);
    };
    window.addEventListener("resize", resize);
    // Skip visualViewport listener on touch: address-bar transitions cause constant
    // resize events that glitch the animation. window.resize handles real changes
    // (orientation, keyboard) without triggering on every scroll.
    if (!isTouch) {
      window.visualViewport?.addEventListener("resize", resize);
    }

    const renderFrame = () => {
      const theme = getTheme();

      if (theme !== state.theme) {
        state.theme = theme;
        state.particles = theme && theme in THEMES
          ? buildParticles(theme as ThemeKey, canvas.width, canvas.height)
          : [];
        // Keep body bg in sync so scroll areas beyond the canvas match the theme
        if (theme && SEASONAL_THEMES[theme as ThemeKey]) {
          const T = getLightMode() ? LIGHT_BG[theme as ThemeKey] : MOBILE_BG[theme as ThemeKey];
          document.body.style.backgroundColor = getLightMode() ? (getLightModeBase() || T.base) : T.base;
        } else {
          document.body.style.backgroundColor = "";
        }
      }

      const w = canvas.width, h = canvas.height;

      if (theme && theme in THEMES) {
        const isSeasonal = (theme as ThemeKey) in SEASONAL_THEMES;
        const hasMedia = (() => {
          try {
            const raw = localStorage.getItem("atheles-bg-media");
            if (!raw) return false;
            const { url } = JSON.parse(raw) as { url?: string };
            return !!(url && url.trim());
          } catch { return false; }
        })();
        if (hasMedia) {
          ctx.clearRect(0, 0, w, h);
        } else if (!isSeasonal) {
          drawGradientBg(ctx, w, h, theme as ThemeKey, getLightMode());
        } else {
          // Seasonal: draw sky gradient as background (canvas is behind all content).
          const T = getLightMode() ? LIGHT_BG[theme as ThemeKey] : MOBILE_BG[theme as ThemeKey];
          const isLight = getLightMode();
          const seasonalBase = isLight ? (getLightModeBase() || T.base) : T.base;
          if (T.sky && !isLight) {
            const sg = ctx.createLinearGradient(0, 0, 0, h);
            for (const [r, g, b, a, pos] of T.sky) sg.addColorStop(pos, `rgba(${r},${g},${b},${a})`);
            ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
          } else {
            ctx.fillStyle = seasonalBase; ctx.fillRect(0, 0, w, h);
          }
        }
        state.time += 0.018;
        state.mx += (state.targetMx - state.mx) * 0.04;
        state.my += (state.targetMy - state.my) * 0.04;
        // On mobile, skip atmospheric overlays for seasonal themes (address-bar
        // changes make them jump). On desktop draw them for all themes.
        if (!isTouch || !isSeasonal || theme === "blackfriday") {
          drawThemeEffects(ctx, w, h, theme as ThemeKey, state.time, state.mx, state.my);
        }
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      if (state.particles.length === 0) return;

      const cfg = THEMES[theme as ThemeKey];

      const isFalling = cfg.gravY > 0;
      const isRising  = cfg.gravY < 0;

      for (const p of state.particles) {
        p.x += p.vx;

        if (isFalling || isRising) {
          p.y += p.vy;
          if (p.shape === "snow" || p.shape === "petal") {
            p.x += Math.sin(state.time * p.swayFreq + p.phase) * p.swayAmp;
          }
          if (isFalling && p.y > h + p.r + (p.len || 0)) {
            p.y = -p.r - (p.len || 0);
            p.x = Math.random() * w;
          } else if (isRising && p.y < -p.r * 2) {
            p.y = h + p.r * 2;
            p.x = Math.random() * w;
          }
          if (p.x < -40) p.x = w + 40;
          if (p.x > w + 40) p.x = -40;
        } else {
          // Sinusoidal sway for lively floating motion
          p.y += p.vy + Math.sin(state.time * p.swayFreq + p.phase) * p.swayAmp * 0.12;
          p.x += Math.cos(state.time * p.swayFreq * 0.7 + p.phase) * p.swayAmp * 0.06;
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20;
          if (p.y > h + 20) p.y = -20;
        }

        if (p.shape !== "snow") p.rotation += p.rotSpeed;

        p.alpha += (p.targetAlpha - p.alpha) * p.fadeSpeed;
        if (Math.abs(p.alpha - p.targetAlpha) < 0.005) {
          p.targetAlpha = cfg.minAlpha + Math.random() * (cfg.maxAlpha - cfg.minAlpha);
        }

        const [r, g, b] = p.color;
        const alphaStr = p.alpha.toFixed(3);

        if (p.shape === "rain") {
          const tailX = p.x - (p.vx / p.vy) * p.len;
          const tailY = p.y - p.len;
          const sg = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
          sg.addColorStop(0,   `rgba(${r},${g},${b},0)`);
          sg.addColorStop(0.45,`rgba(${r},${g},${b},${(p.alpha * 0.32).toFixed(3)})`);
          sg.addColorStop(1,   `rgba(${r},${g},${b},${alphaStr})`);
          ctx.strokeStyle = sg;
          ctx.lineWidth = p.r * 0.85;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.shape === "snow") {
          ctx.strokeStyle = `rgba(${r},${g},${b},${alphaStr})`;
          ctx.lineWidth = Math.max(0.6, p.r * 0.30);
          if (p.r < 2) {
            ctx.fillStyle = `rgba(${r},${g},${b},${alphaStr})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawSnowflake(ctx, p.x, p.y, p.r, state.time * 0.3 + p.phase);
          }
        } else if (p.shape === "heart") {
          ctx.fillStyle = `rgba(${r},${g},${b},${alphaStr})`;
          drawHeart(ctx, p.x, p.y, p.r, p.rotation);
          ctx.fill();
        } else if (p.shape === "petal") {
          ctx.fillStyle = `rgba(${r},${g},${b},${alphaStr})`;
          drawPetal(ctx, p.x, p.y, p.r, p.rotation);
          ctx.fill();
        } else if (p.shape === "star") {
          ctx.fillStyle = `rgba(${r},${g},${b},${alphaStr})`;
          drawStar(ctx, p.x, p.y, p.r, p.rotation);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${r},${g},${b},${alphaStr})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const TARGET_MS = 1000 / 30;
    let lastFrameTime = 0;
    const loop = (ts: number) => {
      state.animId = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (ts - lastFrameTime < TARGET_MS) return;
      lastFrameTime = ts;
      renderFrame();
    };

    renderFrame();
    state.animId = requestAnimationFrame(loop);

    const onBgChange = () => {
      const t = getTheme();
      if (t === state.theme) return;
      state.theme = t;
      state.particles = t && t in THEMES
        ? buildParticles(t as ThemeKey, canvas.width, canvas.height)
        : [];
      renderFrame();
    };
    window.addEventListener("atheles-bg-change", onBgChange);
    window.addEventListener("atheles-seasonal-bg-change", onBgChange);

    const onColorModeChange = () => { renderFrame(); };
    window.addEventListener("atheles-color-mode-change", onColorModeChange);

    const onMouseMove = (e: MouseEvent) => {
      state.targetMx = e.clientX / (canvas.width  || window.innerWidth);
      state.targetMy = e.clientY / (canvas.height || window.innerHeight);
    };
    window.addEventListener("mousemove", onMouseMove);

    return () => {
      cancelAnimationFrame(state.animId);
      if (resizeTimer) clearTimeout(resizeTimer);
      if (roTimer) clearTimeout(roTimer);
      window.removeEventListener("resize", resize);
      if (!isTouch) {
        window.visualViewport?.removeEventListener("resize", resize);
      }
      window.removeEventListener("atheles-bg-change", onBgChange);
      window.removeEventListener("atheles-seasonal-bg-change", onBgChange);
      window.removeEventListener("atheles-color-mode-change", onColorModeChange);
      window.removeEventListener("mousemove", onMouseMove);
      canvas.style.willChange = "auto";
      document.body.style.backgroundColor = "";
    };
  }, [prefersReducedMotion, buildParticles]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed animate-canvas-reveal"
      style={{ zIndex: 0, transform: "translateZ(0)", WebkitBackfaceVisibility: "hidden", backfaceVisibility: "hidden" }}
    />
  );
}

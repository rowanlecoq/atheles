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
};

const THEMES = {
  gold: {
    count: 55, shape: "star" as ParticleShape,
    colors: [[255,215,50],[235,180,10],[255,245,120],[215,165,0],[255,230,80]] as [number,number,number][],
    minR: 1.2, maxR: 4.2, minAlpha: 0.06, maxAlpha: 0.88, speed: 0.07, gravY: 0,
  },
  water: {
    count: 48, shape: "circle" as ParticleShape,
    colors: [[0,240,255],[0,200,245],[80,235,255],[0,215,235],[40,230,255]] as [number,number,number][],
    minR: 1.0, maxR: 3.8, minAlpha: 0.10, maxAlpha: 0.70, speed: 0.14, gravY: 0,
  },
  tropical: {
    count: 52, shape: "circle" as ParticleShape,
    colors: [[20,255,120],[0,220,255],[255,200,10],[100,255,180],[255,120,10],[0,240,160]] as [number,number,number][],
    minR: 1.2, maxR: 4.2, minAlpha: 0.08, maxAlpha: 0.72, speed: 0.17, gravY: 0,
  },
  midnight: {
    count: 78, shape: "star" as ParticleShape,
    colors: [[200,100,255],[150,80,255],[255,140,255],[170,170,255],[220,120,255],[180,100,255]] as [number,number,number][],
    minR: 0.8, maxR: 4.2, minAlpha: 0.06, maxAlpha: 0.95, speed: 0.04, gravY: 0,
  },
  sunset: {
    count: 52, shape: "star" as ParticleShape,
    colors: [[255,80,160],[255,100,30],[220,60,255],[255,180,30],[255,50,120],[255,140,80]] as [number,number,number][],
    minR: 1.0, maxR: 4.2, minAlpha: 0.06, maxAlpha: 0.86, speed: 0.08, gravY: 0,
  },
  snow: {
    count: 85, shape: "snow" as ParticleShape,
    colors: [[255,255,255],[220,236,255],[195,215,255],[240,250,255]] as [number,number,number][],
    minR: 1.0, maxR: 4.8, minAlpha: 0.35, maxAlpha: 0.95, speed: 0.09, gravY: 0.38,
  },
  hearts: {
    count: 36, shape: "heart" as ParticleShape,
    colors: [[255,80,130],[255,120,165],[255,50,105],[255,170,200],[235,30,80],[255,210,225]] as [number,number,number][],
    minR: 3.5, maxR: 9.5, minAlpha: 0.28, maxAlpha: 0.88, speed: 0.06, gravY: -0.24,
  },
  rain: {
    count: 95, shape: "rain" as ParticleShape,
    colors: [[130,175,235],[108,155,215],[90,138,205],[150,195,245]] as [number,number,number][],
    minR: 1, maxR: 1.5, minAlpha: 0.22, maxAlpha: 0.65, speed: 0.0, gravY: 3.2,
  },
  rainbow: {
    count: 65, shape: "circle" as ParticleShape,
    colors: [[255,80,80],[255,168,28],[255,238,0],[60,228,70],[28,168,255],[148,80,255],[255,80,205]] as [number,number,number][],
    minR: 2.2, maxR: 5.5, minAlpha: 0.18, maxAlpha: 0.80, speed: 0.15, gravY: 0,
  },
  halloween: {
    count: 58, shape: "star" as ParticleShape,
    colors: [[255,110,0],[200,0,250],[255,150,0],[140,0,210],[255,75,0],[210,80,255]] as [number,number,number][],
    minR: 1.5, maxR: 5.8, minAlpha: 0.08, maxAlpha: 0.80, speed: 0.06, gravY: 0,
  },
  summer: {
    count: 55, shape: "star" as ParticleShape,
    colors: [[255,230,0],[255,200,20],[255,255,100],[245,170,0],[255,250,80]] as [number,number,number][],
    minR: 1.2, maxR: 4.2, minAlpha: 0.06, maxAlpha: 0.86, speed: 0.08, gravY: 0,
  },
  stpatricks: {
    count: 50, shape: "circle" as ParticleShape,
    colors: [[0,210,70],[40,240,100],[190,180,0],[0,180,60],[230,220,0]] as [number,number,number][],
    minR: 1.2, maxR: 4.0, minAlpha: 0.08, maxAlpha: 0.75, speed: 0.08, gravY: 0,
  },
  blackfriday: {
    count: 65, shape: "star" as ParticleShape,
    colors: [[255,215,50],[255,255,200],[210,180,80],[255,240,120],[255,200,30]] as [number,number,number][],
    minR: 1.2, maxR: 4.5, minAlpha: 0.06, maxAlpha: 0.84, speed: 0.12, gravY: 0,
  },
} as const;

type ThemeKey = keyof typeof THEMES;

type RLayer = readonly [number,number,number,number,number,number,number,number,number];
type LStop  = readonly [number,number,number,number,number];

const MOBILE_BG: Record<ThemeKey, { base: string; radial: RLayer[]; linear?: LStop[] }> = {
  gold: { base: "#160a00", radial: [
    [0.50, 0.65, 1.50, 0.85, 215,165, 20, 0.58, 0.80],
    [0.50, 0.46, 0.90, 0.75, 240,195, 50, 0.52, 0.68],
    [0.28, 0.28, 0.70, 0.58, 255,215, 80, 0.44, 0.62],
    [0.74, 0.62, 0.58, 0.62, 200,150, 10, 0.48, 0.65],
    [0.50, 0.90, 1.10, 0.42, 190,130,  5, 0.38, 0.55],
  ]},
  water: { base: "#001428", radial: [
    [0.50, 1.20, 1.08, 0.44,   0,120,220, 0.42, 0.50],
    [0.50, 0.65, 0.72, 0.56,   0,180,230, 0.50, 0.58],
    [0.50, 0.46, 0.60, 0.60,  40,230,255, 0.56, 0.58],
    [0.74, 0.60, 0.65, 0.72,   0,120,215, 0.46, 0.62],
    [0.26, 0.30, 0.75, 0.65,  20,195,240, 0.50, 0.62],
  ]},
  tropical: { base: "#001a06", radial: [
    [0.50, 0.90, 1.25, 0.55,   0,160, 70, 0.52, 0.60],
    [0.82, 0.72, 0.76, 0.58, 255,195, 20, 0.54, 0.56],
    [0.50, 0.46, 0.72, 0.72,   0,180,100, 0.50, 0.56],
    [0.44, 0.18, 0.72, 0.76, 255,175,  5, 0.52, 0.58],
    [0.16, 0.64, 0.86, 0.72,   0,155, 80, 0.60, 0.58],
    [0.76, 0.88, 0.68, 0.56, 255,170,  8, 0.50, 0.56],
  ]},
  midnight: { base: "#06001e", radial: [
    [0.12, 0.10, 0.68, 0.60,  80, 10,230, 0.50, 0.70],
    [0.42, 0.24, 0.75, 0.68, 120, 20,255, 0.46, 0.74],
    [0.76, 0.46, 0.80, 0.72,  10, 40,230, 0.52, 0.74],
    [0.86, 0.78, 0.65, 0.62,  90, 10,240, 0.46, 0.68],
    [0.18, 0.74, 0.66, 0.62,  40,  0,210, 0.42, 0.68],
    [0.50, 0.38, 0.72, 0.65, 140, 30,255, 0.40, 0.65],
    [0.60, 0.90, 0.60, 0.54,  70,  5,220, 0.44, 0.65],
  ]},
  sunset: { base: "#1a0010", radial: [
    [0.50, 1.20, 1.15, 0.44, 255,140, 10, 0.50, 0.48],
    [0.16, 0.08, 0.60, 0.56, 160, 40,245, 0.72, 0.60],
    [0.84, 0.24, 0.70, 0.60, 255, 70,155, 0.74, 0.60],
    [0.12, 0.52, 0.65, 0.60, 230, 30,130, 0.65, 0.56],
    [0.84, 0.68, 0.60, 0.60, 255, 90,165, 0.60, 0.56],
    [0.50, 0.50, 1.05, 0.32, 255,110, 15, 0.52, 0.56],
  ], linear: [
    [150, 40,245, 0.36, 0.00],
    [150, 40,245, 0.00, 0.30],
    [255,110, 15, 0.00, 0.65],
    [255,140, 10, 0.28, 1.00],
  ]},
  snow: { base: "#040e28", radial: [
    [0.50, 1.20, 1.12, 0.46,  30, 80,210, 0.42, 0.52],
    [0.50, 0.52, 0.82, 0.72,  50,115,240, 0.50, 0.62],
    [0.18, 0.28, 0.68, 0.62,  70,140,255, 0.46, 0.65],
    [0.82, 0.38, 0.68, 0.68,  40, 95,230, 0.42, 0.62],
    [0.50, 0.14, 0.72, 0.58,  85,155,255, 0.38, 0.60],
  ]},
  hearts: { base: "#1a0010", radial: [
    [0.50, 0.90, 1.08, 0.46, 240, 15, 85, 0.52, 0.52],
    [0.50, 0.48, 0.78, 0.70, 255, 50,115, 0.60, 0.62],
    [0.18, 0.32, 0.68, 0.62, 255, 75,135, 0.52, 0.60],
    [0.82, 0.54, 0.62, 0.68, 240, 28,100, 0.56, 0.62],
    [0.50, 0.16, 0.74, 0.60, 255, 55,125, 0.46, 0.58],
  ]},
  rain: { base: "#060c1e", radial: [
    [0.50, 1.18, 1.02, 0.44,  40, 85,185, 0.40, 0.50],
    [0.50, 0.52, 0.80, 0.68,  55,105,210, 0.46, 0.60],
    [0.22, 0.32, 0.62, 0.60,  65,118,222, 0.40, 0.62],
    [0.78, 0.44, 0.60, 0.65,  48, 95,205, 0.40, 0.60],
    [0.50, 0.10, 0.68, 0.54,  75,132,230, 0.36, 0.56],
  ]},
  rainbow: { base: "#0c0018", radial: [
    [0.12, 0.28, 0.58, 0.58, 255, 55, 55, 0.50, 0.60],
    [0.35, 0.20, 0.58, 0.58, 255,165, 15, 0.46, 0.58],
    [0.58, 0.26, 0.58, 0.58,  40,218, 60, 0.46, 0.58],
    [0.80, 0.38, 0.58, 0.62,  18,162,255, 0.50, 0.60],
    [0.62, 0.64, 0.58, 0.62, 148, 60,255, 0.50, 0.62],
    [0.26, 0.70, 0.58, 0.60, 255, 55,185, 0.46, 0.60],
    [0.50, 0.44, 0.82, 0.82, 155, 50,255, 0.38, 0.70],
  ]},
  halloween: { base: "#0e0400", radial: [
    [0.50, 0.90, 1.08, 0.46, 255, 88,  0, 0.52, 0.52],
    [0.50, 0.48, 0.80, 0.70, 210,  0,250, 0.56, 0.62],
    [0.16, 0.32, 0.68, 0.62, 255,118,  0, 0.48, 0.60],
    [0.84, 0.54, 0.65, 0.68, 170,  0,240, 0.52, 0.62],
    [0.50, 0.16, 0.74, 0.60, 255, 75,  0, 0.44, 0.58],
    [0.28, 0.70, 0.62, 0.62, 190,  0,220, 0.46, 0.60],
  ]},
  summer: { base: "#1a0800", radial: [
    [0.50, 0.65, 1.52, 0.84, 255,175, 10, 0.60, 0.80],
    [0.50, 0.44, 0.92, 0.76, 255,215, 40, 0.56, 0.68],
    [0.28, 0.28, 0.68, 0.58, 255,195, 60, 0.50, 0.62],
    [0.74, 0.62, 0.60, 0.64, 240,155, 10, 0.54, 0.65],
    [0.50, 0.90, 1.12, 0.42, 255,135,  0, 0.48, 0.52],
  ]},
  stpatricks: { base: "#001a04", radial: [
    [0.50, 0.65, 1.22, 0.82,   5,145, 40, 0.56, 0.82],
    [0.50, 0.44, 0.82, 0.70,  25,185, 60, 0.60, 0.68],
    [0.28, 0.28, 0.62, 0.58,  55,205, 80, 0.48, 0.62],
    [0.74, 0.62, 0.58, 0.60, 165,155,  0, 0.48, 0.65],
    [0.18, 0.74, 0.68, 0.60,   0,125, 30, 0.52, 0.65],
  ]},
  blackfriday: { base: "#0a0800", radial: [
    [0.50, 0.65, 1.22, 0.82, 210,165, 15, 0.42, 0.82],
    [0.50, 0.44, 0.82, 0.70, 230,190, 50, 0.38, 0.70],
    [0.28, 0.28, 0.62, 0.58, 245,215, 70, 0.32, 0.65],
    [0.74, 0.62, 0.58, 0.60, 195,148,  8, 0.36, 0.65],
    [0.50, 0.90, 1.00, 0.40, 180,130,  0, 0.30, 0.52],
  ]},
};

const LIGHT_BG: Record<ThemeKey, { base: string; radial: RLayer[]; linear?: LStop[] }> = {
  gold: { base: "#2a1800", radial: [
    [0.50, 0.65, 1.50, 0.82, 190,158, 88, 0.36, 0.88],
    [0.50, 0.46, 0.90, 0.74, 215,185,122, 0.52, 0.72],
    [0.30, 0.30, 0.65, 0.55, 235,205,145, 0.26, 0.65],
    [0.72, 0.60, 0.55, 0.60, 200,165, 95, 0.28, 0.68],
  ]},
  water: { base: "#081e30", radial: [
    [0.50, 1.25, 1.05, 0.42,  18,100,205, 0.24, 0.48],
    [0.50, 0.68, 0.68, 0.52,   0,162,205, 0.28, 0.56],
    [0.50, 0.48, 0.58, 0.58,  42,215,245, 0.30, 0.56],
    [0.72, 0.62, 0.62, 0.72,  18,105,205, 0.42, 0.62],
    [0.28, 0.32, 0.72, 0.62,  30,185,228, 0.48, 0.62],
  ]},
  tropical: { base: "#081f0f", radial: [
    [0.50, 0.88, 1.22, 0.52,  10,132, 72, 0.40, 0.60],
    [0.80, 0.70, 0.74, 0.56, 255,192, 48, 0.44, 0.56],
    [0.50, 0.46, 0.70, 0.70,  12,158,105, 0.40, 0.56],
    [0.46, 0.20, 0.70, 0.74, 255,172,  8, 0.44, 0.58],
    [0.18, 0.62, 0.84, 0.70,   8,140, 80, 0.52, 0.58],
    [0.74, 0.86, 0.66, 0.54, 255,165, 15, 0.40, 0.56],
  ]},
  midnight: { base: "#100828", radial: [
    [0.12, 0.10, 0.65, 0.58,  52, 15,208, 0.34, 0.72],
    [0.42, 0.26, 0.72, 0.66,  98, 25,238, 0.30, 0.76],
    [0.74, 0.48, 0.76, 0.70,  12, 50,215, 0.38, 0.76],
    [0.84, 0.76, 0.62, 0.60,  78, 18,222, 0.34, 0.72],
    [0.20, 0.72, 0.64, 0.60,  35,  8,188, 0.28, 0.70],
    [0.50, 0.40, 0.70, 0.62, 115, 38,245, 0.24, 0.68],
    [0.60, 0.88, 0.58, 0.52,  60, 12,205, 0.30, 0.68],
  ]},
  sunset: { base: "#1e0812", radial: [
    [0.50, 1.20, 1.12, 0.42, 255,142, 18, 0.38, 0.48],
    [0.18, 0.10, 0.58, 0.54, 148, 48,238, 0.80, 0.60],
    [0.80, 0.26, 0.68, 0.58, 255, 78,152, 0.82, 0.60],
    [0.14, 0.50, 0.62, 0.58, 222, 36,122, 0.70, 0.56],
    [0.82, 0.66, 0.58, 0.58, 255,102,162, 0.58, 0.56],
    [0.50, 0.52, 1.02, 0.30, 252,115, 20, 0.44, 0.56],
  ], linear: [
    [148, 48,238, 0.46, 0.00],
    [148, 48,238, 0.00, 0.35],
    [252,115, 20, 0.00, 0.68],
    [255,142, 18, 0.34, 1.00],
  ]},
  snow: { base: "#0e1e38", radial: [
    [0.50, 1.20, 1.10, 0.45,  40, 90,205, 0.22, 0.50],
    [0.50, 0.55, 0.80, 0.70,  60,120,230, 0.28, 0.60],
    [0.20, 0.30, 0.65, 0.60,  80,145,250, 0.26, 0.65],
    [0.80, 0.40, 0.65, 0.65,  50,100,220, 0.22, 0.62],
    [0.50, 0.15, 0.70, 0.55,  90,160,255, 0.20, 0.60],
  ]},
  hearts: { base: "#200010", radial: [
    [0.50, 0.90, 1.05, 0.45, 220, 20, 80, 0.32, 0.52],
    [0.50, 0.50, 0.75, 0.68, 255, 55,110, 0.38, 0.62],
    [0.20, 0.35, 0.65, 0.60, 255, 80,130, 0.32, 0.60],
    [0.80, 0.55, 0.60, 0.65, 230, 35, 95, 0.36, 0.62],
    [0.50, 0.18, 0.72, 0.58, 255, 60,120, 0.26, 0.58],
  ]},
  rain: { base: "#0a1020", radial: [
    [0.50, 1.15, 1.00, 0.42,  50, 90,180, 0.20, 0.48],
    [0.50, 0.55, 0.78, 0.65,  60,105,200, 0.22, 0.58],
    [0.25, 0.35, 0.60, 0.58,  70,120,215, 0.20, 0.60],
    [0.75, 0.45, 0.58, 0.62,  55, 98,195, 0.20, 0.58],
    [0.50, 0.12, 0.65, 0.52,  80,135,225, 0.16, 0.55],
  ]},
  rainbow: { base: "#120415", radial: [
    [0.15, 0.30, 0.55, 0.55, 255, 60, 60, 0.28, 0.60],
    [0.38, 0.22, 0.55, 0.55, 255,170, 20, 0.26, 0.58],
    [0.60, 0.28, 0.55, 0.55,  50,220, 70, 0.26, 0.58],
    [0.78, 0.40, 0.55, 0.60,  25,165,255, 0.28, 0.60],
    [0.60, 0.65, 0.55, 0.60, 155, 70,255, 0.28, 0.62],
    [0.28, 0.72, 0.55, 0.58, 255, 60,185, 0.26, 0.60],
    [0.50, 0.45, 0.80, 0.80, 160, 60,255, 0.16, 0.70],
  ]},
  halloween: { base: "#180420", radial: [
    [0.50, 0.90, 1.05, 0.45, 255, 90,  0, 0.32, 0.52],
    [0.50, 0.50, 0.78, 0.68, 200,  0,245, 0.36, 0.62],
    [0.18, 0.35, 0.65, 0.60, 255,120,  0, 0.28, 0.60],
    [0.82, 0.55, 0.62, 0.65, 160,  0,230, 0.32, 0.62],
    [0.50, 0.18, 0.72, 0.58, 255, 80,  0, 0.22, 0.58],
    [0.30, 0.70, 0.60, 0.60, 180,  0,210, 0.26, 0.60],
  ]},
  summer: { base: "#1a0e00", radial: [
    [0.50, 0.65, 1.50, 0.82, 255,180, 20, 0.36, 0.88],
    [0.50, 0.46, 0.90, 0.74, 255,220, 60, 0.46, 0.72],
    [0.30, 0.30, 0.65, 0.55, 255,200, 80, 0.26, 0.65],
    [0.72, 0.60, 0.55, 0.60, 230,160, 20, 0.28, 0.68],
    [0.50, 0.90, 1.10, 0.40, 255,140,  0, 0.30, 0.50],
  ]},
  stpatricks: { base: "#081508", radial: [
    [0.50, 0.65, 1.20, 0.80,  10,140, 40, 0.36, 0.85],
    [0.50, 0.46, 0.80, 0.68,  30,180, 60, 0.42, 0.70],
    [0.30, 0.30, 0.60, 0.55,  60,200, 80, 0.24, 0.62],
    [0.72, 0.60, 0.55, 0.58, 160,150,  0, 0.22, 0.65],
    [0.20, 0.72, 0.65, 0.58,   0,120, 30, 0.28, 0.65],
  ]},
  blackfriday: { base: "#0a0a00", radial: [
    [0.50, 0.65, 1.20, 0.80, 200,160, 20, 0.20, 0.85],
    [0.50, 0.46, 0.80, 0.68, 220,185, 60, 0.18, 0.72],
    [0.30, 0.30, 0.60, 0.55, 240,210, 80, 0.14, 0.65],
    [0.72, 0.60, 0.55, 0.58, 190,145, 10, 0.16, 0.65],
  ]},
};

function drawGradientBg(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, lightMode: boolean) {
  const T = lightMode ? LIGHT_BG[theme] : MOBILE_BG[theme];
  ctx.fillStyle = T.base;
  ctx.fillRect(0, 0, w, h);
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

const BLUR_OFFSETS = [-18,-12,-6,0,6,12,18] as const;
const BLUR_WEIGHTS = [0.25,0.55,0.82,1.0,0.82,0.55,0.25] as const;
const BLUR_WEIGHT_SUM = BLUR_WEIGHTS.reduce((s,w) => s+w, 0);

function drawBeam(
  ctx: CanvasRenderingContext2D, w: number,
  cx: number, cy: number, angle: number, stripH: number, opacity: number,
  rgbaEdge: (o: number) => string, rgbaMid: (o: number) => string, hasFilter: boolean,
) {
  if (hasFilter) {
    ctx.save();
    ctx.translate(w * cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-w * 1.5, 0, w * 1.5, 0);
    g.addColorStop(0, "transparent"); g.addColorStop(0.1, rgbaEdge(opacity));
    g.addColorStop(0.5, rgbaMid(opacity * 1.35)); g.addColorStop(0.9, rgbaEdge(opacity));
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g; ctx.fillRect(-w * 1.5, -stripH / 2, w * 3, stripH);
    ctx.restore();
  } else {
    for (let p = 0; p < 7; p++) {
      const o = opacity * (BLUR_WEIGHTS[p]! / BLUR_WEIGHT_SUM);
      ctx.save();
      ctx.translate(w * cx, cy + BLUR_OFFSETS[p]!);
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(-w * 1.5, 0, w * 1.5, 0);
      g.addColorStop(0, "transparent"); g.addColorStop(0.1, rgbaEdge(o));
      g.addColorStop(0.5, rgbaMid(o * 1.35)); g.addColorStop(0.9, rgbaEdge(o));
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g; ctx.fillRect(-w * 1.5, -stripH / 2, w * 3, stripH);
      ctx.restore();
    }
  }
}

function drawRays(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, time: number) {
  const hasFilter = "filter" in ctx;
  if (hasFilter) ctx.filter = "blur(20px)";

  const beamSets: Record<string, Array<[string, string]>> = {
    water:    [["34,211,238","6,182,212"],["34,211,238","6,182,212"],["34,211,238","6,182,212"],
               ["0,200,250","10,170,220"],["50,220,255","0,185,230"],["34,211,238","6,182,212"],
               ["20,195,245","0,160,210"],["60,225,255","10,195,238"]],
    tropical: [["16,185,129","12,160,110"],["245,158,11","220,135,8"],["0,210,175","0,185,152"],
               ["255,185,0","230,160,0"],["20,220,140","15,195,120"],["255,170,10","228,145,8"],
               ["0,225,180","0,200,160"],["250,165,5","225,142,5"]],
    sunset:   [["147,51,234","120,30,210"],["255,80,150","230,55,125"],["255,130,60","230,105,35"],
               ["165,60,245","140,38,220"],["255,90,160","230,65,135"],["255,145,70","230,120,45"],
               ["155,45,240","130,22,215"],["255,70,140","230,48,118"]],
    gold:     [["222,194,128","192,162,88"],["215,188,118","185,155,80"],["228,200,135","198,168,95"],
               ["210,178,108","182,148,70"],["232,205,140","202,172,98"],["218,192,122","188,160,84"],
               ["225,197,130","195,165,90"],["220,190,120","190,158,82"]],
    midnight: [["110,40,245","75,15,218"],["80,135,255","45,100,228"],["148,88,252","110,52,225"],
               ["95,25,235","62,0,210"],["85,142,255","50,108,232"],["155,95,255","118,58,230"],
               ["100,30,240","68,5,215"],["90,148,255","55,115,235"]],
    halloween:[["255,100,0","220,65,0"],["190,0,240","155,0,205"],["255,135,0","220,100,0"],
               ["200,10,250","165,0,215"],["255,80,0","218,45,0"],["180,0,235","148,0,200"],
               ["255,118,0","220,82,0"],["195,5,245","160,0,210"]],
    summer:     [["255,220,20","230,180,10"],["255,200,30","230,160,15"],["255,240,60","230,200,30"],
                 ["245,180,10","215,145, 5"],["255,215,40","230,175,20"],["250,190,20","220,155,10"],
                 ["255,230,50","230,190,25"],["248,210,25","218,170,12"]],
    stpatricks: [["30,200,70","20,165,55"],["150,150,0","130,125,0"],["40,210,80","30,175,62"],
                 ["160,155,0","140,130,0"],["35,205,75","25,170,58"],["155,152,0","135,128,0"],
                 ["38,208,78","28,172,60"],["158,154,0","138,130,0"]],
    blackfriday:[["220,185,50","195,158,30"],["215,180,45","190,152,25"],["225,190,55","200,162,35"],
                 ["210,175,40","185,148,22"],["228,192,58","202,165,38"],["218,183,48","192,155,28"],
                 ["222,187,52","197,160,32"],["212,178,42","188,150,25"]],
  };

  const makeBeamSet = (key: string) => {
    const set = beamSets[key];
    if (!set) return;
    for (let i = 0; i < 8; i++) {
      const angle  = (-10 + i * 3) * (Math.PI / 180);
      const stripH = 24 + (i % 4) * 10;
      const opacity = 0.055 + (i % 3) * 0.020;
      const cy = h * (0.05 + i * 0.12) + Math.sin(time * 0.35 + i * 1.2) * 18;
      const [eRgb, mRgb] = set[i]!;
      drawBeam(ctx, w, 0.5, cy, angle, stripH, opacity,
        (o) => `rgba(${eRgb},${o.toFixed(4)})`,
        (o) => `rgba(${mRgb},${o.toFixed(4)})`,
        hasFilter);
    }
  };

  if (theme in beamSets) makeBeamSet(theme);

  if (theme === "water" || theme === "sunset") {
    const fillDefs = theme === "water"
      ? [[0.10, 0.80, 8, 16, 0.042, "34,211,238", "6,182,212"],
         [0.06, 0.90, 10, 20, 0.046, "34,211,238", "6,182,212"],
         [0.15, 0.96, 11, 14, 0.036, "34,211,238", "6,182,212"]] as const
      : [[0.10, 0.80, 6, 16, 0.042, "255,130,60", "230,105,35"],
         [0.06, 0.90, 8, 20, 0.046, "255,80,150", "230,55,125"],
         [0.15, 0.96, 10, 14, 0.036, "255,130,60", "230,105,35"]] as const;
    for (const [cx, cyF, deg, sH, op, eRgb, mRgb] of fillDefs) {
      const cy = h * (cyF as number) + Math.sin(time * 0.30 + (cx as number) * 10) * 8;
      drawBeam(ctx, w, cx as number, cy, (deg as number) * (Math.PI / 180), sH as number, op as number,
        (o) => `rgba(${eRgb},${o.toFixed(4)})`,
        (o) => `rgba(${mRgb},${o.toFixed(4)})`,
        hasFilter);
    }
  }

  if (hasFilter) ctx.filter = "none";
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, rotation: number) {
  const inner = r * 0.35;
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
    const b1x = cos * r * 0.5, b1y = sin * r * 0.5;
    const ba = angle + Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(b1x, b1y);
    ctx.lineTo(b1x + Math.cos(ba) * r * 0.3, b1y + Math.sin(ba) * r * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(b1x, b1y);
    ctx.lineTo(b1x + Math.cos(angle - Math.PI / 3) * r * 0.3, b1y + Math.sin(angle - Math.PI / 3) * r * 0.3);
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
  }>({ particles: [], animId: 0, theme: null, time: 0 });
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

    return Array.from({ length: total }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const color = cfg.colors[i % cfg.colors.length]!;
      const baseVy = isFalling ? cfg.gravY * (0.5 + Math.random() * 0.8) : isRising ? cfg.gravY * (0.5 + Math.random() * 0.8) : 0;
      const isRain = cfg.shape === "rain";
      return {
        x: col * cellW + Math.random() * cellW,
        y: isFalling
          ? Math.random() * h
          : isRising
          ? h - (row * cellH + Math.random() * cellH)
          : row * cellH + Math.random() * cellH,
        vx: isRain ? 0.4 + Math.random() * 0.3 : (Math.random() - 0.5) * cfg.speed,
        vy: isRain ? cfg.gravY * (0.8 + Math.random() * 0.4) : baseVy + (Math.random() - 0.5) * cfg.speed * 0.4,
        r: cfg.minR + Math.random() * (cfg.maxR - cfg.minR),
        alpha: cfg.minAlpha + Math.random() * (cfg.maxAlpha - cfg.minAlpha),
        targetAlpha: cfg.minAlpha + Math.random() * (cfg.maxAlpha - cfg.minAlpha),
        fadeSpeed: 0.003 + Math.random() * 0.010,
        color,
        shape: cfg.shape,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (isRain ? 0 : 0.008),
        phase: Math.random() * Math.PI * 2,
        len: isRain ? 12 + Math.random() * 20 : 0,
      };
    });
  }, []);

  useLayoutEffect(() => {
    if (prefersReducedMotion || isTouch) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const state = stateRef.current;

    const getTheme = () => (document.body.getAttribute("data-bg") || defaultBg || null) as ThemeKey | null;
    const getLightMode = () => document.documentElement.getAttribute("data-color-mode") === "light";

    canvas.style.willChange = "transform";

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let lastW = 0, lastH = 0;
    const resize = () => {
      const newW = document.documentElement.clientWidth;
      const newH = canvas.offsetHeight || window.innerHeight;
      if (Math.abs(newW - lastW) < 30 && Math.abs(newH - lastH) < 150) return;
      canvas.width = newW; canvas.height = newH;
      lastW = newW; lastH = newH;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.theme && state.theme in THEMES) {
          state.particles = buildParticles(state.theme as ThemeKey, canvas.width, canvas.height);
        }
      }, 250);
    };
    resize();
    window.addEventListener("resize", resize);

    const renderFrame = () => {
      const theme = getTheme();

      if (theme !== state.theme) {
        state.theme = theme;
        state.particles = theme && theme in THEMES
          ? buildParticles(theme as ThemeKey, canvas.width, canvas.height)
          : [];
      }

      const w = canvas.width, h = canvas.height;

      if (theme && theme in THEMES) {
        drawGradientBg(ctx, w, h, theme as ThemeKey, getLightMode());
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      if (state.particles.length === 0) return;

      state.time += 0.007;
      const cfg = THEMES[theme as ThemeKey];

      const rayThemes = ["gold","water","tropical","midnight","sunset","halloween","summer","stpatricks","blackfriday"];
      if (rayThemes.includes(theme as string)) {
        drawRays(ctx, w, h, theme as ThemeKey, state.time);
      }

      const isFalling = cfg.gravY > 0;
      const isRising  = cfg.gravY < 0;

      for (const p of state.particles) {
        p.x += p.vx;

        if (isFalling || isRising) {
          p.y += p.vy;
          if (p.shape === "snow" || p.shape === "petal") {
            p.x += Math.sin(state.time * 0.8 + p.phase) * 0.3;
          }
          if (isFalling && p.y > h + p.r + (p.len || 0)) {
            p.y = -p.r - (p.len || 0);
            p.x = Math.random() * w;
          } else if (isRising && p.y < -p.r * 2) {
            p.y = h + p.r * 2;
            p.x = Math.random() * w;
          }
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
        } else {
          p.y += p.vy + Math.sin(state.time + p.phase) * 0.08;
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20;
          if (p.y > h + 20) p.y = -20;
        }

        if (p.shape !== "snow") p.rotation += p.rotSpeed;

        p.alpha += (p.targetAlpha - p.alpha) * p.fadeSpeed;
        if (Math.abs(p.alpha - p.targetAlpha) < 0.004) {
          p.targetAlpha = cfg.minAlpha + Math.random() * (cfg.maxAlpha - cfg.minAlpha);
        }

        const [r, g, b] = p.color;
        const alphaStr = p.alpha.toFixed(3);

        if (p.shape === "rain") {
          ctx.strokeStyle = `rgba(${r},${g},${b},${alphaStr})`;
          ctx.lineWidth = p.r;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * p.len / p.vy, p.y - p.len);
          ctx.stroke();
        } else if (p.shape === "snow") {
          ctx.strokeStyle = `rgba(${r},${g},${b},${alphaStr})`;
          ctx.lineWidth = Math.max(0.5, p.r * 0.25);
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

    const onColorModeChange = () => { renderFrame(); };
    window.addEventListener("atheles-color-mode-change", onColorModeChange);

    return () => {
      cancelAnimationFrame(state.animId);
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("atheles-bg-change", onBgChange);
      window.removeEventListener("atheles-color-mode-change", onColorModeChange);
      canvas.style.willChange = "auto";
    };
  }, [prefersReducedMotion, isTouch, buildParticles]);

  if (prefersReducedMotion || isTouch) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 animate-canvas-reveal"
      style={{ zIndex: 0, transform: "translateZ(0)", WebkitBackfaceVisibility: "hidden", backfaceVisibility: "hidden", height: "100svh" }}
    />
  );
}

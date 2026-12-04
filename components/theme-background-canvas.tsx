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
    colors: [[212,168,52],[238,198,82],[178,132,28],[248,212,105],[222,180,62],[200,155,40]] as [number,number,number][],
    minR: 1.0, maxR: 4.5, minAlpha: 0.08, maxAlpha: 0.60, speed: 0.22, gravY: 0,
  },
  water: {
    count: 80, shape: "circle" as ParticleShape,
    colors: [[38,138,210],[58,162,228],[28,118,192],[78,182,238],[48,152,218],[35,128,200]] as [number,number,number][],
    minR: 0.8, maxR: 4.0, minAlpha: 0.08, maxAlpha: 0.52, speed: 0.38, gravY: -0.08,
  },
  tropical: {
    count: 85, shape: "circle" as ParticleShape,
    colors: [[22,158,98],[32,198,138],[212,168,12],[18,138,82],[198,158,18],[26,182,118]] as [number,number,number][],
    minR: 1.0, maxR: 4.2, minAlpha: 0.07, maxAlpha: 0.55, speed: 0.45, gravY: 0,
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
    count: 110, shape: "snow" as ParticleShape,
    colors: [[255,255,255],[222,238,255],[195,218,255],[238,250,255]] as [number,number,number][],
    minR: 1.0, maxR: 5.0, minAlpha: 0.28, maxAlpha: 0.92, speed: 0.10, gravY: 0.60,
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
    count: 80, shape: "star" as ParticleShape,
    colors: [[198,72,0],[158,0,208],[218,92,0],[138,0,188],[208,68,0],[162,18,212]] as [number,number,number][],
    minR: 1.5, maxR: 6.0, minAlpha: 0.06, maxAlpha: 0.62, speed: 0.18, gravY: 0,
  },
  summer: {
    count: 80, shape: "star" as ParticleShape,
    // Warm orange/peach — distinct from gold theme
    colors: [[255,152,12],[238,118,0],[255,188,48],[218,108,0],[252,168,28]] as [number,number,number][],
    minR: 1.0, maxR: 4.5, minAlpha: 0.06, maxAlpha: 0.58, speed: 0.25, gravY: 0,
  },
  stpatricks: {
    count: 75, shape: "circle" as ParticleShape,
    colors: [[18,138,52],[32,162,68],[12,118,42],[48,182,78],[25,152,60]] as [number,number,number][],
    minR: 1.0, maxR: 4.2, minAlpha: 0.06, maxAlpha: 0.56, speed: 0.25, gravY: 0,
  },
  blackfriday: {
    count: 90, shape: "star" as ParticleShape,
    // Silver-white on dark — premium, not gold
    colors: [[192,198,212],[172,178,202],[212,218,228],[152,158,182],[202,208,222]] as [number,number,number][],
    minR: 0.8, maxR: 4.5, minAlpha: 0.06, maxAlpha: 0.58, speed: 0.35, gravY: 0,
  },
} as const;

type ThemeKey = keyof typeof THEMES;

type RLayer = readonly [number,number,number,number,number,number,number,number,number];
type LStop  = readonly [number,number,number,number,number];

// Soft ambient glows — alpha max 0.22, NOT solid blobs
const MOBILE_BG: Record<ThemeKey, { base: string; radial: RLayer[]; linear?: LStop[]; sky?: LStop[] }> = {
  gold: { base: "#1c0e02", radial: [
    [0.50, 0.70, 1.40, 0.90, 215,162, 18, 0.20, 0.45],
    [0.50, 0.44, 0.88, 0.72, 238,192, 48, 0.17, 0.42],
    [0.25, 0.25, 0.68, 0.56, 252,212, 78, 0.14, 0.40],
    [0.75, 0.60, 0.56, 0.60, 198,148,  8, 0.15, 0.42],
    [0.50, 0.92, 1.08, 0.40, 188,128,  4, 0.12, 0.38],
  ]},
  water: { base: "#020d1c", sky: [
    [125, 198, 235, 1.0, 0.00],
    [ 68, 138, 192, 1.0, 0.26],
    [ 35,  90, 155, 1.0, 0.44],
    [ 15,  56, 112, 1.0, 0.62],
    [  4,  25,  68, 1.0, 1.00],
  ], radial: []},
  tropical: { base: "#021408", radial: [
    [0.50, 0.92, 1.22, 0.54,   0,158, 68, 0.19, 0.44],
    [0.82, 0.70, 0.74, 0.56, 252,192, 18, 0.18, 0.42],
    [0.50, 0.44, 0.70, 0.70,   0,178, 98, 0.18, 0.42],
    [0.44, 0.17, 0.70, 0.74, 252,172,  4, 0.17, 0.42],
    [0.17, 0.62, 0.84, 0.70,   0,152, 78, 0.20, 0.42],
    [0.76, 0.86, 0.66, 0.54, 252,168,  6, 0.16, 0.40],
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
  halloween: { base: "#0e0400", radial: [
    [0.50, 0.92, 1.05, 0.44, 252, 85,  0, 0.20, 0.44],
    [0.50, 0.46, 0.78, 0.68, 208,  0,248, 0.20, 0.44],
    [0.15, 0.30, 0.65, 0.60, 252,115,  0, 0.18, 0.42],
    [0.85, 0.52, 0.62, 0.65, 168,  0,238, 0.19, 0.42],
    [0.50, 0.14, 0.72, 0.58, 252, 72,  0, 0.17, 0.40],
    [0.28, 0.68, 0.60, 0.60, 188,  0,218, 0.16, 0.40],
  ]},
  summer: { base: "#180800", radial: [
    [0.50, 0.62, 1.50, 0.82, 252,172,  8, 0.21, 0.44],
    [0.50, 0.42, 0.90, 0.74, 252,212, 38, 0.18, 0.42],
    [0.26, 0.26, 0.66, 0.56, 252,192, 58, 0.16, 0.40],
    [0.74, 0.60, 0.58, 0.62, 238,152,  8, 0.17, 0.42],
    [0.50, 0.90, 1.10, 0.40, 252,132,  0, 0.14, 0.38],
  ]},
  stpatricks: { base: "#021402", radial: [
    [0.50, 0.65, 1.20, 0.80,   4,142, 38, 0.20, 0.44],
    [0.50, 0.42, 0.80, 0.68,  22,182, 58, 0.22, 0.44],
    [0.26, 0.26, 0.60, 0.56,  52,202, 78, 0.17, 0.42],
    [0.74, 0.60, 0.56, 0.58, 162,152,  0, 0.16, 0.42],
    [0.17, 0.72, 0.65, 0.58,   0,122, 28, 0.18, 0.42],
  ]},
  blackfriday: { base: "#080808", radial: [
    [0.50, 0.65, 1.20, 0.80, 208,162, 12, 0.14, 0.44],
    [0.50, 0.42, 0.80, 0.68, 228,188, 48, 0.12, 0.42],
    [0.26, 0.26, 0.60, 0.56, 242,212, 68, 0.10, 0.40],
    [0.74, 0.60, 0.56, 0.58, 192,145,  6, 0.12, 0.42],
    [0.50, 0.90, 0.98, 0.38, 178,128,  0, 0.10, 0.38],
  ]},
};

const LIGHT_BG: Record<ThemeKey, { base: string; radial: RLayer[]; linear?: LStop[]; sky?: LStop[] }> = {
  gold: { base: "#221202", radial: [
    [0.50, 0.70, 1.40, 0.90, 215,162, 18, 0.24, 0.45],
    [0.50, 0.44, 0.88, 0.72, 238,192, 48, 0.21, 0.42],
    [0.25, 0.25, 0.68, 0.56, 252,212, 78, 0.18, 0.40],
    [0.75, 0.60, 0.56, 0.60, 198,148,  8, 0.19, 0.42],
  ]},
  water: { base: "#061c2e", sky: [
    [132, 205, 238, 1.0, 0.00],
    [ 75, 148, 198, 1.0, 0.26],
    [ 40,  98, 162, 1.0, 0.44],
    [ 18,  62, 118, 1.0, 0.62],
    [  6,  28,  72, 1.0, 1.00],
  ], radial: []},
  tropical: { base: "#081e0a", radial: [
    [0.50, 0.90, 1.20, 0.54,   4,142, 70, 0.22, 0.44],
    [0.80, 0.68, 0.74, 0.56, 252,188, 46, 0.22, 0.42],
    [0.50, 0.44, 0.70, 0.70,   8,159,102, 0.21, 0.42],
    [0.44, 0.17, 0.70, 0.74, 252,169,  7, 0.22, 0.42],
    [0.17, 0.60, 0.84, 0.70,   6,145, 78, 0.24, 0.42],
    [0.74, 0.84, 0.66, 0.54, 252,162, 14, 0.19, 0.40],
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
  halloween: { base: "#160400", radial: [
    [0.50, 0.90, 1.05, 0.44, 252, 85,  0, 0.23, 0.44],
    [0.50, 0.46, 0.78, 0.68, 202,  0,245, 0.24, 0.44],
    [0.15, 0.30, 0.65, 0.60, 252,115,  0, 0.21, 0.42],
    [0.85, 0.52, 0.62, 0.65, 162,  0,232, 0.22, 0.42],
    [0.50, 0.14, 0.72, 0.58, 252, 68,  0, 0.19, 0.40],
    [0.28, 0.68, 0.60, 0.60, 185,  0,212, 0.19, 0.40],
  ]},
  summer: { base: "#1c0c00", radial: [
    [0.50, 0.62, 1.50, 0.82, 252,172,  8, 0.24, 0.44],
    [0.50, 0.42, 0.90, 0.74, 252,212, 38, 0.21, 0.42],
    [0.26, 0.26, 0.66, 0.56, 252,192, 58, 0.19, 0.40],
    [0.74, 0.60, 0.58, 0.62, 238,152,  8, 0.21, 0.42],
    [0.50, 0.90, 1.10, 0.40, 252,132,  0, 0.17, 0.38],
  ]},
  stpatricks: { base: "#061606", radial: [
    [0.50, 0.65, 1.20, 0.80,   4,142, 38, 0.24, 0.44],
    [0.50, 0.42, 0.80, 0.68,  22,182, 58, 0.26, 0.44],
    [0.26, 0.26, 0.60, 0.56,  52,202, 78, 0.21, 0.42],
    [0.74, 0.60, 0.56, 0.58, 162,152,  0, 0.19, 0.42],
    [0.17, 0.72, 0.65, 0.58,   0,122, 28, 0.21, 0.42],
  ]},
  blackfriday: { base: "#0c0c0c", radial: [
    [0.50, 0.65, 1.20, 0.80, 208,162, 12, 0.17, 0.44],
    [0.50, 0.42, 0.80, 0.68, 228,188, 48, 0.14, 0.42],
    [0.26, 0.26, 0.60, 0.56, 242,212, 68, 0.12, 0.40],
    [0.74, 0.60, 0.56, 0.58, 192,145,  6, 0.14, 0.42],
    [0.50, 0.90, 0.98, 0.38, 178,128,  0, 0.11, 0.38],
  ]},
};

function drawGradientBg(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, lightMode: boolean) {
  const T = lightMode ? LIGHT_BG[theme] : MOBILE_BG[theme];
  if (T.sky) {
    const sg = ctx.createLinearGradient(0, 0, 0, h);
    for (const [r, g, b, a, pos] of T.sky) sg.addColorStop(pos, `rgba(${r},${g},${b},${a})`);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = T.base;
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

function drawGoldShimmer(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Pulsing radial glimmers — visible gold pools of light
  const glimmers = [
    [0.30, 0.38, 0.30], [0.68, 0.22, 0.24], [0.50, 0.65, 0.34],
    [0.18, 0.72, 0.26], [0.82, 0.58, 0.28],
  ];
  for (let i = 0; i < glimmers.length; i++) {
    const [gx, gy, gr] = glimmers[i]!;
    const pulse = 1 + Math.sin(time * 1.1 + i * 1.5) * 0.18;
    const radius = gr! * Math.min(w, h) * pulse;
    const op = 0.085 + Math.sin(time * 0.90 + i * 0.8) * 0.040;
    const rg = ctx.createRadialGradient(gx! * w, gy! * h, 0, gx! * w, gy! * h, radius);
    rg.addColorStop(0,    `rgba(255,240,130,${(op * 2.0).toFixed(4)})`);
    rg.addColorStop(0.35, `rgba(250,215,80,${op.toFixed(4)})`);
    rg.addColorStop(1,    `rgba(220,172,30,0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }
  // Diagonal gold rays — rotated linear gradients, source above canvas, zero hard edges
  const numGoldRays = 9;
  const srcX = w * 0.75, srcY = -h * 0.04;
  const goldDiag = Math.sqrt(w * w + h * h);
  const goldCenter = -Math.PI * 0.88;
  const goldSpan   =  Math.PI * 0.65;
  for (let i = 0; i < numGoldRays; i++) {
    const baseAngle = goldCenter + (i / (numGoldRays - 1)) * goldSpan;
    const wobble    = Math.sin(time * 0.75 + i * 1.5) * 0.032;
    const angle     = baseAngle + wobble;
    const len       = goldDiag * 2.0;
    const halfW     = len * (0.038 + (i % 3) * 0.011);
    const op        = 0.030 + Math.sin(time * 0.65 + i * 1.0) * 0.012;
    drawSoftRay(ctx, srcX, srcY, angle, len, halfW, 255, 232, 100, op);
  }
}

function drawWaterCaustics(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Full ocean scene: animated wave layers across the whole canvas
  const waves = [
    { yFrac: 0.42, amp: 0.030, freq: 1.6, spd:  0.50, r: 72, g: 155, b: 215, a: 0.22 },
    { yFrac: 0.52, amp: 0.024, freq: 2.0, spd: -0.62, r: 42, g: 115, b: 192, a: 0.28 },
    { yFrac: 0.63, amp: 0.018, freq: 2.6, spd:  0.45, r: 22, g:  82, b: 165, a: 0.34 },
    { yFrac: 0.74, amp: 0.013, freq: 3.2, spd: -0.52, r: 10, g:  58, b: 140, a: 0.40 },
    { yFrac: 0.84, amp: 0.009, freq: 3.8, spd:  0.38, r:  5, g:  38, b: 108, a: 0.46 },
  ];

  for (const wave of waves) {
    const baseY = wave.yFrac * h;
    ctx.beginPath();
    ctx.moveTo(-2, h + 2);
    ctx.lineTo(-2, baseY);
    for (let px = 0; px <= w + 2; px += 3) {
      const ny = baseY
        + Math.sin((px / w) * Math.PI * wave.freq * 2 + time * wave.spd) * wave.amp * h
        + Math.sin((px / w) * Math.PI * wave.freq * 3.1 + time * wave.spd * 0.68) * wave.amp * h * 0.4;
      ctx.lineTo(px, ny);
    }
    ctx.lineTo(w + 2, h + 2);
    ctx.closePath();

    // Gradient fill: lighter/brighter at crest, deeper blue below
    const crestY = baseY - wave.amp * h * 1.8;
    const wg = ctx.createLinearGradient(0, crestY, 0, h);
    const cr = Math.min(255, wave.r + 32), cg = Math.min(255, wave.g + 42), cb = Math.min(255, wave.b + 18);
    wg.addColorStop(0,    `rgba(${cr},${cg},${cb},${(wave.a * 0.85).toFixed(2)})`);
    wg.addColorStop(0.10, `rgba(${wave.r},${wave.g},${wave.b},${wave.a.toFixed(2)})`);
    wg.addColorStop(1,    `rgba(${Math.max(0,wave.r-12)},${Math.max(0,wave.g-22)},${Math.max(0,wave.b-32)},${wave.a.toFixed(2)})`);
    ctx.fillStyle = wg;
    ctx.fill();

    // Foam highlight at each crest
    const step = w / 28;
    for (let px = 0; px <= w; px += step) {
      const ny = baseY
        + Math.sin((px / w) * Math.PI * wave.freq * 2 + time * wave.spd) * wave.amp * h
        + Math.sin((px / w) * Math.PI * wave.freq * 3.1 + time * wave.spd * 0.68) * wave.amp * h * 0.4;
      const fr = 4 + wave.yFrac * 7;
      const fop = 0.10 + Math.sin(time * 1.4 + px * 0.09) * 0.045;
      const fg = ctx.createRadialGradient(px, ny - 2, 0, px, ny, fr);
      fg.addColorStop(0, `rgba(215,245,255,${(fop * 2.2).toFixed(4)})`);
      fg.addColorStop(1, `rgba(170,220,248,0)`);
      ctx.fillStyle = fg;
      ctx.fillRect(px - fr, ny - fr * 1.4, fr * 2, fr * 2);
    }
  }

  // Surface shimmer glints
  for (let i = 0; i < 20; i++) {
    const px = ((i + 0.5) / 20) * w + Math.sin(time * 0.5 + i * 2.1) * w * 0.03;
    const py = waves[0]!.yFrac * h + (i % 5) * h * 0.055 - h * 0.06 + Math.cos(time * 0.7 + i * 1.4) * 10;
    const sr = 4 + Math.sin(time * 1.3 + i) * 2;
    const sop = 0.14 + Math.sin(time * 1.1 + i * 0.8) * 0.07;
    const sg = ctx.createRadialGradient(px, py, 0, px, py, sr);
    sg.addColorStop(0, `rgba(205,245,255,${(sop * 2.5).toFixed(4)})`);
    sg.addColorStop(1, `rgba(130,210,248,0)`);
    ctx.fillStyle = sg;
    ctx.fillRect(px - sr, py - sr, sr * 2, sr * 2);
  }
}

function drawTropicalDapples(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  for (let i = 0; i < 18; i++) {
    const baseX = ((i % 6) + 0.5) * (w / 6);
    const baseY = (Math.floor(i / 6) + 0.5) * (h / 3);
    const x = baseX + Math.sin(time * 0.45 + i * 1.6) * w * 0.045;
    const y = baseY + Math.cos(time * 0.38 + i * 1.2) * h * 0.030;
    const rx = 20 + (i % 3) * 12;
    const ry = rx * (2.2 + Math.sin(time * 0.5 + i) * 0.4);
    const angle = -0.25 + Math.sin(time * 0.2 + i * 0.7) * 0.12;
    const op = 0.038 + Math.sin(time * 0.75 + i * 0.65) * 0.020;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(88,252,160,${(op * 2.5).toFixed(4)})`);
    gr.addColorStop(0.5, `rgba(45,220,110,${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(10,185,75,0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
}

function drawMidnightNebula(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const nebulae: [number,number,number,number,number,number,number,number][] = [
    [0.20, 0.25, 0.42, 178, 8, 252, 78, 8],
    [0.75, 0.55, 0.46, 118, 18, 252, 58, 0],
    [0.45, 0.78, 0.36, 198, 58, 252, 108, 28],
    [0.85, 0.20, 0.30, 85,  5, 218,  40, 0],
  ];
  for (let i = 0; i < nebulae.length; i++) {
    const [nx, ny, nr, r1, g1, b1, r2, g2] = nebulae[i]!;
    const pulse = 1 + Math.sin(time * 0.82 + i * 1.5) * 0.10;
    const radius = nr * Math.min(w, h) * pulse;
    const op = 0.16 + Math.sin(time * 0.72 + i * 0.9) * 0.055;
    const gr = ctx.createRadialGradient(nx * w, ny * h, 0, nx * w, ny * h, radius);
    gr.addColorStop(0, `rgba(${r1},${g1},${b1},${(op * 1.6).toFixed(4)})`);
    gr.addColorStop(0.4, `rgba(${r2},${g2},${b1},${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(${r2},${g2},${b1},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawSunsetGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const sunX = w * 0.60, sunY = h * 1.02;

  // Ambient sky glow from sun
  const ambient = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 1.0);
  ambient.addColorStop(0,    `rgba(252,148,28,0.55)`);
  ambient.addColorStop(0.22, `rgba(252,88,128,0.30)`);
  ambient.addColorStop(0.50, `rgba(178,38,218,0.10)`);
  ambient.addColorStop(1,    `rgba(178,38,218,0)`);
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, w, h);

  // Soft crepuscular rays — rotated linear gradients, source & tip off-canvas, zero hard edges
  const numRays = 12;
  const sunDiag = Math.sqrt(w * w + h * h);
  const arcCenter = -Math.PI * 0.92;
  const arcSpan   =  Math.PI * 0.84;
  for (let i = 0; i < numRays; i++) {
    const baseAngle = arcCenter + (i / (numRays - 1)) * arcSpan;
    const wobble    = Math.sin(time * 0.80 + i * 1.4) * 0.038;
    const angle     = baseAngle + wobble;
    const len       = sunDiag * 2.4;
    const halfW     = len * (0.042 + (i % 3) * 0.014);
    const op        = 0.030 + Math.sin(time * 0.65 + i * 1.1) * 0.013;
    drawSoftRay(ctx, sunX, sunY, angle, len, halfW, 255, 190, 70, op);
  }
}

function drawHeartGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const glows: [number, number, number][] = [
    [0.25, 0.35, 0.44],
    [0.72, 0.55, 0.38],
    [0.48, 0.74, 0.42],
    [0.80, 0.25, 0.30],
  ];
  for (let i = 0; i < glows.length; i++) {
    const [gx, gy, gr] = glows[i]!;
    const pulse = 1 + Math.sin(time * 1.1 + i * 1.4) * 0.12;
    const radius = gr * Math.min(w, h) * pulse;
    const op = 0.12 + Math.sin(time * 0.90 + i * 1.0) * 0.040;
    const gradR = ctx.createRadialGradient(gx * w, gy * h, 0, gx * w, gy * h, radius);
    gradR.addColorStop(0, `rgba(252,78,138,${(op * 1.8).toFixed(4)})`);
    gradR.addColorStop(0.4, `rgba(218,28,98,${op.toFixed(4)})`);
    gradR.addColorStop(1, `rgba(178,0,78,0)`);
    ctx.fillStyle = gradR;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawRainbowArcs(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const arcColors: [number,number,number][] = [
    [218,58,58],[218,142,18],[208,208,0],[38,182,58],[18,138,208],[128,58,208],[212,58,172]
  ];
  const baseY = h * 1.1;
  const baseX = w * 0.5;
  ctx.lineWidth = 14;
  for (let arc = 0; arc < 2; arc++) {
    const startR = h * (0.60 + arc * 0.22);
    const opacity = 0.065 - arc * 0.016;
    const drift = Math.sin(time * 0.60 + arc) * w * 0.045;
    for (let ci = 0; ci < arcColors.length; ci++) {
      const r = startR + ci * 17;
      const [cr, cg, cb] = arcColors[ci]!;
      const op = opacity + Math.sin(time * 0.80 + ci * 0.5) * 0.012;
      ctx.beginPath();
      ctx.arc(baseX + drift, baseY, r, Math.PI * 1.08, Math.PI * 1.92, false);
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${op.toFixed(4)})`;
      ctx.stroke();
    }
  }
}

function drawHalloweenMist(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const mists: [number,number,number,number,number,number,number][] = [
    [0.15, 0.65, 0.32, 0.12, 252, 88, 0],
    [0.60, 0.80, 0.38, 0.10, 158, 0, 228],
    [0.85, 0.45, 0.28, 0.14, 252, 72, 0],
    [0.35, 0.90, 0.42, 0.08, 188, 0, 238],
    [0.70, 0.25, 0.25, 0.10, 252, 58, 0],
    [0.20, 0.35, 0.28, 0.08, 148, 0, 198],
  ];
  for (let i = 0; i < mists.length; i++) {
    const [mx, my, mrx, mry, mr, mg, mb] = mists[i]!;
    const driftX = Math.sin(time * 0.36 + i * 1.3) * w * 0.055;
    const driftY = Math.cos(time * 0.28 + i * 0.9) * h * 0.030;
    const cx = mx * w + driftX, cy = my * h + driftY;
    const rx = mrx * w, ry = mry * h;
    const op = 0.08 + Math.sin(time * 0.50 + i * 0.7) * 0.028;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${mr},${mg},${mb},${(op * 1.6).toFixed(4)})`);
    gr.addColorStop(0.5, `rgba(${mr},${mg},${mb},${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(${mr},${mg},${mb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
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
  const corners: [number,number][] = [[0.08,0.10],[0.92,0.10],[0.08,0.90],[0.92,0.90],[0.50,0.50]];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy] = corners[i]!;
    const pulse = 1 + Math.sin(time * 0.80 + i * 0.9) * 0.10;
    const r = Math.min(w, h) * (i === 4 ? 0.28 : 0.42) * pulse;
    const op = 0.12 + Math.sin(time * 0.70 + i * 1.1) * 0.040;
    const gr = ctx.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, r);
    gr.addColorStop(0, `rgba(0,208,68,${(op * 1.6).toFixed(4)})`);
    gr.addColorStop(0.4, `rgba(0,178,48,${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(0,158,38,0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }
  const goldOp = 0.09 + Math.sin(time * 1.0) * 0.030;
  const goldGr = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.min(w, h) * 0.28);
  goldGr.addColorStop(0, `rgba(198,178,0,${(goldOp * 1.6).toFixed(4)})`);
  goldGr.addColorStop(0.5, `rgba(168,148,0,${goldOp.toFixed(4)})`);
  goldGr.addColorStop(1, `rgba(138,118,0,0)`);
  ctx.fillStyle = goldGr;
  ctx.fillRect(0, 0, w, h);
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

function drawThemeEffects(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, time: number) {
  switch (theme) {
    case "gold":        drawGoldShimmer(ctx, w, h, time);    break;
    case "water":       drawWaterCaustics(ctx, w, h, time);  break;
    case "tropical":    drawTropicalDapples(ctx, w, h, time); break;
    case "midnight":    drawMidnightNebula(ctx, w, h, time); break;
    case "sunset":      drawSunsetGlow(ctx, w, h, time);     break;
    case "hearts":      drawHeartGlow(ctx, w, h, time);      break;
    case "rainbow":     drawRainbowArcs(ctx, w, h, time);    break;
    case "halloween":   drawHalloweenMist(ctx, w, h, time);  break;
    case "summer":      drawSunRays(ctx, w, h, time);        break;
    case "stpatricks":  drawCloverGlow(ctx, w, h, time);     break;
    case "blackfriday": drawGoldVignette(ctx, w, h, time);   break;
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
  const isTouch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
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
        state.time += 0.018;
        drawThemeEffects(ctx, w, h, theme as ThemeKey, state.time);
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
          ctx.strokeStyle = `rgba(${r},${g},${b},${alphaStr})`;
          ctx.lineWidth = p.r;
          ctx.lineCap = "round";
          ctx.beginPath();
          // Draw streak: tail is behind (up-left), head is current pos (down-right)
          const tailX = p.x - (p.vx / p.vy) * p.len;
          const tailY = p.y - p.len;
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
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

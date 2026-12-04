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
    [0.50, 0.65, 1.50, 0.85, 215,165, 20, 0.64, 0.80],
    [0.50, 0.46, 0.90, 0.75, 240,195, 50, 0.58, 0.68],
    [0.28, 0.28, 0.70, 0.58, 255,215, 80, 0.50, 0.62],
    [0.74, 0.62, 0.58, 0.62, 200,150, 10, 0.54, 0.65],
  ]},
  water: { base: "#081e30", radial: [
    [0.50, 1.25, 1.05, 0.44,   0,120,215, 0.48, 0.50],
    [0.50, 0.65, 0.70, 0.54,   0,175,230, 0.58, 0.58],
    [0.50, 0.46, 0.60, 0.60,  40,225,250, 0.64, 0.56],
    [0.74, 0.60, 0.65, 0.72,   0,120,210, 0.52, 0.62],
    [0.26, 0.30, 0.74, 0.65,  20,195,240, 0.58, 0.62],
  ]},
  tropical: { base: "#081f0f", radial: [
    [0.50, 0.90, 1.22, 0.55,   5,145, 72, 0.58, 0.60],
    [0.80, 0.70, 0.76, 0.58, 255,192, 48, 0.60, 0.56],
    [0.50, 0.46, 0.72, 0.72,  10,162,105, 0.56, 0.56],
    [0.44, 0.18, 0.72, 0.76, 255,172,  8, 0.58, 0.58],
    [0.18, 0.62, 0.86, 0.72,   8,148, 80, 0.64, 0.58],
    [0.74, 0.86, 0.68, 0.56, 255,165, 15, 0.54, 0.56],
  ]},
  midnight: { base: "#100828", radial: [
    [0.12, 0.10, 0.65, 0.58,  70, 15,215, 0.54, 0.70],
    [0.42, 0.26, 0.72, 0.68, 110, 25,245, 0.50, 0.74],
    [0.74, 0.46, 0.76, 0.72,  10, 48,220, 0.56, 0.74],
    [0.84, 0.76, 0.62, 0.62,  85, 15,228, 0.50, 0.70],
    [0.20, 0.72, 0.64, 0.60,  38,  5,195, 0.46, 0.68],
    [0.50, 0.40, 0.70, 0.64, 125, 35,250, 0.44, 0.65],
    [0.60, 0.88, 0.58, 0.54,  65, 10,210, 0.48, 0.65],
  ]},
  sunset: { base: "#1e0812", radial: [
    [0.50, 1.20, 1.15, 0.44, 255,142, 18, 0.54, 0.48],
    [0.16, 0.08, 0.60, 0.56, 155, 45,240, 0.82, 0.60],
    [0.84, 0.24, 0.70, 0.60, 255, 75,155, 0.84, 0.60],
    [0.12, 0.52, 0.65, 0.60, 230, 32,125, 0.72, 0.56],
    [0.84, 0.68, 0.60, 0.60, 255, 98,165, 0.64, 0.56],
    [0.50, 0.50, 1.05, 0.32, 255,112, 20, 0.52, 0.56],
  ], linear: [
    [150, 42,240, 0.48, 0.00],
    [150, 42,240, 0.00, 0.30],
    [255,112, 20, 0.00, 0.65],
    [255,142, 18, 0.36, 1.00],
  ]},
  snow: { base: "#0e1e38", radial: [
    [0.50, 1.20, 1.12, 0.46,  38, 88,208, 0.48, 0.52],
    [0.50, 0.52, 0.80, 0.70,  55,118,235, 0.58, 0.62],
    [0.18, 0.28, 0.65, 0.60,  75,142,250, 0.52, 0.65],
    [0.82, 0.38, 0.65, 0.65,  48, 98,228, 0.48, 0.62],
    [0.50, 0.14, 0.72, 0.56,  88,158,255, 0.44, 0.60],
  ]},
  hearts: { base: "#200010", radial: [
    [0.50, 0.90, 1.08, 0.46, 240, 15, 85, 0.58, 0.52],
    [0.50, 0.48, 0.78, 0.70, 255, 52,112, 0.68, 0.62],
    [0.18, 0.32, 0.68, 0.62, 255, 78,132, 0.58, 0.60],
    [0.82, 0.54, 0.62, 0.68, 240, 30, 98, 0.62, 0.62],
    [0.50, 0.16, 0.74, 0.60, 255, 58,122, 0.52, 0.58],
  ]},
  rain: { base: "#0a1020", radial: [
    [0.50, 1.18, 1.00, 0.44,  45, 88,185, 0.46, 0.50],
    [0.50, 0.52, 0.78, 0.65,  58,105,205, 0.52, 0.58],
    [0.22, 0.32, 0.60, 0.58,  68,118,218, 0.46, 0.60],
    [0.78, 0.44, 0.58, 0.62,  52, 96,200, 0.46, 0.58],
    [0.50, 0.10, 0.65, 0.52,  78,132,228, 0.40, 0.55],
  ]},
  rainbow: { base: "#120415", radial: [
    [0.12, 0.28, 0.58, 0.58, 255, 55, 55, 0.56, 0.60],
    [0.35, 0.20, 0.58, 0.58, 255,165, 15, 0.52, 0.58],
    [0.58, 0.26, 0.58, 0.58,  42,218, 60, 0.52, 0.58],
    [0.78, 0.38, 0.58, 0.62,  20,162,255, 0.56, 0.60],
    [0.60, 0.64, 0.58, 0.62, 152, 62,255, 0.56, 0.62],
    [0.26, 0.70, 0.58, 0.60, 255, 55,185, 0.52, 0.60],
    [0.50, 0.44, 0.80, 0.80, 158, 52,255, 0.40, 0.70],
  ]},
  halloween: { base: "#180420", radial: [
    [0.50, 0.90, 1.08, 0.46, 255, 88,  0, 0.58, 0.52],
    [0.50, 0.48, 0.80, 0.68, 205,  0,248, 0.62, 0.62],
    [0.16, 0.32, 0.68, 0.62, 255,118,  0, 0.54, 0.60],
    [0.84, 0.54, 0.65, 0.68, 165,  0,232, 0.58, 0.62],
    [0.50, 0.16, 0.74, 0.60, 255, 72,  0, 0.50, 0.58],
    [0.28, 0.70, 0.62, 0.62, 188,  0,215, 0.52, 0.60],
  ]},
  summer: { base: "#1a0e00", radial: [
    [0.50, 0.65, 1.52, 0.84, 255,175, 10, 0.66, 0.80],
    [0.50, 0.44, 0.92, 0.76, 255,215, 40, 0.62, 0.68],
    [0.28, 0.28, 0.68, 0.58, 255,195, 60, 0.56, 0.62],
    [0.74, 0.62, 0.60, 0.64, 240,155, 10, 0.60, 0.65],
    [0.50, 0.90, 1.12, 0.42, 255,135,  0, 0.54, 0.52],
  ]},
  stpatricks: { base: "#081508", radial: [
    [0.50, 0.65, 1.22, 0.82,   5,145, 40, 0.62, 0.82],
    [0.50, 0.44, 0.82, 0.70,  25,185, 60, 0.68, 0.68],
    [0.28, 0.28, 0.62, 0.58,  55,205, 80, 0.54, 0.62],
    [0.74, 0.62, 0.58, 0.60, 162,152,  0, 0.54, 0.65],
    [0.18, 0.74, 0.68, 0.60,   0,124, 30, 0.58, 0.65],
  ]},
  blackfriday: { base: "#0a0a00", radial: [
    [0.50, 0.65, 1.22, 0.82, 215,165, 15, 0.48, 0.82],
    [0.50, 0.44, 0.82, 0.70, 232,190, 50, 0.44, 0.70],
    [0.28, 0.28, 0.62, 0.58, 248,215, 70, 0.38, 0.65],
    [0.74, 0.62, 0.58, 0.60, 198,148,  8, 0.42, 0.65],
    [0.50, 0.90, 1.00, 0.40, 182,130,  0, 0.36, 0.52],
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

function drawGoldShimmer(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const diag = Math.sqrt(w * w + h * h) * 0.75;
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(-28 * Math.PI / 180);
  for (let i = 0; i < 4; i++) {
    const offset = ((time * 14 + i * diag * 0.32) % (diag * 1.5)) - diag * 0.3;
    const bandH = 22 + i * 12;
    const op = 0.042 + Math.sin(time * 0.65 + i * 1.4) * 0.016;
    const g = ctx.createLinearGradient(0, offset - bandH, 0, offset + bandH);
    g.addColorStop(0, `rgba(255,215,80,0)`);
    g.addColorStop(0.35, `rgba(255,225,100,${op.toFixed(4)})`);
    g.addColorStop(0.5, `rgba(255,245,140,${(op * 1.8).toFixed(4)})`);
    g.addColorStop(0.65, `rgba(255,225,100,${op.toFixed(4)})`);
    g.addColorStop(1, `rgba(255,215,80,0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-diag, offset - bandH, diag * 2, bandH * 2);
  }
  ctx.restore();
}

function drawWaterCaustics(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  for (let i = 0; i < 6; i++) {
    const y = h * (0.10 + i * 0.16) + Math.sin(time * 0.45 + i * 1.3) * 24;
    const bandH = 9 + i * 4;
    const op = 0.032 + Math.sin(time * 0.55 + i * 0.9) * 0.014;
    const g = ctx.createLinearGradient(0, y - bandH * 2, 0, y + bandH * 2);
    g.addColorStop(0, `rgba(0,220,255,0)`);
    g.addColorStop(0.4, `rgba(40,230,255,${op.toFixed(4)})`);
    g.addColorStop(0.5, `rgba(80,248,255,${(op * 1.6).toFixed(4)})`);
    g.addColorStop(0.6, `rgba(40,230,255,${op.toFixed(4)})`);
    g.addColorStop(1, `rgba(0,220,255,0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y - bandH * 2, w, bandH * 4);
  }
}

function drawTropicalShafts(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const shafts = [0.18, 0.35, 0.52, 0.68, 0.84];
  for (let i = 0; i < shafts.length; i++) {
    const baseX = shafts[i]! * w + Math.sin(time * 0.28 + i * 1.1) * w * 0.012;
    const topW = 6 + (i % 2) * 4;
    const botW = 70 + i * 22;
    const op = 0.048 + Math.sin(time * 0.5 + i * 0.8) * 0.018;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(baseX - topW, 0);
    ctx.lineTo(baseX + topW, 0);
    ctx.lineTo(baseX + botW, h);
    ctx.lineTo(baseX - botW, h);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(60,255,160,${(op * 1.5).toFixed(4)})`);
    g.addColorStop(0.45, `rgba(30,235,140,${op.toFixed(4)})`);
    g.addColorStop(1, `rgba(0,200,100,0)`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
}

function drawMidnightNebula(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const nebulae: [number,number,number,number,number,number,number,number][] = [
    [0.20, 0.25, 0.38, 180, 10, 255, 80, 10],
    [0.75, 0.55, 0.42, 120, 20, 255, 60,  0],
    [0.45, 0.78, 0.32, 200, 60, 255, 110, 30],
  ];
  for (let i = 0; i < nebulae.length; i++) {
    const [nx, ny, nr, r1, g1, b1, r2, g2] = nebulae[i]!;
    const pulse = 1 + Math.sin(time * 0.4 + i * 1.5) * 0.08;
    const radius = nr * Math.min(w, h) * pulse;
    const op = 0.14 + Math.sin(time * 0.35 + i * 0.9) * 0.04;
    const gr = ctx.createRadialGradient(nx * w, ny * h, 0, nx * w, ny * h, radius);
    gr.addColorStop(0, `rgba(${r1},${g1},${b1},${(op * 1.5).toFixed(4)})`);
    gr.addColorStop(0.4, `rgba(${r2},${g2},${b1},${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(${r2},${g2},${b1},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawSunsetGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const gr = ctx.createRadialGradient(w * 0.65, h * 1.05, 0, w * 0.65, h * 1.05, h * 0.95);
  gr.addColorStop(0, `rgba(255,130,20,0.22)`);
  gr.addColorStop(0.3, `rgba(255,80,120,0.12)`);
  gr.addColorStop(0.6, `rgba(180,40,220,0.06)`);
  gr.addColorStop(1, `rgba(180,40,220,0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, w, h);
  const rays: [number, number, number, number][] = [
    [0.72, 1.06, -38, 0.052],
    [0.60, 1.06, -48, 0.042],
    [0.84, 1.06, -28, 0.038],
  ];
  for (let i = 0; i < rays.length; i++) {
    const [rcx, rcy, angle, baseOp] = rays[i]!;
    const op = baseOp + Math.sin(time * 0.5 + i) * 0.012;
    ctx.save();
    ctx.translate(rcx * w, rcy * h);
    ctx.rotate(angle * Math.PI / 180);
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, `rgba(255,110,30,0)`);
    g.addColorStop(0.3, `rgba(255,110,30,${op.toFixed(4)})`);
    g.addColorStop(0.5, `rgba(255,165,65,${(op * 1.5).toFixed(4)})`);
    g.addColorStop(0.7, `rgba(255,110,30,${op.toFixed(4)})`);
    g.addColorStop(1, `rgba(255,110,30,0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-w, -20, w * 2, 40);
    ctx.restore();
  }
}

function drawHeartGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const glows: [number, number, number][] = [
    [0.25, 0.35, 0.45],
    [0.70, 0.55, 0.38],
    [0.48, 0.72, 0.42],
  ];
  for (let i = 0; i < glows.length; i++) {
    const [gx, gy, gr] = glows[i]!;
    const pulse = 1 + Math.sin(time * 0.55 + i * 1.4) * 0.1;
    const radius = gr * Math.min(w, h) * pulse;
    const op = 0.10 + Math.sin(time * 0.45 + i * 1.0) * 0.03;
    const gradR = ctx.createRadialGradient(gx * w, gy * h, 0, gx * w, gy * h, radius);
    gradR.addColorStop(0, `rgba(255,80,140,${(op * 1.7).toFixed(4)})`);
    gradR.addColorStop(0.4, `rgba(220,30,100,${op.toFixed(4)})`);
    gradR.addColorStop(1, `rgba(180,0,80,0)`);
    ctx.fillStyle = gradR;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawRainbowArcs(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const arcColors: [number,number,number][] = [
    [255,60,60],[255,145,20],[255,230,0],[40,220,60],[20,160,255],[140,60,255],[255,60,200]
  ];
  const baseY = h * 1.1;
  const baseX = w * 0.5;
  ctx.lineWidth = 15;
  for (let arc = 0; arc < 2; arc++) {
    const startR = h * (0.65 + arc * 0.22);
    const opacity = 0.052 - arc * 0.014;
    const drift = Math.sin(time * 0.3 + arc) * w * 0.04;
    for (let ci = 0; ci < arcColors.length; ci++) {
      const r = startR + ci * 18;
      const [cr, cg, cb] = arcColors[ci]!;
      const op = opacity + Math.sin(time * 0.4 + ci * 0.5) * 0.008;
      ctx.beginPath();
      ctx.arc(baseX + drift, baseY, r, Math.PI * 1.08, Math.PI * 1.92, false);
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${op.toFixed(4)})`;
      ctx.stroke();
    }
  }
}

function drawHalloweenMist(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const mists: [number,number,number,number,number,number,number][] = [
    [0.15, 0.65, 0.32, 0.12, 255, 90, 0],
    [0.60, 0.80, 0.38, 0.10, 160, 0, 230],
    [0.85, 0.45, 0.28, 0.14, 255, 75, 0],
    [0.35, 0.90, 0.42, 0.08, 190, 0, 240],
    [0.70, 0.25, 0.25, 0.10, 255, 60, 0],
  ];
  for (let i = 0; i < mists.length; i++) {
    const [mx, my, mrx, mry, mr, mg, mb] = mists[i]!;
    const driftX = Math.sin(time * 0.18 + i * 1.3) * w * 0.04;
    const driftY = Math.cos(time * 0.14 + i * 0.9) * h * 0.02;
    const cx = mx * w + driftX, cy = my * h + driftY;
    const rx = mrx * w, ry = mry * h;
    const op = 0.06 + Math.sin(time * 0.25 + i * 0.7) * 0.02;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${mr},${mg},${mb},${(op * 1.5).toFixed(4)})`);
    gr.addColorStop(0.5, `rgba(${mr},${mg},${mb},${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(${mr},${mg},${mb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
}

function drawSunRays(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const sunX = w * 0.5, sunY = -h * 0.04;
  const sunGr = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 0.72);
  sunGr.addColorStop(0, `rgba(255,230,100,0.18)`);
  sunGr.addColorStop(0.2, `rgba(255,210,60,0.10)`);
  sunGr.addColorStop(0.5, `rgba(255,185,20,0.05)`);
  sunGr.addColorStop(1, `rgba(255,165,0,0)`);
  ctx.fillStyle = sunGr;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + time * 0.04;
    const len = h * (0.58 + (i % 3) * 0.09);
    const topW = 2;
    const botW = len * Math.tan(5 * Math.PI / 180);
    const op = 0.042 + Math.sin(time * 0.5 + i * 0.8) * 0.014;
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
    g.addColorStop(0, `rgba(255,230,80,${(op * 1.5).toFixed(4)})`);
    g.addColorStop(0.5, `rgba(255,210,40,${op.toFixed(4)})`);
    g.addColorStop(1, `rgba(255,180,0,0)`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
}

function drawCloverGlow(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const corners: [number,number][] = [[0.08,0.10],[0.92,0.10],[0.08,0.90],[0.92,0.90]];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy] = corners[i]!;
    const pulse = 1 + Math.sin(time * 0.4 + i * 0.9) * 0.08;
    const r = Math.min(w, h) * 0.38 * pulse;
    const op = 0.10 + Math.sin(time * 0.35 + i * 1.1) * 0.03;
    const gr = ctx.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, r);
    gr.addColorStop(0, `rgba(0,210,70,${(op * 1.5).toFixed(4)})`);
    gr.addColorStop(0.4, `rgba(0,180,50,${op.toFixed(4)})`);
    gr.addColorStop(1, `rgba(0,160,40,0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
  }
  const goldOp = 0.08 + Math.sin(time * 0.5) * 0.025;
  const goldGr = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.min(w, h) * 0.3);
  goldGr.addColorStop(0, `rgba(200,180,0,${(goldOp * 1.6).toFixed(4)})`);
  goldGr.addColorStop(0.5, `rgba(170,150,0,${goldOp.toFixed(4)})`);
  goldGr.addColorStop(1, `rgba(140,120,0,0)`);
  ctx.fillStyle = goldGr;
  ctx.fillRect(0, 0, w, h);
}

function drawGoldVignette(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const pulse = 1 + Math.sin(time * 0.3) * 0.05;
  const r = Math.min(w, h) * 0.55 * pulse;
  const gr = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, r);
  gr.addColorStop(0, `rgba(220,175,30,0.08)`);
  gr.addColorStop(0.5, `rgba(190,145,10,0.04)`);
  gr.addColorStop(1, `rgba(160,120,0,0)`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, w, h);
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vig.addColorStop(0, `rgba(0,0,0,0)`);
  vig.addColorStop(0.6, `rgba(0,0,0,0.04)`);
  vig.addColorStop(1, `rgba(0,0,0,0.26)`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawThemeEffects(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeKey, time: number) {
  switch (theme) {
    case "gold":        drawGoldShimmer(ctx, w, h, time);    break;
    case "water":       drawWaterCaustics(ctx, w, h, time);  break;
    case "tropical":    drawTropicalShafts(ctx, w, h, time); break;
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

      drawThemeEffects(ctx, w, h, theme as ThemeKey, state.time);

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

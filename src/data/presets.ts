import { TrailConfig, TrailPreset, TrailStyle } from '../types/trail';

export const DEFAULT_CONFIG: TrailConfig = {
  style: 'ribbon',
  primaryColor: '#22D3EE',
  secondaryColor: '#3B82F6',
  rainbowMode: false,
  trailLength: 18,
  size: 2.6,
  density: 2,
  glow: 14,
  spread: 0.7,
  fadeMs: 360,
  smoothing: 0.62,
  clickBurst: true,
  velocityReactive: true,
  cursorTip: 'system',
  disableWindowsNativeTrail: true,
};

export interface StyleOption {
  id: TrailStyle;
  label: string;
  shortDesc: string;
}

export const TRAIL_STYLES: StyleOption[] = [
  { id: 'ribbon', label: 'Ribbon', shortDesc: 'Tapered neon line with micro sparks' },
  { id: 'comet', label: 'Comet', shortDesc: 'Focused glowing tip and tight tail' },
  { id: 'firefly', label: 'Firefly', shortDesc: 'Soft floating neon dust motes' },
  { id: 'dots', label: 'Beads', shortDesc: 'Evenly spaced minimal glowing dots' },
  { id: 'prism', label: 'Rings', shortDesc: 'Clean echoing pulse rings' },
  { id: 'plasma', label: 'Plasma', shortDesc: 'Dual-tone layered energy strands' },
];

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
}

export const COLOR_PALETTES: ColorPalette[] = [
  { id: 'ice-cyan', name: 'Cyan Pulse', primary: '#22D3EE', secondary: '#3B82F6' },
  { id: 'mint-volt', name: 'Mint Volt', primary: '#34D399', secondary: '#06B6D4' },
  { id: 'amber-flare', name: 'Warm Amber', primary: '#FBBF24', secondary: '#F97316' },
  { id: 'coral-laser', name: 'Sunset Coral', primary: '#FB7185', secondary: '#F59E0B' },
  { id: 'electric-indigo', name: 'Indigo Beam', primary: '#818CF8', secondary: '#22D3EE' },
  { id: 'pure-ice', name: 'Ice White', primary: '#E2E8F0', secondary: '#38BDF8' },
];

export const BUILTIN_PRESETS: TrailPreset[] = [
  {
    id: 'compact-cyan',
    name: 'Compact Cyan',
    description: 'Crisp short browser-style ribbon with delicate sparks',
    config: { ...DEFAULT_CONFIG },
  },
  {
    id: 'micro-comet',
    name: 'Micro Comet',
    description: 'Ultra-tight glowing head with a feather-light tail',
    config: {
      style: 'comet',
      primaryColor: '#38BDF8',
      secondaryColor: '#6366F1',
      rainbowMode: false,
      trailLength: 14,
      size: 2.2,
      density: 1.5,
      glow: 16,
      spread: 0.45,
      fadeMs: 280,
      smoothing: 0.7,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'dot',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'emerald-dust',
    name: 'Emerald Dust',
    description: 'Quiet drifting firefly sparks in cool mint and cyan',
    config: {
      style: 'firefly',
      primaryColor: '#34D399',
      secondaryColor: '#22D3EE',
      rainbowMode: false,
      trailLength: 18,
      size: 2.4,
      density: 2.6,
      glow: 13,
      spread: 1.15,
      fadeMs: 460,
      smoothing: 0.65,
      clickBurst: true,
      velocityReactive: false,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'sunset-thread',
    name: 'Sunset Thread',
    description: 'Warm coral-to-amber silk line built for dark desktops',
    config: {
      style: 'plasma',
      primaryColor: '#FB7185',
      secondaryColor: '#FBBF24',
      rainbowMode: false,
      trailLength: 20,
      size: 2.8,
      density: 2,
      glow: 15,
      spread: 0.65,
      fadeMs: 420,
      smoothing: 0.56,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'spectrum-minimal',
    name: 'Soft Spectrum',
    description: 'Smooth shifting color beads with a short disciplined tail',
    config: {
      style: 'dots',
      primaryColor: '#22D3EE',
      secondaryColor: '#A78BFA',
      rainbowMode: true,
      trailLength: 16,
      size: 2.8,
      density: 1.2,
      glow: 12,
      spread: 0.25,
      fadeMs: 340,
      smoothing: 0.68,
      clickBurst: true,
      velocityReactive: true,
      cursorTip: 'system',
      disableWindowsNativeTrail: true,
    },
  },
  {
    id: 'pulse-rings',
    name: 'Halo Rings',
    description: 'Minimal expanding rings with cool indigo highlights',
    config: {
      style: 'prism',
      primaryColor: '#818CF8',
      secondaryColor: '#38BDF8',
      rainbowMode: false,
      trailLength: 13,
      size: 2.4,
      density: 1.4,
      glow: 12,
      spread: 0.5,
      fadeMs: 380,
      smoothing: 0.72,
      clickBurst: true,
      velocityReactive: false,
      cursorTip: 'ring',
      disableWindowsNativeTrail: true,
    },
  },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(expanded, 16);
  if (Number.isNaN(num)) {
    return { r: 34, g: 211, b: 238 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function lerpColor(hexA: string, hexB: string, t: number): { r: number; g: number; b: number } {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const clamped = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * clamped),
    g: Math.round(a.g + (b.g - a.g) * clamped),
    b: Math.round(a.b + (b.b - a.b) * clamped),
  };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function rgba(rgb: { r: number; g: number; b: number }, alpha: number): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

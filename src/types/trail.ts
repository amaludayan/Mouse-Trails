export type TrailStyle =
  | 'ribbon'
  | 'comet'
  | 'firefly'
  | 'dots'
  | 'prism'
  | 'plasma';

export type BackgroundMode = 'obsidian' | 'dot-grid' | 'win11-mockup' | 'light';

export type CursorTipMode = 'system' | 'dot' | 'ring';

export type ActiveView = 'playground' | 'presets' | 'guide';

export interface TrailConfig {
  style: TrailStyle;
  primaryColor: string;
  secondaryColor: string;
  rainbowMode: boolean;
  /** Compactness / length: number of trail points (8 - 45) */
  trailLength: number;
  /** Core width / particle radius in px (1.2 - 7) */
  size: number;
  /** Particles emitted per movement step (0 - 5) */
  density: number;
  /** Glow blur strength (0 - 28) */
  glow: number;
  /** Particle outward spread / drift speed (0 - 2.5) */
  spread: number;
  /** Fade duration factor in ms (180 - 950) */
  fadeMs: number;
  /** Path smoothing lerp factor (0.25 - 0.92, lower = silkier lag, higher = tighter snap) */
  smoothing: number;
  /** Emit crisp micro burst on mouse click */
  clickBurst: boolean;
  /** Subtle velocity scaling */
  velocityReactive: boolean;
  /** Cursor tip appearance while trail is active */
  cursorTip: CursorTipMode;
  /** Disable Windows 11 built-in mouse trail in exported script */
  disableWindowsNativeTrail: boolean;
}

export interface TrailPreset {
  id: string;
  name: string;
  description: string;
  config: TrailConfig;
  isCustom?: boolean;
}

export interface ToastMessage {
  id: number;
  text: string;
}

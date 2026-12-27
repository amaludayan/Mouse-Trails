import { RotateCcw, Save, X } from 'lucide-react';
import { COLOR_PALETTES, TRAIL_STYLES } from '../data/presets';
import { BackgroundMode, CursorTipMode, TrailConfig } from '../types/trail';

interface ControlSidebarProps {
  config: TrailConfig;
  backgroundMode: BackgroundMode;
  isLightBg: boolean;
  open: boolean;
  onClose: () => void;
  onChange: (patch: Partial<TrailConfig>) => void;
  onBackgroundChange: (mode: BackgroundMode) => void;
  onReset: () => void;
  onOpenSavePreset: () => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  accentColor: string;
  isLightBg: boolean;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  accentColor,
  isLightBg,
  format,
  onChange,
}: SliderRowProps) {
  const pct = ((value - min) / (max - min)) * 100;
  const trackBg = isLightBg ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.12)';
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className={isLightBg ? 'text-slate-700 font-medium' : 'text-[#D4D4E0] font-medium'}>
          {label}
        </span>
        <span
          className={`font-mono tabular-nums ${isLightBg ? 'text-slate-500' : 'text-[#8F8FA3]'}`}
        >
          {format ? format(value) : `${value}${unit}`}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
        style={{
          background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${pct}%, ${trackBg} ${pct}%, ${trackBg} 100%)`,
          ['--accent-glow' as string]: `${accentColor}66`,
        }}
      />
    </div>
  );
}

const BACKGROUNDS: { id: BackgroundMode; label: string }[] = [
  { id: 'obsidian', label: 'Dark' },
  { id: 'dot-grid', label: 'Grid' },
  { id: 'win11-mockup', label: 'Win 11' },
  { id: 'light', label: 'Light' },
];

const CURSOR_TIPS: { id: CursorTipMode; label: string }[] = [
  { id: 'system', label: 'Normal' },
  { id: 'dot', label: 'Dot' },
  { id: 'ring', label: 'Ring' },
];

export function ControlSidebar({
  config,
  backgroundMode,
  isLightBg,
  open,
  onClose,
  onChange,
  onBackgroundChange,
  onReset,
  onOpenSavePreset,
}: ControlSidebarProps) {
  const accent = config.primaryColor;
  const surface = isLightBg
    ? 'bg-white/88 border-slate-200/90 text-slate-900'
    : 'bg-[#101017]/90 border-white/[0.08] text-[#F4F4F8]';
  const divider = isLightBg ? 'border-slate-200/80' : 'border-white/[0.07]';
  const labelMuted = isLightBg ? 'text-slate-500' : 'text-[#8E8EA2]';
  const segBg = isLightBg ? 'bg-slate-100' : 'bg-white/[0.045]';
  const segInactive = isLightBg
    ? 'text-slate-600 hover:text-slate-900'
    : 'text-[#A0A0B2] hover:text-white';
  const segActive = isLightBg
    ? 'bg-white text-slate-900 shadow-sm'
    : 'bg-white/[0.12] text-white';

  return (
    <aside
      aria-label="Trail customization controls"
      className={`fixed top-14 right-0 bottom-0 z-20 w-[320px] max-w-[92vw] border-l backdrop-blur-xl transition-transform duration-200 ease-out flex flex-col ${surface} ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Header */}
      <div className={`px-5 h-12 shrink-0 flex items-center justify-between border-b ${divider}`}>
        <h2 className="text-sm font-semibold tracking-tight">Customize Trail</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onReset}
            title="Reset to default settings"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              isLightBg
                ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                : 'text-[#8E8EA2] hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide controls"
            className={`p-1.5 rounded-md transition-colors cursor-pointer lg:hidden ${
              isLightBg
                ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                : 'text-[#8E8EA2] hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable controls */}
      <div
        className={`flex-1 overflow-y-auto px-5 py-4 space-y-6 studio-scroll ${
          isLightBg ? 'studio-scroll-light' : ''
        }`}
      >
        {/* Trail Style */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${labelMuted}`}>Effect Style</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {TRAIL_STYLES.map((st) => {
              const active = config.style === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChange({ style: st.id })}
                  title={st.shortDesc}
                  className={`px-2 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    active
                      ? isLightBg
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white/[0.12] text-white'
                      : isLightBg
                        ? 'bg-transparent text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                        : 'bg-white/[0.02] text-[#A0A0B2] border-white/[0.07] hover:bg-white/[0.06] hover:text-white'
                  }`}
                  style={
                    active && !isLightBg
                      ? { borderColor: `${accent}88` }
                      : undefined
                  }
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Neon Color */}
        <section className={`space-y-3 pt-5 border-t ${divider}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${labelMuted}`}>Neon Palette</span>
            <button
              type="button"
              onClick={() => onChange({ rainbowMode: !config.rainbowMode })}
              className={`text-xs font-medium transition-colors cursor-pointer ${
                config.rainbowMode
                  ? isLightBg
                    ? 'text-slate-900 underline underline-offset-4'
                    : 'text-white underline underline-offset-4'
                  : labelMuted + (isLightBg ? ' hover:text-slate-900' : ' hover:text-white')
              }`}
            >
              {config.rainbowMode ? 'Spectrum On' : 'Spectrum Off'}
            </button>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {COLOR_PALETTES.map((pal) => {
              const selected =
                !config.rainbowMode &&
                config.primaryColor.toLowerCase() === pal.primary.toLowerCase() &&
                config.secondaryColor.toLowerCase() === pal.secondary.toLowerCase();
              return (
                <button
                  key={pal.id}
                  type="button"
                  title={pal.name}
                  onClick={() =>
                    onChange({
                      primaryColor: pal.primary,
                      secondaryColor: pal.secondary,
                      rainbowMode: false,
                    })
                  }
                  className={`h-8 rounded-lg transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    selected
                      ? 'scale-105 ring-2 ring-offset-2 ' +
                        (isLightBg
                          ? 'ring-slate-900 ring-offset-white'
                          : 'ring-white ring-offset-[#101017]')
                      : 'hover:scale-105 opacity-90 hover:opacity-100'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${pal.primary}, ${pal.secondary})`,
                  }}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <label
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                isLightBg
                  ? 'border-slate-200 bg-slate-50/70'
                  : 'border-white/[0.08] bg-white/[0.03]'
              }`}
            >
              <span className={labelMuted}>Core</span>
              <span className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] uppercase tabular-nums">
                  {config.primaryColor}
                </span>
                <input
                  type="color"
                  value={config.primaryColor}
                  onChange={(e) =>
                    onChange({ primaryColor: e.target.value, rainbowMode: false })
                  }
                  className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                />
              </span>
            </label>
            <label
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                isLightBg
                  ? 'border-slate-200 bg-slate-50/70'
                  : 'border-white/[0.08] bg-white/[0.03]'
              }`}
            >
              <span className={labelMuted}>Tail</span>
              <span className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] uppercase tabular-nums">
                  {config.secondaryColor}
                </span>
                <input
                  type="color"
                  value={config.secondaryColor}
                  onChange={(e) =>
                    onChange({ secondaryColor: e.target.value, rainbowMode: false })
                  }
                  className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                />
              </span>
            </label>
          </div>
        </section>

        {/* Dimensions & Motion */}
        <section className={`space-y-4 pt-5 border-t ${divider}`}>
          <span className={`text-xs font-medium block ${labelMuted}`}>Shape & Motion</span>
          <SliderRow
            label="Trail Length"
            value={config.trailLength}
            min={8}
            max={42}
            step={1}
            unit=" pts"
            accentColor={accent}
            isLightBg={isLightBg}
            onChange={(trailLength) => onChange({ trailLength })}
          />
          <SliderRow
            label="Particle Size"
            value={config.size}
            min={1.2}
            max={6.5}
            step={0.1}
            accentColor={accent}
            isLightBg={isLightBg}
            format={(v) => `${v.toFixed(1)} px`}
            onChange={(size) => onChange({ size })}
          />
          <SliderRow
            label="Particle Density"
            value={config.density}
            min={0}
            max={4.5}
            step={0.1}
            accentColor={accent}
            isLightBg={isLightBg}
            format={(v) => v.toFixed(1)}
            onChange={(density) => onChange({ density })}
          />
          <SliderRow
            label="Glow Intensity"
            value={config.glow}
            min={0}
            max={28}
            step={1}
            unit=" px"
            accentColor={accent}
            isLightBg={isLightBg}
            onChange={(glow) => onChange({ glow })}
          />
          <SliderRow
            label="Spread"
            value={config.spread}
            min={0}
            max={2.2}
            step={0.05}
            accentColor={accent}
            isLightBg={isLightBg}
            format={(v) => v.toFixed(2)}
            onChange={(spread) => onChange({ spread })}
          />
          <SliderRow
            label="Fade Duration"
            value={config.fadeMs}
            min={180}
            max={900}
            step={20}
            unit=" ms"
            accentColor={accent}
            isLightBg={isLightBg}
            onChange={(fadeMs) => onChange({ fadeMs })}
          />
          <SliderRow
            label="Smoothness"
            value={config.smoothing}
            min={0.28}
            max={0.92}
            step={0.02}
            accentColor={accent}
            isLightBg={isLightBg}
            format={(v) => `${Math.round((1 - (v - 0.28) / 0.64) * 100)}%`}
            onChange={(smoothing) => onChange({ smoothing })}
          />
        </section>

        {/* Interactions */}
        <section className={`space-y-3.5 pt-5 border-t ${divider}`}>
          <span className={`text-xs font-medium block ${labelMuted}`}>Cursor & Behavior</span>

          <div className="space-y-1.5">
            <span className={`text-xs ${labelMuted}`}>Pointer Tip</span>
            <div className={`grid grid-cols-3 gap-1 p-1 rounded-lg ${segBg}`}>
              {CURSOR_TIPS.map((tip) => (
                <button
                  key={tip.id}
                  type="button"
                  onClick={() => onChange({ cursorTip: tip.id })}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    config.cursorTip === tip.id ? segActive : segInactive
                  }`}
                >
                  {tip.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between text-xs cursor-pointer py-0.5">
            <span className={isLightBg ? 'text-slate-700' : 'text-[#D4D4E0]'}>
              Click spark burst
            </span>
            <input
              type="checkbox"
              checked={config.clickBurst}
              onChange={(e) => onChange({ clickBurst: e.target.checked })}
              className="w-4 h-4 rounded cursor-pointer accent-cyan-400"
              style={{ accentColor: accent }}
            />
          </label>

          <label className="flex items-center justify-between text-xs cursor-pointer py-0.5">
            <span className={isLightBg ? 'text-slate-700' : 'text-[#D4D4E0]'}>
              Speed-reactive width
            </span>
            <input
              type="checkbox"
              checked={config.velocityReactive}
              onChange={(e) => onChange({ velocityReactive: e.target.checked })}
              className="w-4 h-4 rounded cursor-pointer"
              style={{ accentColor: accent }}
            />
          </label>

          <label className="flex items-center justify-between text-xs cursor-pointer py-0.5">
            <span className={isLightBg ? 'text-slate-700' : 'text-[#D4D4E0]'}>
              Turn off built-in Win 11 trail
            </span>
            <input
              type="checkbox"
              checked={config.disableWindowsNativeTrail}
              onChange={(e) => onChange({ disableWindowsNativeTrail: e.target.checked })}
              className="w-4 h-4 rounded cursor-pointer"
              style={{ accentColor: accent }}
            />
          </label>
        </section>

        {/* Preview Background */}
        <section className={`space-y-2 pt-5 border-t ${divider}`}>
          <span className={`text-xs font-medium block ${labelMuted}`}>Preview Canvas</span>
          <div className={`grid grid-cols-4 gap-1 p-1 rounded-lg ${segBg}`}>
            {BACKGROUNDS.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => onBackgroundChange(bg.id)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  backgroundMode === bg.id ? segActive : segInactive
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Footer Save Action */}
      <div className={`px-5 py-3.5 shrink-0 border-t ${divider}`}>
        <button
          type="button"
          onClick={onOpenSavePreset}
          className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            isLightBg
              ? 'bg-slate-900 text-white hover:bg-slate-800'
              : 'bg-white/[0.08] text-white hover:bg-white/[0.14] border border-white/[0.08]'
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save as Preset</span>
        </button>
      </div>
    </aside>
  );
}

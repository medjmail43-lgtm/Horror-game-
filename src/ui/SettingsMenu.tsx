import React from 'react';
import { X } from 'lucide-react';
import { GameSettings, GraphicsQuality, GRAPHICS_PRESETS } from '../config';

interface SettingsMenuProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ settings, onChange, onClose }) => {
  const setQuality = (q: GraphicsQuality) => {
    const p = GRAPHICS_PRESETS[q];
    onChange({
      ...settings,
      graphicsQuality: q,
      renderScale: p.renderScale,
      flashlightShadows: p.flashlightShadows,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel flex h-[min(88vh,520px)] w-full max-w-2xl flex-col rounded-xl p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#e5ebe7]">Settings</h2>
            <p className="text-xs text-[#8a958e]">Saved automatically to device storage</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="industrial-btn flex h-10 w-10 items-center justify-center rounded-lg"
            aria-label="Close Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-2 text-sm">
          {/* Graphics Quality */}
          <div>
            <div className="text-xs font-medium text-amber-400">Graphics Profile</div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuality(q)}
                  className={`min-h-[44px] rounded-lg border text-xs font-medium uppercase ${
                    settings.graphicsQuality === q
                      ? 'border-amber-500 bg-amber-950/50 text-amber-100'
                      : 'border-white/15 bg-[#0a0f0d] text-[#9aa59e]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Render Scale ({Math.round(settings.renderScale * 100)}%)</span>
                <input
                  type="range"
                  min={0.55}
                  max={1.0}
                  step={0.05}
                  value={settings.renderScale}
                  onChange={(e) => onChange({ ...settings, renderScale: parseFloat(e.target.value) })}
                />
              </label>

              <label className="flex min-h-[44px] items-center justify-between rounded-lg border border-white/10 bg-[#0a0f0d] px-3 text-xs text-[#cbd4ce]">
                <span>Flashlight Shadows</span>
                <input
                  type="checkbox"
                  checked={settings.flashlightShadows}
                  onChange={(e) => onChange({ ...settings, flashlightShadows: e.target.checked })}
                />
              </label>
            </div>
          </div>

          {/* Controls & Accessibility */}
          <div className="border-t border-white/10 pt-4">
            <div className="text-xs font-medium text-amber-400">Controls & Mobile Accessibility</div>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Camera Sensitivity ({settings.cameraSensitivity.toFixed(1)}x)</span>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) => onChange({ ...settings, cameraSensitivity: parseFloat(e.target.value) })}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Joystick Size ({settings.joystickSize}px)</span>
                <input
                  type="range"
                  min={90}
                  max={156}
                  step={6}
                  value={settings.joystickSize}
                  onChange={(e) => onChange({ ...settings, joystickSize: parseInt(e.target.value, 10) })}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Button Opacity ({Math.round(settings.buttonOpacity * 100)}%)</span>
                <input
                  type="range"
                  min={0.35}
                  max={1.0}
                  step={0.05}
                  value={settings.buttonOpacity}
                  onChange={(e) => onChange({ ...settings, buttonOpacity: parseFloat(e.target.value) })}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Joystick Horizontal Offset ({settings.joystickOffsetX}px)</span>
                <input
                  type="range"
                  min={14}
                  max={72}
                  step={4}
                  value={settings.joystickOffsetX}
                  onChange={(e) => onChange({ ...settings, joystickOffsetX: parseInt(e.target.value, 10) })}
                />
              </label>

              <label className="flex min-h-[44px] items-center justify-between rounded-lg border border-white/10 bg-[#0a0f0d] px-3 text-xs text-[#cbd4ce]">
                <span>Invert Camera Y</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => onChange({ ...settings, invertY: e.target.checked })}
                />
              </label>

              <label className="flex min-h-[44px] items-center justify-between rounded-lg border border-white/10 bg-[#0a0f0d] px-3 text-xs text-[#cbd4ce]">
                <span>Head Bobbing</span>
                <input
                  type="checkbox"
                  checked={settings.headBobbing}
                  onChange={(e) => onChange({ ...settings, headBobbing: e.target.checked })}
                />
              </label>

              <label className="flex min-h-[44px] items-center justify-between rounded-lg border border-white/10 bg-[#0a0f0d] px-3 text-xs text-[#cbd4ce]">
                <span>Subtitles</span>
                <input
                  type="checkbox"
                  checked={settings.subtitles}
                  onChange={(e) => onChange({ ...settings, subtitles: e.target.checked })}
                />
              </label>
            </div>
          </div>

          {/* Audio */}
          <div className="border-t border-white/10 pt-4">
            <div className="text-xs font-medium text-amber-400">Audio</div>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Master ({Math.round(settings.masterVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => onChange({ ...settings, masterVolume: parseFloat(e.target.value) })}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>Music / Ambient ({Math.round(settings.musicVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) => onChange({ ...settings, musicVolume: parseFloat(e.target.value) })}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-[#cbd4ce]">
                <span>SFX ({Math.round(settings.sfxVolume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => onChange({ ...settings, sfxVolume: parseFloat(e.target.value) })}
                />
              </label>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="industrial-btn-primary mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-medium"
        >
          Apply & Close
        </button>
      </div>
    </div>
  );
};

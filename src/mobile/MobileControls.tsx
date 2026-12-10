import React, { useEffect, useState } from 'react';
import { Backpack, BatteryCharging, Flashlight, Footprints, Hand, ArrowDownToLine } from 'lucide-react';
import { GameSettings } from '../config';
import { VirtualJoystick } from './VirtualJoystick';

interface MobileControlsProps {
  settings: GameSettings;
  isRunning: boolean;
  isCrouching: boolean;
  flashlightOn: boolean;
  hasInteractTarget: boolean;
  isHiding: boolean;
  batteryCellsCount: number;
  lowBattery: boolean;
  onJoystickMove: (x: number, y: number, autoSprint: boolean) => void;
  onRunPress: (pressed: boolean) => void;
  onCrouchToggle: () => void;
  onInteract: () => void;
  onFlashlightToggle: () => void;
  onInventoryOpen: () => void;
  onReloadBattery: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  settings,
  isRunning,
  isCrouching,
  flashlightOn,
  hasInteractTarget,
  isHiding,
  batteryCellsCount,
  lowBattery,
  onJoystickMove,
  onRunPress,
  onCrouchToggle,
  onInteract,
  onFlashlightToggle,
  onInventoryOpen,
  onReloadBattery,
}) => {
  const [compactLandscape, setCompactLandscape] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight < 460 : false
  );

  useEffect(() => {
    const onResize = () => setCompactLandscape(window.innerHeight < 460);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const stop = (e: React.PointerEvent) => e.stopPropagation();
  const effectiveJoystickSize = compactLandscape
    ? Math.min(settings.joystickSize, 102)
    : settings.joystickSize;
  const effectiveOffsetY = compactLandscape
    ? Math.min(settings.joystickOffsetY, 16)
    : settings.joystickOffsetY;

  return (
    <>
      {!isHiding && (
        <VirtualJoystick
          size={effectiveJoystickSize}
          offsetX={settings.joystickOffsetX}
          offsetY={effectiveOffsetY}
          opacity={settings.buttonOpacity}
          onMove={onJoystickMove}
        />
      )}

      {/* Right-hand thumb cluster */}
      <div
        className={`fixed z-20 flex flex-col items-end pointer-events-none ${compactLandscape ? 'gap-2' : 'gap-2.5'}`}
        style={{
          right: 'max(18px, env(safe-area-inset-right))',
          bottom: compactLandscape ? 'max(12px, env(safe-area-inset-bottom))' : 'max(18px, env(safe-area-inset-bottom))',
          opacity: settings.buttonOpacity,
        }}
      >
        <div className="flex items-center gap-2.5 pointer-events-auto">
          {batteryCellsCount > 0 && lowBattery && (
            <button
              type="button"
              onPointerDown={(e) => {
                stop(e);
                onReloadBattery();
              }}
              className="touch-btn flex items-center gap-1.5 rounded-xl border border-amber-500/60 bg-[#1a140a]/90 px-3 py-2 text-xs font-medium text-amber-200"
              aria-label="Replace Battery"
            >
              <BatteryCharging className="w-4 h-4" />
              <span>Cell ({batteryCellsCount})</span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              stop(e);
              onInventoryOpen();
            }}
            className="touch-btn flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-[#0d1310]/85 text-[#d8deda]"
            aria-label="Open Inventory"
          >
            <Backpack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              stop(e);
              onFlashlightToggle();
            }}
            className={`touch-btn flex h-12 w-12 items-center justify-center rounded-xl border ${
              flashlightOn
                ? 'border-amber-400/75 bg-amber-900/45 text-amber-100'
                : 'border-white/20 bg-[#0d1310]/85 text-[#8a958e]'
            }`}
            aria-label="Toggle Flashlight"
          >
            <Flashlight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 pointer-events-auto">
          {!isHiding && (
            <>
              <button
                type="button"
                onPointerDown={(e) => {
                  stop(e);
                  onCrouchToggle();
                }}
                className={`touch-btn flex h-12 w-12 items-center justify-center rounded-xl border ${
                  isCrouching
                    ? 'border-emerald-400/70 bg-emerald-950/65 text-emerald-100'
                    : 'border-white/20 bg-[#0d1310]/85 text-[#d8deda]'
                }`}
                aria-label="Crouch"
              >
                <ArrowDownToLine className="w-5 h-5" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  stop(e);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onRunPress(true);
                }}
                onPointerUp={(e) => {
                  stop(e);
                  onRunPress(false);
                }}
                onPointerCancel={(e) => {
                  stop(e);
                  onRunPress(false);
                }}
                className={`touch-btn flex h-12 w-12 items-center justify-center rounded-xl border ${
                  isRunning
                    ? 'border-amber-400/80 bg-amber-900/50 text-amber-100'
                    : 'border-white/20 bg-[#0d1310]/85 text-[#d8deda]'
                }`}
                aria-label="Run"
              >
                <Footprints className="w-5 h-5" />
              </button>
            </>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              stop(e);
              onInteract();
            }}
            className={`touch-btn flex h-14 w-14 items-center justify-center rounded-2xl border ${
              hasInteractTarget || isHiding
                ? 'border-amber-400 bg-amber-700/45 text-amber-50'
                : 'border-white/25 bg-[#0d1310]/85 text-[#9ea89f]'
            }`}
            aria-label="Interact"
          >
            <Hand className="w-6 h-6" />
          </button>
        </div>
      </div>
    </>
  );
};

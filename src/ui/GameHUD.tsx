import React from 'react';
import { Battery, Pause } from 'lucide-react';

interface GameHUDProps {
  chapter: number;
  objectiveText: string;
  battery: number;
  flashlightOn: boolean;
  interactPrompt: string | null;
  toast: { message: string; tone?: 'info' | 'warning' | 'danger' | 'success' } | null;
  chapterBanner: { title: string; subtitle: string } | null;
  isHiding: boolean;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  chapter,
  objectiveText,
  battery,
  flashlightOn,
  interactPrompt,
  toast,
  chapterBanner,
  isHiding,
  onPause,
}) => {
  const roundedBat = Math.ceil(battery);
  const low = roundedBat <= 20;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 safe-area-inset">
      {/* Top Bar: Objective (Left) & Battery + Pause (Right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-start gap-2.5 max-w-[58vw] sm:max-w-md">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onPause}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#090d0b]/85 text-[#d8deda] hover:border-amber-500/60"
            aria-label="Pause Game"
          >
            <Pause className="w-4 h-4" />
          </button>

          <div className="rounded-lg border border-white/10 bg-[#090d0b]/80 px-3 py-2">
            <div className="text-[11px] font-medium text-amber-400/90">
              Chapter {chapter} · Objective
            </div>
            <div className="mt-0.5 text-xs sm:text-sm font-medium text-[#e2e7e3] leading-snug">
              {objectiveText}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#090d0b]/80 px-3 py-2 text-right">
          <div className="flex items-center justify-end gap-2">
            <Battery className={`w-4 h-4 ${low ? 'text-red-400' : flashlightOn ? 'text-amber-400' : 'text-[#8a958e]'}`} />
            <span className={`font-mono-num text-sm font-semibold ${low ? 'text-red-300' : 'text-[#e2e7e3]'}`}>
              {roundedBat}%
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#8a958e]">
            {isHiding ? 'Hiding' : flashlightOn ? 'Beam On' : 'Beam Off'}
          </div>
        </div>
      </div>

      {/* Center Crosshair & Contextual Prompt */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div
          className={`h-2 w-2 rounded-full transition-transform duration-150 ${
            interactPrompt
              ? 'scale-125 bg-amber-400 shadow-[0_0_8px_rgba(212,146,58,0.85)]'
              : 'bg-white/60'
          }`}
        />
        {interactPrompt && (
          <div className="mt-4 whitespace-nowrap rounded-md border border-amber-500/40 bg-[#080c0a]/90 px-3 py-1.5 text-xs font-medium text-[#eef2ef]">
            {interactPrompt}
          </div>
        )}
      </div>

      {/* Chapter Banner */}
      {chapterBanner && (
        <div className="fixed left-1/2 top-20 -translate-x-1/2 rounded-lg border border-amber-500/45 bg-[#080c0a]/95 px-6 py-3 text-center">
          <div className="font-display text-base sm:text-lg font-bold tracking-wider text-amber-300">
            {chapterBanner.title}
          </div>
          <div className="mt-0.5 text-xs text-[#a5b0a9]">{chapterBanner.subtitle}</div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed left-1/2 top-16 -translate-x-1/2 rounded-md border px-3.5 py-1.5 text-xs font-medium ${
            toast.tone === 'danger'
              ? 'border-red-500/60 bg-red-950/90 text-red-100'
              : toast.tone === 'warning'
                ? 'border-amber-500/60 bg-amber-950/90 text-amber-100'
                : toast.tone === 'success'
                  ? 'border-emerald-500/60 bg-emerald-950/90 text-emerald-100'
                  : 'border-white/20 bg-[#0b100d]/92 text-[#dce2de]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

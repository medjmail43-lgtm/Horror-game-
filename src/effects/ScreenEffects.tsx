import React from 'react';

interface ScreenEffectsProps {
  dangerIntensity: number;
  lowBattery: boolean;
  subtitle: { speaker?: string; text: string } | null;
  showSubtitles: boolean;
}

export const ScreenEffects: React.FC<ScreenEffectsProps> = ({
  dangerIntensity,
  lowBattery,
  subtitle,
  showSubtitles,
}) => {
  return (
    <>
      <div className="vignette-overlay fixed inset-0 z-10" />
      {dangerIntensity > 0.05 && (
        <div
          className="danger-vignette fixed inset-0 z-10 transition-opacity duration-200"
          style={{ opacity: Math.min(0.95, dangerIntensity) }}
        />
      )}
      {lowBattery && (
        <div
          className="pointer-events-none fixed inset-0 z-10 border-2 border-amber-600/25"
        />
      )}
      {showSubtitles && subtitle && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-30 w-[min(92vw,540px)] -translate-x-1/2 rounded-lg border border-white/15 bg-[#070a09]/90 px-4 py-2 text-center text-xs sm:text-sm text-[#e3e8e4]">
          {subtitle.speaker && (
            <span className="mr-2 font-mono-num text-[11px] font-semibold tracking-wider text-amber-400">
              {subtitle.speaker}:
            </span>
          )}
          <span>{subtitle.text}</span>
        </div>
      )}
    </>
  );
};

import React, { useState } from 'react';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  hasSave: boolean;
  saveLabel: string | null;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  saveLabel,
  onNewGame,
  onContinue,
  onOpenSettings,
}) => {
  const [showCredits, setShowCredits] = useState(false);
  const [exitMessage, setExitMessage] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-between bg-gradient-to-r from-[#070a09]/95 via-[#070a09]/78 to-[#070a09]/35 safe-area-inset">
      <div className="scanline-bg pointer-events-none fixed inset-0 opacity-45" />

      <div className="relative z-10 flex max-w-md flex-col justify-center pl-4 sm:pl-10">
        <p className="text-xs font-medium tracking-[0.18em] text-[#8a958e]">
          Sub-Level 02 · Offline Survival Horror
        </p>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl font-bold tracking-tight text-[#e5ebe7]">
          THE LAST SHIFT
        </h1>
        <p className="mt-3 max-w-sm text-sm text-[#9aa69f] leading-relaxed">
          Restore auxiliary power inside sealed research complex Facility 09. Stay silent, conserve your beam, and stay out of sight.
        </p>

        <div className="mt-7 flex w-64 flex-col gap-2.5">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="industrial-btn-primary flex flex-col items-start rounded-lg px-4 py-2.5 text-left"
            >
              <span className="font-display text-sm font-semibold tracking-wide">Continue Shift</span>
              {saveLabel && (
                <span className="text-[11px] text-amber-200/75 truncate max-w-full">{saveLabel}</span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onNewGame}
            className={`${
              hasSave ? 'industrial-btn' : 'industrial-btn-primary'
            } flex items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium`}
          >
            <span className="font-display tracking-wide">New Game</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="industrial-btn flex items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            <span className="font-display tracking-wide">Settings</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCredits(true)}
            className="industrial-btn flex items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            <span className="font-display tracking-wide">Credits</span>
          </button>

          <button
            type="button"
            onClick={() => setExitMessage(true)}
            className="industrial-btn flex items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium text-[#9aa59e]"
          >
            <span className="font-display tracking-wide">Exit</span>
          </button>

          <div className="pt-1">
            <PWAInstallButton />
          </div>
        </div>
      </div>

      {showCredits && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="industrial-panel w-full max-w-md rounded-xl p-6">
            <h2 className="font-display text-xl font-semibold text-[#e5ebe7]">THE LAST SHIFT</h2>
            <p className="mt-2 text-sm text-[#9aa59e] leading-relaxed">
              Built with Three.js, WebGL 2, Howler.js, IndexedDB, and Capacitor for offline mobile play.
            </p>
            <div className="mt-4 border-t border-white/10 pt-3 text-xs text-[#8a958e] space-y-1">
              <p>Facility 09 Campaign · 5 Chapters · 6 Interactive Puzzles</p>
              <p>Multi-Touch First-Person Controls · A* Observer AI</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCredits(false)}
              className="industrial-btn mt-5 w-full rounded-lg px-4 py-2 text-sm font-medium"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {exitMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="industrial-panel w-full max-w-sm rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#e5ebe7]">Close Session</h2>
            <p className="mt-2 text-sm text-[#9aa59e]">
              Your progress and settings are saved locally. Close the app window or browser tab to exit.
            </p>
            <button
              type="button"
              onClick={() => setExitMessage(false)}
              className="industrial-btn mt-4 w-full rounded-lg px-4 py-2 text-sm font-medium"
            >
              Return to Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

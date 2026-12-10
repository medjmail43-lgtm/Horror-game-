import React from 'react';

interface EndingScreenProps {
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({ onPlayAgain, onMainMenu }) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#050907]/94 p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel w-full max-w-md rounded-xl p-6 text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-emerald-400">ESCAPE LIFT ASCENDING</p>
        <h2 className="font-display mt-2 text-3xl font-bold text-[#e5ebe7]">SHIFT COMPLETE</h2>
        <p className="mt-3 text-sm text-[#9aa59e] leading-relaxed">
          The containment relays locked behind you as the emergency lift climbed back toward the surface. Facility 09 remains sealed beneath the concrete — and whatever was watching in the dark is still down there.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="industrial-btn-primary rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            Start New Shift
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="industrial-btn rounded-lg px-4 py-2.5 text-sm font-medium text-[#9aa59e]"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

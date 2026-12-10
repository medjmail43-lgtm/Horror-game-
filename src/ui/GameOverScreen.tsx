import React from 'react';

interface GameOverScreenProps {
  checkpointLabel: string;
  onRetryCheckpoint: () => void;
  onMainMenu: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  checkpointLabel,
  onRetryCheckpoint,
  onMainMenu,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0404]/90 p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel w-full max-w-sm rounded-xl border-red-900/60 p-6 text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-red-400">SIGNAL LOST</p>
        <h2 className="font-display mt-2 text-3xl font-bold text-[#f3e8e8]">THE OBSERVER FOUND YOU</h2>
        <p className="mt-2 text-xs text-[#a59999]">Last Checkpoint: {checkpointLabel}</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRetryCheckpoint}
            className="industrial-btn-primary rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            Load Last Checkpoint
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

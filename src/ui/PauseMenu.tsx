import React from 'react';

interface PauseMenuProps {
  checkpointLabel: string;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  checkpointLabel,
  onResume,
  onRestartCheckpoint,
  onOpenSettings,
  onMainMenu,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel w-full max-w-sm rounded-xl p-6">
        <p className="text-xs text-[#8a958e]">Shift Paused · {checkpointLabel}</p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#e5ebe7]">PAUSED</h2>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="industrial-btn-primary rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestartCheckpoint}
            className="industrial-btn rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            Restart Checkpoint
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="industrial-btn rounded-lg px-4 py-2.5 text-sm font-medium"
          >
            Settings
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

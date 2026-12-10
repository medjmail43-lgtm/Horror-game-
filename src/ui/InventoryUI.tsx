import React, { useState } from 'react';
import { BatteryCharging, FileText, KeyRound, Radio, ShieldAlert, Wrench, X } from 'lucide-react';
import { GameItem } from '../data/Items';

interface InventoryUIProps {
  entries: Array<{ item: GameItem; quantity: number }>;
  onUseBattery: () => void;
  onClose: () => void;
}

export const InventoryUI: React.FC<InventoryUIProps> = ({ entries, onUseBattery, onClose }) => {
  const [selected, setSelected] = useState<GameItem | null>(entries[0]?.item ?? null);

  const renderIcon = (item: GameItem) => {
    switch (item.type) {
      case 'key':
        return <KeyRound className="w-5 h-5 text-amber-400" />;
      case 'battery':
        return <BatteryCharging className="w-5 h-5 text-emerald-400" />;
      case 'fuse':
        return <Wrench className="w-5 h-5 text-amber-300" />;
      case 'card':
        return <ShieldAlert className="w-5 h-5 text-sky-300" />;
      case 'recording':
        return <Radio className="w-5 h-5 text-amber-400" />;
      default:
        return <FileText className="w-5 h-5 text-[#cfd7d2]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-6"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel flex h-[min(86vh,460px)] w-full max-w-3xl flex-col rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#e5ebe7]">Field Inventory</h2>
            <p className="text-xs text-[#8a958e]">{entries.length} recorded items</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="industrial-btn flex h-10 w-10 items-center justify-center rounded-lg"
            aria-label="Close Inventory"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[#8a958e]">
            No keys, cells, or documents collected yet.
          </div>
        ) : (
          <div className="mt-3 grid flex-1 grid-cols-1 gap-3 overflow-hidden sm:grid-cols-2">
            <div className="flex flex-col gap-2 overflow-y-auto pr-1">
              {entries.map(({ item, quantity }) => {
                const isSel = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item)}
                    className={`flex min-h-[52px] items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                      isSel
                        ? 'border-amber-500/70 bg-amber-950/35'
                        : 'border-white/10 bg-[#0b100e] hover:border-white/25'
                    }`}
                  >
                    {renderIcon(item)}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-[#e2e7e3]">{item.name}</div>
                      <div className="text-[11px] text-[#8a958e] capitalize">
                        {item.type} {quantity > 1 ? `· x${quantity}` : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between overflow-y-auto rounded-lg border border-white/10 bg-[#080c0a] p-4">
              {selected ? (
                <div>
                  <div className="flex items-center gap-2.5">
                    {renderIcon(selected)}
                    <h3 className="font-display text-base font-semibold text-[#e5ebe7]">
                      {selected.name}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm text-[#9ea8a1] leading-relaxed">
                    {selected.description}
                  </p>

                  {selected.documentBody && (
                    <div className="mt-3 border-t border-white/10 pt-3 space-y-2 text-xs text-[#cbd4ce]">
                      <div className="font-mono-num font-semibold text-amber-300">
                        {selected.documentTitle}
                      </div>
                      {selected.documentBody.map((line, i) => (
                        <p key={i} className="leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}

                  {selected.audioTranscript && (
                    <div className="mt-3 border-t border-white/10 pt-3 space-y-2 text-xs text-amber-100/90">
                      <div className="font-mono-num font-semibold text-amber-400">
                        {selected.documentTitle}
                      </div>
                      {selected.audioTranscript.map((line, i) => (
                        <p key={i} className="italic leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-[#8a958e]">Select an item to inspect.</div>
              )}

              {selected?.usable && (
                <button
                  type="button"
                  onClick={onUseBattery}
                  className="industrial-btn-primary mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-medium"
                >
                  Recharge Flashlight (+45%)
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

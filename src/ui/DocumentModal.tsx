import React from 'react';
import { X } from 'lucide-react';
import { ITEMS_CATALOG } from '../data/Items';

interface DocumentModalProps {
  itemId: string;
  onClose: () => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({ itemId, onClose }) => {
  const item = ITEMS_CATALOG[itemId];
  if (!item) return null;
  const lines = item.documentBody ?? item.audioTranscript ?? [item.description];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel w-full max-w-lg rounded-xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <div className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">
              {item.type === 'recording' ? 'Audio Tape Transcript' : 'Facility Document'}
            </div>
            <h3 className="font-display mt-0.5 text-lg font-semibold text-[#e5ebe7]">
              {item.documentTitle ?? item.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="industrial-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            aria-label="Close Document"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 max-h-[55vh] space-y-2.5 overflow-y-auto pr-1 text-sm text-[#cbd4ce] leading-relaxed">
          {lines.map((line, i) => (
            <p key={i} className={item.type === 'recording' ? 'italic text-amber-100/90' : ''}>
              {line}
            </p>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="industrial-btn-primary mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-medium"
        >
          Continue
        </button>
      </div>
    </div>
  );
};

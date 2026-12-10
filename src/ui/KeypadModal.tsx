import React, { useState } from 'react';
import { Delete, X } from 'lucide-react';

interface KeypadModalProps {
  label: string;
  onSubmit: (code: string) => boolean;
  onClose: () => void;
}

export const KeypadModal: React.FC<KeypadModalProps> = ({ label, onSubmit, onClose }) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  const press = (d: string) => {
    setError(false);
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      const ok = onSubmit(next);
      if (!ok) {
        setError(true);
        setTimeout(() => setDigits(''), 420);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel w-full max-w-xs rounded-xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[#e5ebe7]">{label}</h3>
            <p className="text-xs text-[#8a958e]">Enter 4-digit access code</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="industrial-btn flex h-10 w-10 items-center justify-center rounded-lg"
            aria-label="Close Keypad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`mt-4 flex h-12 items-center justify-center rounded-lg border font-mono-num text-2xl tracking-[0.45em] ${
            error
              ? 'border-red-500/75 bg-red-950/40 text-red-300'
              : 'border-white/15 bg-[#060908] text-amber-300'
          }`}
        >
          {digits.padEnd(4, '·')}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => press(n)}
              className="industrial-btn font-mono-num h-12 rounded-lg text-lg font-semibold"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError(false);
            }}
            className="industrial-btn h-12 rounded-lg text-xs font-medium text-[#9aa59e]"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => press('0')}
            className="industrial-btn font-mono-num h-12 rounded-lg text-lg font-semibold"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setDigits((s) => s.slice(0, -1))}
            className="industrial-btn flex h-12 items-center justify-center rounded-lg"
            aria-label="Backspace"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

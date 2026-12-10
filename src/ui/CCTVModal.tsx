import React, { useState } from 'react';
import { X } from 'lucide-react';
import { LAB_DOOR_CODE } from '../data/Puzzles';

interface CCTVModalProps {
  onClose: () => void;
}

const FEEDS = [
  {
    id: 'CAM-01',
    zone: 'Reception Intake',
    note: 'Entrance bulkhead sealed. No personnel present.',
    anomaly: false,
  },
  {
    id: 'CAM-02',
    zone: 'Underground Storage',
    note: 'Steel shelves intact. Locker #2 door ajar.',
    anomaly: false,
  },
  {
    id: 'CAM-03',
    zone: 'Central Corridor North',
    note: 'SIGNAL INTERFERENCE — Tall humanoid silhouette detected staring directly into lens.',
    anomaly: true,
  },
  {
    id: 'CAM-04',
    zone: 'Research Lab Airlock',
    note: `Lab Auxiliary Power Switch located on north wall. Emergency Lab Keypad Code: ${LAB_DOOR_CODE}`,
    anomaly: false,
  },
];

export const CCTVModal: React.FC<CCTVModalProps> = ({ onClose }) => {
  const [camIndex, setCamIndex] = useState(0);
  const feed = FEEDS[camIndex];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="industrial-panel w-full max-w-xl rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#e5ebe7]">
              Security Surveillance Terminal
            </h2>
            <p className="text-xs text-[#8a958e]">Facility 09 Local Closed-Circuit Feed</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="industrial-btn flex h-10 w-10 items-center justify-center rounded-lg"
            aria-label="Close CCTV"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Simulated CRT Monitor Viewport */}
        <div className="scanline-bg relative mt-3 flex h-44 flex-col justify-between overflow-hidden rounded-lg border border-emerald-700/40 bg-[#04110b] p-4">
          <div className="flex items-center justify-between font-mono-num text-xs text-emerald-400">
            <span>{feed.id} · {feed.zone}</span>
            <span>REC 03:14:09</span>
          </div>

          {feed.anomaly ? (
            <div className="my-auto flex flex-col items-center justify-center text-center">
              <svg className="h-20 w-20 text-emerald-300/75" viewBox="0 0 80 80" fill="none">
                <ellipse cx="40" cy="22" rx="9" ry="12" fill="currentColor" opacity="0.7" />
                <circle cx="37" cy="21" r="2" fill="#04110b" />
                <circle cx="43" cy="21" r="2" fill="#04110b" />
                <path d="M29 36 L51 36 L47 68 L33 68 Z" fill="currentColor" opacity="0.55" />
                <line x1="29" y1="38" x2="20" y2="74" stroke="currentColor" strokeWidth="3.5" opacity="0.6" />
                <line x1="51" y1="38" x2="60" y2="74" stroke="currentColor" strokeWidth="3.5" opacity="0.6" />
              </svg>
              <span className="mt-1 font-mono-num text-xs font-semibold text-red-400">
                MOTION ANOMALY DETECTED
              </span>
            </div>
          ) : (
            <div className="my-auto font-mono-num text-xs text-emerald-300/80">
              [STATIC VIDEO FEED — STRUCTURAL CLEARANCE VERIFIED]
            </div>
          )}

          <div className="font-mono-num text-xs text-emerald-200/90">{feed.note}</div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {FEEDS.map((f, idx) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCamIndex(idx)}
              className={`min-h-[44px] rounded-lg border text-xs font-mono-num font-medium transition-colors ${
                camIndex === idx
                  ? 'border-emerald-400 bg-emerald-950/60 text-emerald-100'
                  : 'border-white/15 bg-[#0a0f0d] text-[#9aa59e]'
              }`}
            >
              {f.id}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

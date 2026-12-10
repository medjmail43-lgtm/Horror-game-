import React from 'react';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ message = 'Initializing Facility 09...' }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070a09] p-6">
      <svg className="spin-slow h-14 w-14 text-amber-500/85" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="2.5" strokeDasharray="18 10" />
        <circle cx="32" cy="32" r="10" stroke="#9ea89f" strokeWidth="2" />
        <line x1="32" y1="2" x2="32" y2="14" stroke="currentColor" strokeWidth="2.5" />
        <line x1="32" y1="50" x2="32" y2="62" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <p className="mt-5 font-display text-sm tracking-[0.22em] text-[#d8deda] uppercase">{message}</p>
    </div>
  );
};

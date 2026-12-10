import React, { useRef } from 'react';

interface TouchCameraProps {
  onLook: (dx: number, dy: number) => void;
  onCanvasTap?: () => void;
}

export const TouchCamera: React.FC<TouchCameraProps> = ({ onLook, onCanvasTap }) => {
  const pointerIdRef = useRef<number | null>(null);
  const lastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const totalMovedRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    totalMovedRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    totalMovedRef.current += Math.abs(dx) + Math.abs(dy);
    // Clamp huge single-frame touch jumps on wake/focus while keeping fluid swipe sensitivity
    const cDx = Math.max(-90, Math.min(90, dx));
    const cDy = Math.max(-90, Math.min(90, dy));
    onLook(cDx * 0.005, cDy * 0.0044);
  };

  const release = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    if (totalMovedRef.current < 6 && e.pointerType === 'mouse') {
      onCanvasTap?.();
    }
  };

  return (
    <div
      className="touch-zone fixed inset-0 z-10"
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      aria-label="Camera Look Area"
    />
  );
};

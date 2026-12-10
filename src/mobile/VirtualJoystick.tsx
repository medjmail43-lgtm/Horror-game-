import React, { useRef } from 'react';

interface VirtualJoystickProps {
  size: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  onMove: (x: number, y: number, autoSprint: boolean) => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  size,
  offsetX,
  offsetY,
  opacity,
  onMove,
}) => {
  const activePointerId = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);

  const maxRadius = size * 0.38;

  const setVisualKnob = (kx: number, ky: number, isActive: boolean) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    }
    if (baseRef.current) {
      baseRef.current.style.borderColor = isActive
        ? 'rgba(212, 146, 58, 0.72)'
        : 'rgba(158, 168, 159, 0.28)';
    }
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const inv = dist > 0.0001 ? clamped / dist : 0;
    const kx = dx * inv;
    const ky = dy * inv;

    setVisualKnob(kx, ky, true);

    const mag = clamped / maxRadius;
    if (mag < 0.08) {
      onMove(0, 0, false);
      return;
    }

    const curved = (mag - 0.08) / 0.92;
    const normX = (kx / clamped || 0) * curved;
    const normY = (-ky / clamped || 0) * curved;
    const sprint = normY > 0.88 && Math.abs(normX) < 0.45;
    onMove(normX, normY, sprint);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromPointer(e.clientX, e.clientY);
  };

  const release = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setVisualKnob(0, 0, false);
    onMove(0, 0, false);
  };

  const knobSize = Math.round(size * 0.42);

  return (
    <div
      className="touch-zone fixed z-20 flex items-center justify-center rounded-full"
      style={{
        left: `max(${offsetX}px, env(safe-area-inset-left))`,
        bottom: `max(${offsetY}px, env(safe-area-inset-bottom))`,
        width: `${size}px`,
        height: `${size}px`,
        opacity,
        touchAction: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      aria-label="Movement Joystick"
    >
      <div
        ref={baseRef}
        className="joystick-base relative flex items-center justify-center w-full h-full"
        style={{ borderColor: 'rgba(158, 168, 159, 0.28)' }}
      >
        <div
          ref={knobRef}
          className="joystick-knob pointer-events-none"
          style={{
            width: `${knobSize}px`,
            height: `${knobSize}px`,
            transform: 'translate3d(0px, 0px, 0)',
            willChange: 'transform',
          }}
        />
      </div>
    </div>
  );
};

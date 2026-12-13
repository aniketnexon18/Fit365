import React from 'react';

export function VoltBolt({ size = 16, color = 'var(--volt)', className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      className={className}
      aria-hidden="true"
    >
      <path d="M13.2 2L4.5 13.5H11.2L10.3 22L19.5 10.2H12.7L13.2 2Z" />
    </svg>
  );
}

export function EcgWaveform({ color = 'var(--volt)', height = 42, animate = true }) {
  return (
    <svg
      viewBox="0 0 320 56"
      preserveAspectRatio="none"
      style={{ width: '100%', height, display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ecgGlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="50%" stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor={color} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* Subtle baseline */}
      <line x1="0" y1="36" x2="320" y2="36" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      <path
        d="M0 36 L44 36 L54 32 L62 39 L70 36 L94 36 L102 28 L109 42 L117 10 L125 49 L132 31 L140 36 L186 36 L195 31 L204 38 L212 36 L236 36 L243 29 L250 43 L258 13 L266 47 L273 32 L281 36 L320 36"
        fill="none"
        stroke="url(#ecgGlowGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animate ? 'ecg-animate' : ''}
      />
    </svg>
  );
}

export function RecoveryRing({ value = 87, size = 84, strokeWidth = 8, color = 'var(--volt)' }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  const offset = circumference * (1 - clamped / 100);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`Recovery ${clamped}%`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255, 255, 255, 0.08)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </svg>
  );
}

export function StreakMatrix({ tiles = [], onToggleTile }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 6,
      }}
    >
      {tiles.map((active, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onToggleTile && onToggleTile(idx)}
          title={`Day ${idx + 1}: ${active ? 'Completed' : 'Rest / Missed'}`}
          aria-label={`Streak day ${idx + 1} ${active ? 'active' : 'inactive'}`}
          style={{
            height: 11,
            borderRadius: 2,
            border: 'none',
            padding: 0,
            cursor: onToggleTile ? 'pointer' : 'default',
            background: active ? 'var(--volt)' : 'rgba(255,255,255,0.09)',
            boxShadow: active ? '0 0 8px rgba(210, 255, 31, 0.28)' : 'none',
            transition: 'transform 0.15s ease, background-color 0.2s ease',
          }}
        />
      ))}
    </div>
  );
}

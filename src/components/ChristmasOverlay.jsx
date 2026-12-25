import React from 'react';
import '../styles/christmas.css';

const FLAKES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 4.2 + (idx % 3) * 2) % 98}%`,
  size: `${11 + (idx % 4) * 4}px`,
  duration: `${8 + (idx % 6) * 2.2}s`,
  delay: `${-(idx % 7) * 1.4}s`,
}));

export function ChristmasBanner() {
  return (
    <div className="christmas-banner" role="banner">
      <span>🎄</span>
      <span>Merry Christmas from Fit365! Keep moving &amp; stay strong this holiday season.</span>
      <span>❄️</span>
    </div>
  );
}

export function ChristmasSnowfall() {
  return (
    <div className="christmas-snow-layer" aria-hidden="true">
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="christmas-flake"
          style={{
            left: f.left,
            fontSize: f.size,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}

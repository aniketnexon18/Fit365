import React from 'react';
import { VoltBolt } from './ui/VoltVisuals';

export default function Footer({ onLaunchTracker, onJumpSection }) {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--border-subtle)',
        paddingBlock: 40,
        background: '#ffffff',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, letterSpacing: '0.12em' }}>
            <img
              src="/fit365-logo.jpg"
              alt="Fit365"
              style={{ width: 28, height: 28, borderRadius: 7, objectFit: 'cover' }}
            />
            <span>FIT365</span>
          </div>
          <p className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)', margin: '6px 0 0' }}>
            FIT365 OS 3.1 // EVERY REP. EVERY BEAT. ACCOUNTED FOR.
          </p>
          <p className="font-mono" style={{ fontSize: 11, color: 'var(--volt-ink)', fontWeight: 600, margin: '6px 0 0' }}>
            Developed in India
          </p>
          <p className="font-mono" style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '3px 0 0' }}>
            Made by Aniket kr.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
          <button type="button" className="voltra-nav-link" onClick={() => onJumpSection('widgets')}>
            WIDGETS
          </button>
          <button type="button" className="voltra-nav-link" onClick={() => onJumpSection('coach')}>
            COACH
          </button>
          <button type="button" className="voltra-nav-link" onClick={() => onJumpSection('how-it-works')}>
            HOW IT WORKS
          </button>
          <button type="button" className="voltra-nav-link" style={{ color: 'var(--volt-ink)', fontWeight: 700 }} onClick={onLaunchTracker}>
            OPEN LIVE TRACKER →
          </button>
        </div>
      </div>
    </footer>
  );
}

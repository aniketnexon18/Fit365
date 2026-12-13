import React from 'react';
import { ArrowRight, RefreshCw, Play } from 'lucide-react';
import { EcgWaveform, RecoveryRing, StreakMatrix, VoltBolt } from './ui/VoltVisuals';
import { getZoneFromBpm } from '../utils/formatters';
import './HeroSection.css';

export default function HeroSection({
  telemetry,
  prescription,
  isSwappedEasy,
  onStartTrainingFree,
  onSeeSystem,
  onStartSession,
  onSwapEasy,
  onCycleHr,
  onToggleStreakTile,
}) {
  const zoneInfo = getZoneFromBpm(telemetry.heartRate);

  return (
    <section className="hero-section bg-grid-pattern">
      <div className="hero-ambient-glow" aria-hidden="true" />

      <div className="container hero-grid">
        {/* Left Hero Column */}
        <div className="hero-copy">
          <span className="eyebrow">AI FITNESS TRACKER · SMART WIDGETS</span>

          <h1 className="hero-headline">
            EVERY REP.
            <br />
            <span className="hero-headline-volt">EVERY BEAT.</span>
            <br />
            ACCOUNTED
            <br />
            FOR.
          </h1>

          <p className="hero-subcopy">
            Fit365 reads your heart rate, recovery, sleep, and strain — then its AI coach
            turns the noise into <strong>one clear instruction a day</strong>. Glanceable
            widgets. Zero spreadsheet-brain.
          </p>

          <div className="hero-cta-row">
            <button
              type="button"
              className="btn-volt"
              onClick={onStartTrainingFree}
            >
              START TRAINING FREE
            </button>

            <button
              type="button"
              className="btn-ghost"
              onClick={onSeeSystem}
            >
              <span>SEE THE SYSTEM</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="hero-compat">
            <span>WORKS WITH</span>
            <span>APPLE WATCH</span>
            <span className="hero-compat-dot">·</span>
            <span>GARMIN</span>
            <span className="hero-compat-dot">·</span>
            <span>WHOOP</span>
            <span className="hero-compat-dot">·</span>
            <span>PIXEL WATCH</span>
          </div>
        </div>

        {/* Right Hero Column: Live Telemetry HUD */}
        <div className="hero-hud-wrapper">
          <div className="hero-hud-header">
            <span>{telemetry.osVersion}</span>
          </div>

          {/* Heart Rate Card */}
          <div className="hud-card hud-hr-card">
            <div className="hud-card-top">
              <span className="hud-label">HEART RATE</span>
              <span className="hud-live-tag">
                <span className="live-dot" />
                LIVE
              </span>
            </div>

            <div className="hud-hr-main">
              <div className="hud-hr-value">
                <span>{telemetry.heartRate}</span>
                <span className="hud-hr-unit">BPM</span>
              </div>

              <button
                type="button"
                className="hud-zone-btn"
                onClick={onCycleHr}
                title="Click to simulate heart rate zone"
                style={{ color: zoneInfo.color, borderColor: `${zoneInfo.color}44` }}
              >
                {zoneInfo.zone}
              </button>
            </div>

            <EcgWaveform color={zoneInfo.color} height={44} />
          </div>

          {/* Recovery & Streak Row */}
          <div className="hud-mid-grid">
            <div className="hud-card hud-mini-card">
              <div className="hud-card-top" style={{ marginBottom: 0 }}>
                <span className="hud-label">RECOVERY</span>
                <span className="hud-label">{telemetry.recoveryTime}</span>
              </div>

              <div className="hud-recovery-body">
                <RecoveryRing value={telemetry.recovery} size={74} strokeWidth={7} />
                <div>
                  <div className="hud-recovery-num">{telemetry.recovery}</div>
                  <div className="hud-recovery-status">{telemetry.recoveryStatus}</div>
                  <div className="hud-recovery-hrv">HRV {telemetry.hrvDelta} ▲</div>
                </div>
              </div>
            </div>

            <div className="hud-card hud-mini-card">
              <div className="hud-card-top" style={{ marginBottom: 0 }}>
                <span className="hud-label">STREAK</span>
                <span className="hud-label" style={{ color: 'var(--volt)' }}>
                  {telemetry.streakPb}
                </span>
              </div>

              <div className="hud-streak-val">
                <span>{telemetry.streakDays}</span>
                <span className="hud-streak-unit">DAYS</span>
              </div>

              <StreakMatrix
                tiles={telemetry.streakTiles}
                onToggleTile={onToggleStreakTile}
              />
            </div>
          </div>

          {/* AI Coach Card */}
          <div className="hud-card hud-coach-card">
            <div className="hud-card-top" style={{ marginBottom: 0 }}>
              <span className="hud-badge">
                <VoltBolt size={11} />
                {prescription.badge}
              </span>
              <span className="hud-label">{prescription.timestamp}</span>
            </div>

            <p className="hud-coach-msg">{prescription.message}</p>

            <div className="hud-coach-actions">
              <button
                type="button"
                className="btn-volt btn-volt-sm"
                onClick={onStartSession}
              >
                <Play size={11} fill="currentColor" />
                START SESSION
              </button>

              <button
                type="button"
                className="btn-subtle"
                onClick={onSwapEasy}
              >
                <RefreshCw size={12} />
                {isSwappedEasy ? 'RESTORE VO₂ SESSION' : 'SWAP FOR EASY'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

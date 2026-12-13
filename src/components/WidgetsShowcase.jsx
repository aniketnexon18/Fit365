import React from 'react';
import { Flame, Moon, Gauge, Droplets, ArrowUpRight } from 'lucide-react';
import { TELEMETRY_MODES } from '../data/sampleData';
import { EcgWaveform, RecoveryRing, StreakMatrix } from './ui/VoltVisuals';
import { getZoneFromBpm } from '../utils/formatters';
import './LandingSections.css';

export default function WidgetsShowcase({
  telemetry,
  onSelectTelemetryMode,
  onToggleStreakTile,
  onOpenAppTab,
}) {
  const zoneInfo = getZoneFromBpm(telemetry.heartRate);
  const strainPct = Math.min(100, Math.round((telemetry.dailyStrain / 21) * 100));
  const hydrationPct = Math.min(100, Math.round((telemetry.hydrationLiters / telemetry.hydrationTarget) * 100));

  return (
    <section id="widgets" className="section-pad" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">SMART WIDGET SYSTEM</span>
            <h2 className="section-title">
              GLANCEABLE WIDGETS. <span>ZERO NOISE.</span>
            </h2>
          </div>
          <p className="section-desc">
            Every metric lives inside a high-contrast tactical tile built to read mid-stride.
            Test the live telemetry stream below or open the full interactive tracker.
          </p>
        </div>

        {/* Live Telemetry Simulator Bar */}
        <div className="sim-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="live-dot" />
            <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>
              LIVE TELEMETRY SIMULATOR // TEST ZONE RESPONSE
            </span>
          </div>

          <div className="sim-btn-group">
            {TELEMETRY_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`sim-btn ${telemetry.heartRate === mode.bpm ? 'active' : ''}`}
                onClick={() => onSelectTelemetryMode(mode)}
              >
                {mode.label} · {mode.bpm} BPM
              </button>
            ))}
          </div>
        </div>

        {/* 6 Interactive Widgets */}
        <div className="widgets-grid">
          {/* 1. Heart Rate Widget */}
          <div className="hud-card widget-box">
            <div className="hud-card-top">
              <span className="hud-label">01 // HEART RATE</span>
              <span className="hud-live-tag" style={{ color: zoneInfo.color }}>
                <span className="live-dot" style={{ background: zoneInfo.color }} />
                {zoneInfo.short}
              </span>
            </div>
            <div>
              <div className="widget-big-num">
                {telemetry.heartRate}{' '}
                <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  BPM
                </span>
              </div>
              <div className="font-mono" style={{ fontSize: 11, color: zoneInfo.color, marginTop: 4 }}>
                {zoneInfo.zone}
              </div>
            </div>
            <EcgWaveform color={zoneInfo.color} height={44} />
          </div>

          {/* 2. Recovery & HRV */}
          <div className="hud-card widget-box">
            <div className="hud-card-top">
              <span className="hud-label">02 // RECOVERY &amp; HRV</span>
              <span className="hud-label">{telemetry.recoveryTime}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <RecoveryRing value={telemetry.recovery} size={82} strokeWidth={8} />
              <div>
                <div className="widget-big-num">{telemetry.recovery}%</div>
                <div className="font-mono" style={{ fontSize: 11, color: 'var(--volt)', marginTop: 4 }}>
                  {telemetry.recoveryStatus} · HRV {telemetry.hrvMs}ms ({telemetry.hrvDelta})
                </div>
                <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  RHR {telemetry.restingHr} BPM
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-subtle"
              style={{ alignSelf: 'flex-start', paddingLeft: 0 }}
              onClick={() => onOpenAppTab('analytics')}
            >
              Inspect 7-day HRV curve <ArrowUpRight size={13} />
            </button>
          </div>

          {/* 3. Streak Matrix */}
          <div className="hud-card widget-box">
            <div className="hud-card-top">
              <span className="hud-label">03 // CONSISTENCY STREAK</span>
              <span className="hud-label" style={{ color: 'var(--volt)' }}>
                {telemetry.streakPb}
              </span>
            </div>
            <div>
              <div className="widget-big-num">
                {telemetry.streakDays}{' '}
                <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  DAYS
                </span>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '6px 0 14px' }}>
                Click any tile to toggle daily training check-ins.
              </p>
              <StreakMatrix tiles={telemetry.streakTiles} onToggleTile={onToggleStreakTile} />
            </div>
          </div>

          {/* 4. Sleep Architecture */}
          <div className="hud-card widget-box">
            <div className="hud-card-top">
              <span className="hud-label">04 // SLEEP ARCHITECTURE</span>
              <Moon size={14} color="var(--status-sleep)" />
            </div>
            <div>
              <div className="widget-big-num">
                {telemetry.sleepHours.toFixed(1)}
                <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 4 }}>
                  HRS
                </span>
              </div>
              <div className="font-mono" style={{ fontSize: 11, color: 'var(--status-sleep)', marginTop: 4 }}>
                {telemetry.sleepQuality}% SLEEP EFFICIENCY · DEBT CLEARED
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '24% 27% 46% 3%', gap: 3, height: 10 }}>
              <div title="Deep 1.9h" style={{ background: '#52d1ff', borderRadius: 2 }} />
              <div title="REM 2.1h" style={{ background: 'var(--volt)', borderRadius: 2 }} />
              <div title="Light 3.7h" style={{ background: '#3a463a', borderRadius: 2 }} />
              <div title="Awake 0.2h" style={{ background: '#ff5d47', borderRadius: 2 }} />
            </div>
          </div>

          {/* 5. Strain & Load */}
          <div className="hud-card widget-box">
            <div className="hud-card-top">
              <span className="hud-label">05 // DAILY STRAIN</span>
              <Flame size={14} color="var(--volt)" />
            </div>
            <div>
              <div className="widget-big-num">
                {telemetry.dailyStrain.toFixed(1)}
                <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 6 }}>
                  / 21.0
                </span>
              </div>
              <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                TARGET WINDOW: {telemetry.strainTarget.toFixed(1)} · {telemetry.caloriesBurned} KCAL
              </div>
            </div>
            <div>
              <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${strainPct}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #9ec412, var(--volt))',
                    transition: 'width 0.35s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* 6. VO2 & Hydration */}
          <div className="hud-card widget-box">
            <div className="hud-card-top">
              <span className="hud-label">06 // VO₂ MAX &amp; HYDRATION</span>
              <Gauge size={14} color="var(--volt)" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div className="widget-big-num">{telemetry.vo2Max}</div>
                <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--volt)', marginTop: 4 }}>
                  ELITE 95TH PCT
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                  <Droplets size={14} color="var(--status-sleep)" />
                  <span>{telemetry.hydrationLiters.toFixed(1)}L</span>
                </div>
                <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {hydrationPct}% OF {telemetry.hydrationTarget}L
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-volt btn-volt-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => onOpenAppTab('overview')}
            >
              OPEN LIVE HUD
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

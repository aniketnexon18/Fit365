import React from 'react';
import { Watch, CheckCircle2, RefreshCw } from 'lucide-react';
import './LandingSections.css';

const STEPS = [
  {
    num: '01',
    title: 'PASSIVE WEARABLE FUSION',
    desc: 'Pair Apple Watch, Garmin, WHOOP, or Pixel Watch in seconds. Fit365 streams raw HR, RMSSD HRV, and sleep stages in the background.',
  },
  {
    num: '02',
    title: 'SIGNAL OVER SPREADSHEETS',
    desc: 'Our engine strips sensor artifacts and weights your 14-day baseline so single-night noise never derails your training block.',
  },
  {
    num: '03',
    title: 'ONE CLEAR DAILY CALL',
    desc: 'Wake up at 06:58 to one decisive prescription — exact intervals, target pace, and a 1-tap "Swap for Easy" safety valve.',
  },
];

export default function HowItWorksSection({ wearables, onToggleWearable }) {
  return (
    <section id="how-it-works" className="section-pad" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">HOW FIT365 WORKS</span>
            <h2 className="section-title">
              BUILT FOR YOUR <span>WRIST.</span>
            </h2>
          </div>
          <p className="section-desc">
            No proprietary strap required. Connect the wearable you already wear and toggle
            live telemetry sync below.
          </p>
        </div>

        <div className="steps-grid">
          {STEPS.map((step) => (
            <div key={step.num} className="hud-card step-card">
              <div className="step-num">{step.num}</div>
              <h3 className="font-mono" style={{ fontSize: 13, letterSpacing: '0.1em', margin: '0 0 10px' }}>
                {step.title}
              </h3>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="devices-grid">
          {wearables.map((device) => (
            <div key={device.id} className="hud-card device-card">
              <div>
                <div className="hud-card-top" style={{ marginBottom: 12 }}>
                  <span className="hud-label">{device.short}</span>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: 10,
                      color: device.connected ? 'var(--volt)' : 'var(--text-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    {device.connected ? <CheckCircle2 size={12} /> : <Watch size={12} />}
                    {device.connected ? 'SYNCED' : 'STANDBY'}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{device.name}</div>
                <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {device.protocol} · {device.sampleRate}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {device.metrics.map((m) => (
                  <span
                    key={m}
                    className="font-mono"
                    style={{
                      fontSize: 10,
                      padding: '3px 7px',
                      borderRadius: 4,
                      background: 'rgba(255,255,255,0.04)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {m}
                  </span>
                ))}
              </div>

              <button
                type="button"
                className={device.connected ? 'btn-ghost' : 'btn-volt btn-volt-sm'}
                style={{ width: '100%', padding: '9px 12px', fontSize: 11 }}
                onClick={() => onToggleWearable(device.id)}
              >
                <RefreshCw size={12} />
                {device.connected ? `DISCONNECT (${device.lastSync})` : 'CONNECT DEVICE'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

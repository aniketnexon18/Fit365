import React, { useState } from 'react';
import { Send, Play } from 'lucide-react';
import { COACH_PRESETS } from '../data/sampleData';
import { computeReadiness } from '../utils/formatters';
import { RecoveryRing, VoltBolt } from './ui/VoltVisuals';
import './LandingSections.css';

export default function CoachSection({ onLaunchSession }) {
  const [inputs, setInputs] = useState({
    sleep: 8.0,
    hrvDelta: 12,
    yesterdayStrain: 9.8,
    soreness: 2,
  });
  const [question, setQuestion] = useState('');
  const [coachReply, setCoachReply] = useState(
    'Ask me anything about today’s pacing, swapping intervals, or recovery fueling.'
  );

  const readiness = computeReadiness(inputs);

  const handleAskCoach = (e) => {
    e.preventDefault();
    const q = question.trim().toLowerCase();
    if (!q) return;

    if (q.includes('pace') || q.includes('fast') || q.includes('vo2')) {
      setCoachReply(
        `At readiness ${readiness.score}, target 4:32/km on work intervals and let heart rate recover below 136 BPM between reps.`
      );
    } else if (q.includes('swap') || q.includes('tired') || q.includes('sore')) {
      setCoachReply(
        'If legs feel heavy after warm-up, tap SWAP FOR EASY to lock a 35:00 Zone 2 flush at 5:35/km and preserve your streak.'
      );
    } else if (q.includes('sleep') || q.includes('hrv')) {
      setCoachReply(
        `Your HRV delta (${inputs.hrvDelta >= 0 ? `+${inputs.hrvDelta}` : inputs.hrvDelta}ms) and ${inputs.sleep.toFixed(1)}h sleep drive ${readiness.status} status.`
      );
    } else {
      setCoachReply(
        `Based on ${readiness.score}% readiness (${readiness.status}): ${readiness.instruction}`
      );
    }
    setQuestion('');
  };

  return (
    <section id="coach" className="section-pad" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">ADAPTIVE AI COACH</span>
            <h2 className="section-title">
              ONE CLEAR <span>INSTRUCTION</span> A DAY.
            </h2>
          </div>
          <p className="section-desc">
            No generic 12-week PDFs. Simulate your morning biometrics below to see how Fit365
            recalibrates intensity in real time.
          </p>
        </div>

        <div className="coach-grid">
          {/* Left: Biometric Sandbox Controls */}
          <div className="hud-card coach-panel">
            <div className="hud-card-top" style={{ marginBottom: 0 }}>
              <span className="hud-label">MORNING BIOMETRIC SANDBOX</span>
              <span className="hud-label">LIVE ENGINE</span>
            </div>

            <div className="preset-row">
              {COACH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="sim-btn"
                  onClick={() =>
                    setInputs({
                      sleep: preset.sleep,
                      hrvDelta: preset.hrvDelta,
                      yesterdayStrain: preset.yesterdayStrain,
                      soreness: preset.soreness,
                    })
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="slider-field">
              <div className="slider-label-row">
                <span>SLEEP DURATION</span>
                <strong style={{ color: 'var(--volt)' }}>{inputs.sleep.toFixed(1)} HRS</strong>
              </div>
              <input
                type="range"
                min="4.5"
                max="9.5"
                step="0.1"
                value={inputs.sleep}
                className="volt-range"
                onChange={(e) => setInputs((p) => ({ ...p, sleep: Number(e.target.value) }))}
              />
            </div>

            <div className="slider-field">
              <div className="slider-label-row">
                <span>HRV DELTA VS BASELINE</span>
                <strong style={{ color: inputs.hrvDelta >= 0 ? 'var(--volt)' : 'var(--status-strain)' }}>
                  {inputs.hrvDelta >= 0 ? `+${inputs.hrvDelta}` : inputs.hrvDelta} ms
                </strong>
              </div>
              <input
                type="range"
                min="-20"
                max="20"
                step="1"
                value={inputs.hrvDelta}
                className="volt-range"
                onChange={(e) => setInputs((p) => ({ ...p, hrvDelta: Number(e.target.value) }))}
              />
            </div>

            <div className="slider-field">
              <div className="slider-label-row">
                <span>YESTERDAY STRAIN LOAD</span>
                <strong>{inputs.yesterdayStrain.toFixed(1)} / 21.0</strong>
              </div>
              <input
                type="range"
                min="4"
                max="20.5"
                step="0.5"
                value={inputs.yesterdayStrain}
                className="volt-range"
                onChange={(e) => setInputs((p) => ({ ...p, yesterdayStrain: Number(e.target.value) }))}
              />
            </div>

            <div className="slider-field">
              <div className="slider-label-row">
                <span>MUSCLE SORENESS (1–10)</span>
                <strong>{inputs.soreness} / 10</strong>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={inputs.soreness}
                className="volt-range"
                onChange={(e) => setInputs((p) => ({ ...p, soreness: Number(e.target.value) }))}
              />
            </div>
          </div>

          {/* Right: Live AI Coach Prescription Output */}
          <div
            className="hud-card coach-panel"
            style={{
              background: 'linear-gradient(155deg, rgba(24, 30, 18, 0.95) 0%, rgba(11, 14, 10, 0.98) 100%)',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div className="hud-card-top">
                <span className="hud-badge">
                  <VoltBolt size={11} />
                  COACH OUTPUT // {readiness.tag}
                </span>
                <span className="hud-label">TODAY · 06:58</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 20, margin: '14px 0 18px' }}>
                <RecoveryRing value={readiness.score} size={86} strokeWidth={8} color={readiness.color} />
                <div>
                  <div className="font-display" style={{ fontSize: 44, fontWeight: 800, lineHeight: 0.95 }}>
                    {readiness.score}
                  </div>
                  <div className="font-mono" style={{ fontSize: 11, fontWeight: 700, color: readiness.color, marginTop: 4 }}>
                    {readiness.status}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {readiness.headline}
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(210,255,31,0.18)',
                  fontSize: 14.5,
                  lineHeight: 1.6,
                  color: 'var(--text-primary)',
                }}
              >
                {readiness.instruction}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <form onSubmit={handleAskCoach} style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask Coach (e.g. 'What pace should I hold?')"
                  aria-label="Ask AI Coach"
                  style={{
                    flex: 1,
                    background: '#0a0c0a',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 6,
                    padding: '10px 12px',
                    color: 'var(--text-primary)',
                    fontSize: 13,
                  }}
                />
                <button type="submit" className="btn-ghost" style={{ padding: '10px 14px' }}>
                  <Send size={14} />
                </button>
              </form>

              <div className="font-mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--volt)' }}>COACH:</strong> {coachReply}
              </div>

              <div>
                <button type="button" className="btn-volt btn-volt-sm" onClick={onLaunchSession}>
                  <Play size={11} fill="currentColor" />
                  RUN THIS IN LIVE TRACKER
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

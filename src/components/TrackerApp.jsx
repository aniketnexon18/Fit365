import React, { useState } from 'react';
import {
  LayoutDashboard,
  Play,
  Pause,
  Square,
  SkipForward,
  Flag,
  BarChart3,
  ClipboardList,
  MessageSquare,
  Plus,
  Trash2,
  RotateCcw,
  Droplets,
  RefreshCw,
  Send,
  Watch,
  CheckCircle2,
} from 'lucide-react';
import {
  COACH_PRESCRIPTIONS,
  HR_ZONES_DATA,
  TELEMETRY_MODES,
  WEEKLY_TREND_DATA,
} from '../data/sampleData';
import { EcgWaveform, RecoveryRing, StreakMatrix, VoltBolt } from './ui/VoltVisuals';
import { computeReadiness, formatTimer, getZoneFromBpm } from '../utils/formatters';
import './TrackerApp.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'train', label: 'Train', icon: Play },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'log', label: 'Log', icon: ClipboardList },
  { id: 'coach', label: 'Coach', icon: MessageSquare },
];

export default function TrackerApp({
  activeTab,
  onChangeTab,
  athleteName,
  timeGreeting,
  telemetry,
  setTelemetry,
  prescription,
  isSwappedEasy,
  onSwapEasy,
  session,
  onToggleSession,
  onSelectSessionPlan,
  onSkipInterval,
  onAddLap,
  onCompleteSession,
  onResetSession,
  workouts,
  onOpenLogModal,
  onDeleteWorkout,
  onResetDemo,
  wearables,
  onToggleWearable,
  onToggleStreakTile,
}) {
  const [trendMetric, setTrendMetric] = useState('recovery');
  const [logFilter, setLogFilter] = useState('All');
  const [logSearch, setLogSearch] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'coach',
      text: prescription.message,
      time: '06:58',
    },
  ]);

  const [checkIn, setCheckIn] = useState({
    sleep: telemetry.sleepHours,
    hrvDelta: 12,
    soreness: 2,
  });

  const activeBpm = session.isRunning || session.elapsedSec > 0 ? session.liveBpm : telemetry.heartRate;
  const zoneInfo = getZoneFromBpm(activeBpm);

  const currentInterval =
    session.intervals[session.intervalIndex] || session.intervals[session.intervals.length - 1];
  const intervalRemaining = Math.max(0, (currentInterval?.durationSec || 60) - session.intervalElapsedSec);
  const intervalPct = currentInterval
    ? Math.min(100, Math.round((session.intervalElapsedSec / currentInterval.durationSec) * 100))
    : 0;

  const filteredWorkouts = workouts.filter((w) => {
    const matchesType = logFilter === 'All' || w.type === logFilter;
    const matchesQuery =
      !logSearch.trim() ||
      w.title.toLowerCase().includes(logSearch.toLowerCase()) ||
      w.notes.toLowerCase().includes(logSearch.toLowerCase());
    return matchesType && matchesQuery;
  });

  const handleApplyCheckIn = () => {
    const res = computeReadiness({
      sleep: checkIn.sleep,
      hrvDelta: checkIn.hrvDelta,
      yesterdayStrain: 9.8,
      soreness: checkIn.soreness,
    });
    setTelemetry((prev) => ({
      ...prev,
      recovery: res.score,
      recoveryStatus: res.status,
      sleepHours: checkIn.sleep,
      hrvDelta: `${checkIn.hrvDelta >= 0 ? `+${checkIn.hrvDelta}` : checkIn.hrvDelta}ms`,
      hrvMs: Math.max(38, 66 + checkIn.hrvDelta),
    }));
  };

  const sendCoachPrompt = (promptText) => {
    const text = promptText.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    let reply = `At ${telemetry.recovery}% readiness (${telemetry.recoveryStatus}), stick to ${prescription.title} (${prescription.paceTarget}).`;

    if (lower.includes('pace') || lower.includes('target')) {
      reply = `Hold ${prescription.paceTarget} during work blocks. Keep Zone 4 threshold crisp without redlining into Zone 5 until repeat 4.`;
    } else if (lower.includes('swap') || lower.includes('easy')) {
      reply =
        'Want a lower-strain day? Click SWAP FOR EASY to switch immediately to a 35:00 Zone 2 flush at 5:35/km.';
    } else if (lower.includes('sleep') || lower.includes('hrv')) {
      reply = `Sleep is ${telemetry.sleepHours.toFixed(1)}h (${telemetry.sleepQuality}% efficiency) and HRV is ${telemetry.hrvDelta} above your 14-day baseline.`;
    }

    setChatMessages((prev) => [
      ...prev,
      { sender: 'user', text, time: 'NOW' },
      { sender: 'coach', text: reply, time: 'NOW' },
    ]);
    setChatInput('');
  };

  return (
    <div className="tracker-shell">
      {/* Desktop / Tablet Sidebar */}
      <aside className="tracker-sidebar">
        <div>
          <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.14em', marginBottom: 14, paddingLeft: 10 }}>
            {telemetry.osVersion}
          </div>

          <nav className="tracker-nav-list" aria-label="Tracker Sections">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`tracker-nav-item ${activeTab === t.id ? 'active' : ''}`}
                  onClick={() => onChangeTab(t.id)}
                >
                  <Icon size={16} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer-box hud-card" style={{ padding: 14 }}>
          <div className="font-mono" style={{ fontSize: 10, color: 'var(--volt)', marginBottom: 6 }}>
            ACTIVE STREAK
          </div>
          <div className="font-display" style={{ fontSize: 32, fontWeight: 800, lineHeight: 1 }}>
            {telemetry.streakDays} DAYS
          </div>
          <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
            VO₂ MAX {telemetry.vo2Max} · RHR {telemetry.restingHr}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="tracker-main">
        {/* Top Live Status Strip */}
        <div className="tracker-topbar">
          <div>
            <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--volt-ink)', fontWeight: 700, letterSpacing: '0.14em' }}>
              FIT365 TRACKER // {activeTab.toUpperCase()}
              {athleteName ? ` · WELCOME, ${timeGreeting?.toUpperCase()}, ${athleteName.toUpperCase()}` : ''}
            </div>
            <h1 className="font-display" style={{ fontSize: 32, fontWeight: 800, margin: '2px 0 0', textTransform: 'uppercase' }}>
              {activeTab === 'overview' && 'Daily Readiness & Live Telemetry'}
              {activeTab === 'train' && 'Live Interval Session Runner'}
              {activeTab === 'analytics' && 'Biometrics, Sleep & HR Zones'}
              {activeTab === 'log' && 'Workout Log & History'}
              {activeTab === 'coach' && 'AI Coach & Connected Wearables'}
            </h1>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="hud-badge">
              <span className="live-dot" />
              {activeBpm} BPM · {zoneInfo.short}
            </div>
            <button type="button" className="btn-volt btn-volt-sm" onClick={onOpenLogModal}>
              <Plus size={13} />
              LOG WORKOUT
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="tracker-grid-3">
              {/* Heart Rate Card */}
              <div className="hud-card tracker-card">
                <div className="hud-card-top">
                  <span className="hud-label">HEART RATE</span>
                  <span className="hud-live-tag" style={{ color: zoneInfo.color }}>
                    <span className="live-dot" style={{ background: zoneInfo.color }} />
                    LIVE
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div className="font-display" style={{ fontSize: 48, fontWeight: 800, lineHeight: 1 }}>
                    {activeBpm} <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>BPM</span>
                  </div>
                  <span className="font-mono" style={{ fontSize: 10.5, color: zoneInfo.color }}>{zoneInfo.zone}</span>
                </div>
                <EcgWaveform color={zoneInfo.color} height={40} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {TELEMETRY_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`sim-btn ${telemetry.heartRate === m.bpm ? 'active' : ''}`}
                      style={{ padding: '4px 8px', fontSize: 10 }}
                      onClick={() => setTelemetry((p) => ({ ...p, heartRate: m.bpm, zone: m.zone }))}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recovery Card */}
              <div className="hud-card tracker-card">
                <div className="hud-card-top">
                  <span className="hud-label">RECOVERY</span>
                  <span className="hud-label">{telemetry.recoveryTime}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 6 }}>
                  <RecoveryRing value={telemetry.recovery} size={80} strokeWidth={8} />
                  <div>
                    <div className="font-display" style={{ fontSize: 44, fontWeight: 800, lineHeight: 0.95 }}>
                      {telemetry.recovery}
                    </div>
                    <div className="font-mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--volt)', marginTop: 4 }}>
                      {telemetry.recoveryStatus}
                    </div>
                    <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                      HRV {telemetry.hrvMs}ms ({telemetry.hrvDelta} ▲)
                    </div>
                  </div>
                </div>
              </div>

              {/* Streak & Hydration */}
              <div className="hud-card tracker-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div className="hud-card-top">
                    <span className="hud-label">STREAK</span>
                    <span className="hud-label" style={{ color: 'var(--volt)' }}>PB</span>
                  </div>
                  <div className="font-display" style={{ fontSize: 42, fontWeight: 800, lineHeight: 1, marginBottom: 10 }}>
                    {telemetry.streakDays}{' '}
                    <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>DAYS</span>
                  </div>
                  <StreakMatrix tiles={telemetry.streakTiles} onToggleTile={onToggleStreakTile} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <span className="font-mono" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Droplets size={13} color="var(--status-sleep)" />
                    {telemetry.hydrationLiters.toFixed(1)} / {telemetry.hydrationTarget}L
                  </span>
                  <button
                    type="button"
                    className="sim-btn"
                    style={{ padding: '4px 10px', fontSize: 10 }}
                    onClick={() =>
                      setTelemetry((p) => ({
                        ...p,
                        hydrationLiters: Math.min(4.5, Number((p.hydrationLiters + 0.25).toFixed(2))),
                      }))
                    }
                  >
                    +250ml
                  </button>
                </div>
              </div>
            </div>

            <div className="tracker-grid-2">
              {/* Today's Coach Instruction */}
              <div className="hud-card tracker-card" style={{ background: 'linear-gradient(155deg, rgba(24,30,18,0.95), rgba(11,14,10,0.98))' }}>
                <div className="hud-card-top">
                  <span className="hud-badge">
                    <VoltBolt size={11} />
                    {prescription.badge} // {prescription.tag}
                  </span>
                  <span className="hud-label">{prescription.timestamp}</span>
                </div>
                <h2 className="font-display" style={{ fontSize: 28, fontWeight: 800, margin: '6px 0 8px' }}>
                  {prescription.title}
                </h2>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 18px' }}>
                  {prescription.message}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="btn-volt btn-volt-sm"
                    onClick={() => {
                      onChangeTab('train');
                      if (!session.isRunning) onToggleSession(true);
                    }}
                  >
                    <Play size={12} fill="currentColor" />
                    START SESSION
                  </button>
                  <button type="button" className="btn-subtle" onClick={onSwapEasy}>
                    <RefreshCw size={12} />
                    {isSwappedEasy ? 'RESTORE VO₂ SESSION' : 'SWAP FOR EASY'}
                  </button>
                </div>
              </div>

              {/* Morning Biometric Check-in */}
              <div className="hud-card tracker-card">
                <div className="hud-card-top">
                  <span className="hud-label">MORNING CHECK-IN CALIBRATION</span>
                  <span className="hud-label">STRAIN {telemetry.dailyStrain.toFixed(1)}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="slider-field">
                    <div className="slider-label-row">
                      <span>SLEEP LOGGED</span>
                      <strong style={{ color: 'var(--volt)' }}>{checkIn.sleep.toFixed(1)} HRS</strong>
                    </div>
                    <input
                      type="range"
                      min="4.5"
                      max="9.5"
                      step="0.1"
                      value={checkIn.sleep}
                      className="volt-range"
                      onChange={(e) => setCheckIn((p) => ({ ...p, sleep: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="slider-field">
                    <div className="slider-label-row">
                      <span>HRV DELTA</span>
                      <strong>{checkIn.hrvDelta >= 0 ? `+${checkIn.hrvDelta}` : checkIn.hrvDelta} ms</strong>
                    </div>
                    <input
                      type="range"
                      min="-20"
                      max="20"
                      step="1"
                      value={checkIn.hrvDelta}
                      className="volt-range"
                      onChange={(e) => setCheckIn((p) => ({ ...p, hrvDelta: Number(e.target.value) }))}
                    />
                  </div>
                  <button type="button" className="btn-ghost" style={{ padding: '9px 14px', fontSize: 11 }} onClick={handleApplyCheckIn}>
                    RECALCULATE DAILY READINESS
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE INTERVAL RUNNER */}
        {activeTab === 'train' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Plan Selector */}
            <div className="sim-strip" style={{ marginBottom: 0 }}>
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                SELECT WORKOUT PROTOCOL
              </span>
              <div className="sim-btn-group">
                {Object.values(COACH_PRESCRIPTIONS).map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    className={`sim-btn ${session.planId === plan.id ? 'active' : ''}`}
                    onClick={() => onSelectSessionPlan(plan)}
                  >
                    {plan.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="tracker-grid-2">
              {/* Live Timer & Telemetry */}
              <div className="hud-card tracker-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
                <div>
                  <div className="hud-card-top">
                    <span className="hud-badge">
                      <span className="live-dot" />
                      {session.isRunning ? 'SESSION ACTIVE' : session.elapsedSec > 0 ? 'PAUSED' : 'READY TO START'}
                    </span>
                    <span className="hud-label">{session.planTitle}</span>
                  </div>

                  <div style={{ textAlign: 'center', padding: '14px 0' }}>
                    <div className="font-mono" style={{ fontSize: 11, color: 'var(--volt)', letterSpacing: '0.12em' }}>
                      {currentInterval?.label || 'COMPLETE'} · {currentInterval?.zone}
                    </div>
                    <div className="font-display" style={{ fontSize: 'clamp(58px, 8vw, 76px)', fontWeight: 900, lineHeight: 1, margin: '6px 0' }}>
                      {formatTimer(session.elapsedSec)}
                    </div>
                    <div className="font-mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      INTERVAL REMAINING: <strong style={{ color: 'var(--text-primary)' }}>{formatTimer(intervalRemaining)}</strong>
                    </div>
                  </div>

                  <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden', marginBottom: 16 }}>
                    <div
                      style={{
                        width: `${intervalPct}%`,
                        height: '100%',
                        background: 'var(--volt)',
                        transition: 'width 0.3s linear',
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, textAlign: 'center' }}>
                    <div style={{ padding: 10, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                      <div className="hud-label">LIVE HR</div>
                      <div className="font-display" style={{ fontSize: 28, fontWeight: 800, color: zoneInfo.color }}>
                        {session.liveBpm}
                      </div>
                    </div>
                    <div style={{ padding: 10, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                      <div className="hud-label">DISTANCE</div>
                      <div className="font-display" style={{ fontSize: 28, fontWeight: 800 }}>
                        {session.distanceKm.toFixed(2)} <span className="font-mono" style={{ fontSize: 10 }}>KM</span>
                      </div>
                    </div>
                    <div style={{ padding: 10, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                      <div className="hud-label">BURN</div>
                      <div className="font-display" style={{ fontSize: 28, fontWeight: 800 }}>
                        {Math.round(session.calories)} <span className="font-mono" style={{ fontSize: 10 }}>KCAL</span>
                      </div>
                    </div>
                  </div>
                </div>

                <EcgWaveform color={zoneInfo.color} height={36} animate={session.isRunning} />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button type="button" className="btn-volt btn-volt-sm" onClick={() => onToggleSession(!session.isRunning)}>
                    {session.isRunning ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
                    {session.isRunning ? 'PAUSE' : session.elapsedSec > 0 ? 'RESUME' : 'START'}
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: '9px 12px', fontSize: 11 }} onClick={onAddLap}>
                    <Flag size={12} /> LAP ({session.laps.length})
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: '9px 12px', fontSize: 11 }} onClick={onSkipInterval}>
                    <SkipForward size={12} /> NEXT
                  </button>
                  {session.elapsedSec > 0 && (
                    <button type="button" className="btn-volt btn-volt-sm" onClick={onCompleteSession}>
                      <Square size={11} fill="currentColor" /> FINISH &amp; SAVE
                    </button>
                  )}
                  {session.elapsedSec > 0 && (
                    <button type="button" className="btn-subtle" onClick={onResetSession}>
                      RESET
                    </button>
                  )}
                </div>
              </div>

              {/* Interval Queue & Laps */}
              <div className="hud-card tracker-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="hud-card-top" style={{ marginBottom: 0 }}>
                  <span className="hud-label">INTERVAL QUEUE ({session.intervalIndex + 1}/{session.intervals.length})</span>
                  <span className="hud-label">TARGET HR</span>
                </div>

                <div className="interval-list">
                  {session.intervals.map((item, idx) => {
                    const isCurrent = idx === session.intervalIndex;
                    const isDone = idx < session.intervalIndex;
                    return (
                      <div key={`${item.label}-${idx}`} className={`interval-row ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{item.label}</div>
                          <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                            {formatTimer(item.durationSec)} · {item.zone}
                          </div>
                        </div>
                        <span className="font-mono" style={{ fontSize: 12, color: isCurrent ? 'var(--volt)' : 'var(--text-secondary)' }}>
                          {item.targetHr} BPM
                        </span>
                      </div>
                    );
                  })}
                </div>

                {session.laps.length > 0 && (
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 10 }}>
                    <div className="hud-label" style={{ marginBottom: 6 }}>RECORDED LAPS</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {session.laps.slice(0, 6).map((lap) => (
                        <span key={lap.num} className="hud-badge">
                          L{lap.num} · {formatTimer(lap.elapsedSec)} · {lap.bpm} BPM
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="tracker-grid-2">
              {/* Recovery / HRV / Strain 7-Day Chart */}
              <div className="hud-card tracker-card">
                <div className="hud-card-top">
                  <span className="hud-label">7-DAY PERFORMANCE TREND</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['recovery', 'hrv', 'strain'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`sim-btn ${trendMetric === m ? 'active' : ''}`}
                        style={{ padding: '4px 9px', fontSize: 10 }}
                        onClick={() => setTrendMetric(m)}
                      >
                        {m.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10, alignItems: 'end', height: 190, paddingTop: 18 }}>
                  {WEEKLY_TREND_DATA.map((d) => {
                    const maxVal = trendMetric === 'recovery' ? 100 : trendMetric === 'hrv' ? 90 : 21;
                    const val = d[trendMetric];
                    const heightPct = Math.max(12, Math.round((val / maxVal) * 100));
                    return (
                      <div key={d.day} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
                        <span className="font-mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{val}</span>
                        <div
                          style={{
                            width: '100%',
                            maxWidth: 32,
                            height: `${heightPct}%`,
                            borderRadius: '4px 4px 2px 2px',
                            background: d.day === 'SUN' ? 'var(--volt)' : 'rgba(210, 255, 31, 0.34)',
                            transition: 'height 0.3s ease',
                          }}
                        />
                        <span className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{d.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* HR Zones Breakdown */}
              <div className="hud-card tracker-card">
                <div className="hud-card-top">
                  <span className="hud-label">WEEKLY HEART RATE ZONES</span>
                  <span className="hud-label">239 MIN TOTAL</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {HR_ZONES_DATA.map((z) => (
                    <div key={z.zone}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                        <span>
                          <strong className="font-mono" style={{ color: z.color }}>{z.zone}</strong> {z.name}{' '}
                          <span className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>({z.range})</span>
                        </span>
                        <span className="font-mono" style={{ fontSize: 11 }}>{z.minutes}m · {z.pct}%</span>
                      </div>
                      <div style={{ height: 7, background: 'rgba(255,255,255,0.07)', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ width: `${z.pct}%`, height: '100%', background: z.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sleep Architecture Breakdown */}
            <div className="hud-card tracker-card">
              <div className="hud-card-top">
                <span className="hud-label">7-NIGHT SLEEP ARCHITECTURE (HOURS)</span>
                <div className="font-mono" style={{ fontSize: 10, display: 'flex', gap: 12, color: 'var(--text-secondary)' }}>
                  <span style={{ color: '#52d1ff' }}>■ DEEP</span>
                  <span style={{ color: 'var(--volt)' }}>■ REM</span>
                  <span style={{ color: '#4c574c' }}>■ LIGHT</span>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 12, alignItems: 'end', height: 150, paddingTop: 12 }}>
                {WEEKLY_TREND_DATA.map((d) => {
                  const totalH = d.deep + d.rem + d.light;
                  return (
                    <div key={d.day} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
                      <span className="font-mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{d.sleep}h</span>
                      <div style={{ width: '100%', maxWidth: 34, height: `${Math.round((totalH / 9) * 100)}%`, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ flex: d.deep, background: '#52d1ff', borderRadius: 2 }} />
                        <div style={{ flex: d.rem, background: 'var(--volt)', borderRadius: 2 }} />
                        <div style={{ flex: d.light, background: '#424d42', borderRadius: 2 }} />
                      </div>
                      <span className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: WORKOUT LOG */}
        {activeTab === 'log' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="sim-strip" style={{ marginBottom: 0 }}>
              <div className="sim-btn-group">
                {['All', 'Run', 'Strength', 'Cycle', 'HIIT'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`sim-btn ${logFilter === cat ? 'active' : ''}`}
                    onClick={() => setLogFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search sessions..."
                  style={{
                    background: '#090b09',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 6,
                    padding: '7px 11px',
                    color: 'var(--text-primary)',
                    fontSize: 12.5,
                  }}
                />
                <button type="button" className="btn-subtle" onClick={onResetDemo}>
                  <RotateCcw size={12} /> RESTORE DEMO
                </button>
              </div>
            </div>

            {filteredWorkouts.map((w) => (
              <div key={w.id} className="hud-card" style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                <div style={{ minWidth: 220, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span className="hud-badge">{w.type}</span>
                    <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{w.date}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{w.title}</div>
                  {w.notes && <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{w.notes}</div>}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
                  <div>
                    <div className="hud-label">DURATION</div>
                    <div className="font-mono" style={{ fontSize: 13, fontWeight: 600 }}>{w.durationMin}m</div>
                  </div>
                  <div>
                    <div className="hud-label">AVG HR</div>
                    <div className="font-mono" style={{ fontSize: 13, fontWeight: 600, color: 'var(--volt)' }}>{w.avgHr} BPM</div>
                  </div>
                  <div>
                    <div className="hud-label">STRAIN</div>
                    <div className="font-mono" style={{ fontSize: 13, fontWeight: 600 }}>{w.strain}</div>
                  </div>
                  <div>
                    <div className="hud-label">BURN</div>
                    <div className="font-mono" style={{ fontSize: 13, fontWeight: 600 }}>{w.calories} kcal</div>
                  </div>
                  <button
                    type="button"
                    className="btn-subtle"
                    aria-label={`Delete ${w.title}`}
                    onClick={() => onDeleteWorkout(w.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: AI COACH & WEARABLES */}
        {activeTab === 'coach' && (
          <div className="tracker-grid-2">
            <div className="hud-card tracker-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <div className="hud-card-top">
                  <span className="hud-badge">
                    <VoltBolt size={11} />
                    FIT365 COACH CHAT
                  </span>
                  <span className="hud-label">LIVE CONTEXT</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 280, overflowY: 'auto', marginBottom: 12 }}>
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      style={{
                        alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '88%',
                        padding: '10px 13px',
                        borderRadius: 10,
                        background: msg.sender === 'user' ? 'var(--volt)' : '#f2f5ee',
                        color: msg.sender === 'user' ? 'var(--text-dark)' : 'var(--text-primary)',
                        fontSize: 13,
                        lineHeight: 1.5,
                      }}
                    >
                      {msg.text}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {['Check VO₂ Pacing', 'Swap to Recovery', 'Analyze Sleep Debt'].map((chip) => (
                    <button key={chip} type="button" className="sim-btn" style={{ fontSize: 10, padding: '5px 9px' }} onClick={() => sendCoachPrompt(chip)}>
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendCoachPrompt(chatInput);
                  }}
                  style={{ display: 'flex', gap: 8 }}
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask Fit365 Coach..."
                    style={{
                      flex: 1,
                      background: '#f5f7f2',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 6,
                      padding: '10px 12px',
                      color: 'var(--text-primary)',
                      fontSize: 13,
                    }}
                  />
                  <button type="submit" className="btn-volt btn-volt-sm">
                    <Send size={13} />
                  </button>
                </form>
              </div>
            </div>

            <div className="hud-card tracker-card">
              <div className="hud-card-top">
                <span className="hud-label">CONNECTED WEARABLES</span>
                <span className="hud-label">{wearables.filter((d) => d.connected).length} ACTIVE</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {wearables.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 8,
                      background: 'rgba(255,255,255,0.025)',
                      border: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 7 }}>
                        {d.connected ? <CheckCircle2 size={14} color="var(--volt)" /> : <Watch size={14} color="var(--text-muted)" />}
                        {d.name}
                      </div>
                      <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        {d.protocol} · Battery {d.battery}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={d.connected ? 'btn-ghost' : 'btn-volt btn-volt-sm'}
                      style={{ padding: '7px 11px', fontSize: 10.5 }}
                      onClick={() => onToggleWearable(d.id)}
                    >
                      {d.connected ? 'SYNCED' : 'PAIR'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="tracker-mobile-tabs" aria-label="Mobile Tracker Navigation">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`tracker-mobile-tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => onChangeTab(t.id)}
            >
              <Icon size={17} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

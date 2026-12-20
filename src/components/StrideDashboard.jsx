import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Clock,
  Download,
  Flame,
  Footprints,
  Heart,
  LogOut,
  Play,
  Plus,
  Route,
  Settings,
  Square,
  Timer,
  Zap,
} from 'lucide-react';
import { formatDuration } from '../utils/formatters';
import './StrideDashboard.css';

const TOP_TABS = [
  { id: 'heart', label: 'Heart & Zones' },
  { id: 'performance', label: 'Performance' },
  { id: 'recovery', label: 'Recovery & Sleep' },
  { id: 'load', label: 'Training Load' },
  { id: 'goals', label: 'Race Goals' },
];

export default function StrideDashboard({
  athleteName,
  timeGreeting,
  telemetry,
  workouts,
  session,
  onToggleSession,
  onCompleteSession,
  onOpenLogModal,
  onDownloadApp,
  isAppInstalled,
  onSignOut,
  onOpenOverview,
}) {
  const [activeTab, setActiveTab] = useState('performance');
  const [showRoutes, setShowRoutes] = useState(true);
  const [showAlerts, setShowAlerts] = useState(true);
  const [activityMode, setActivityMode] = useState('run');
  const [goalKm, setGoalKm] = useState(5);

  const totalDistanceKm = Number(
    (
      workouts.reduce((sum, w) => sum + Number(w.distanceKm || 0), 0) +
      Number(session.distanceKm || 0)
    ).toFixed(1)
  );
  const totalCalories =
    Number(telemetry.caloriesBurned || 0) + Number(session.calories || 0);
  const weeklyGoalKm = 45;

  // Derived metrics starting at 0 when no workouts are logged
  const avgPaceKmh =
    workouts.length > 0
      ? Number(
          (
            workouts.reduce((sum, w) => {
              const hrs = Math.max(0.05, (w.durationMin || 30) / 60);
              return sum + (w.distanceKm || 0) / hrs;
            }, 0) / workouts.length
          ).toFixed(1)
        )
      : session.isRunning && session.elapsedSec > 5
        ? Number(((session.distanceKm / (session.elapsedSec / 3600)) || 0).toFixed(1))
        : 0;

  const stressPct = workouts.length > 0 ? Math.min(100, Math.round((telemetry.dailyStrain / 21) * 100)) : 0;
  const vo2Pct = workouts.length > 0 ? Math.min(99, Math.round(42 + workouts.length * 4)) : 0;
  const recoveryPct = Number(telemetry.recovery || 0);
  const focusScore =
    workouts.length > 0
      ? Math.min(100, Math.round(40 + workouts.length * 12 + telemetry.dailyStrain * 1.5))
      : 0;

  const avgSessionMin =
    workouts.length > 0
      ? Math.round(workouts.reduce((s, w) => s + (w.durationMin || 0), 0) / workouts.length)
      : 0;

  const weeklyDots = Array.from({ length: 49 }, (_, idx) => {
    const activeCount = Math.min(49, Math.round((totalDistanceKm / weeklyGoalKm) * 49));
    return idx < activeCount;
  });

  const barHeights = [22, 34, 48, 28, 18, 42, 36, 52, 30, 24, 46, 58, 38, 26, 44, 32, 20, 38, 28, 16];

  return (
    <div className="stride-page">
      <div className="stride-shell">
        {/* Top Personalized Welcome Bar */}
        <div className="stride-welcome-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              style={{
                background: '#d4f639',
                color: '#111411',
                fontWeight: 700,
                fontSize: 11,
                padding: '4px 10px',
                borderRadius: 999,
                letterSpacing: '0.06em',
              }}
            >
              FIT365 LIVE
            </span>
            <span style={{ fontSize: 15, fontWeight: 600 }}>
              Welcome, {timeGreeting}, <span style={{ textDecoration: 'underline', textDecorationColor: '#d4f639', textUnderlineOffset: 4 }}>{athleteName}</span>!
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => onToggleSession(!session.isRunning)}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '8px 14px',
                background: session.isRunning ? '#111411' : '#d4f639',
                color: session.isRunning ? '#ffffff' : '#111411',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {session.isRunning ? <Square size={12} /> : <Play size={12} />}
              {session.isRunning ? 'Pause Session' : 'Start Live Tracking'}
            </button>

            {session.elapsedSec > 0 && (
              <button
                type="button"
                onClick={onCompleteSession}
                style={{
                  border: '1px solid rgba(17,20,17,0.16)',
                  borderRadius: 999,
                  padding: '8px 14px',
                  background: '#ffffff',
                  color: '#111411',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Save Session
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLogModal}
              style={{
                border: '1px solid rgba(17,20,17,0.14)',
                borderRadius: 999,
                padding: '8px 14px',
                background: '#ffffff',
                color: '#111411',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Plus size={13} />
              Log Workout
            </button>

            {!isAppInstalled && onDownloadApp && (
              <button
                type="button"
                onClick={onDownloadApp}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '8px 14px',
                  background: '#111411',
                  color: '#d4f639',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Download size={13} />
                Download App
              </button>
            )}

            <button
              type="button"
              onClick={onOpenOverview}
              style={{
                border: '1px solid rgba(17,20,17,0.12)',
                borderRadius: 999,
                padding: '8px 13px',
                background: 'transparent',
                color: '#525b52',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Overview
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              style={{
                border: '1px solid rgba(17,20,17,0.12)',
                borderRadius: 999,
                padding: '8px 13px',
                background: '#ffffff',
                color: '#111411',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </div>

        {/* Main Stride-Style Dashboard Frame */}
        <div className="stride-hero-frame">
          <div className="stride-hero-content">
            {/* Top Navigation Bar */}
            <div className="stride-nav">
              <div className="stride-brand">
                <img
                  src="/fit365-logo.jpg"
                  alt="Fit365"
                  style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'cover', boxShadow: '0 2px 10px rgba(0,0,0,0.18)' }}
                />
                <span>Fit365</span>
              </div>

              <div className="stride-pill-tabs">
                {TOP_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`stride-pill-tab ${activeTab === t.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="stride-nav-actions">
                <button
                  type="button"
                  className="stride-icon-btn light"
                  aria-label="Notifications"
                  onClick={() => setShowAlerts((s) => !s)}
                >
                  <Bell size={15} />
                </button>
                <button
                  type="button"
                  className="stride-icon-btn"
                  aria-label="Log Workout"
                  onClick={onOpenLogModal}
                >
                  <Settings size={15} />
                </button>
                <div
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.22)',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {athleteName}
                </div>
              </div>
            </div>

            {/* Hero Middle Row */}
            <div className="stride-hero-main">
              <div>
                <div style={{ fontSize: 15, fontWeight: 500, opacity: 0.95 }}>
                  &lsaquo; Tracking {TOP_TABS.find((t) => t.id === activeTab)?.label}
                </div>

                <div className="stride-stat-chips">
                  <span className="stride-stat-chip">
                    <Clock size={13} />
                    {session.elapsedSec > 0 ? formatDuration(session.elapsedSec) : '00:00'}
                  </span>
                  <span className="stride-stat-chip">
                    <Flame size={13} />
                    {totalCalories} cal
                  </span>
                  <span className="stride-stat-chip">
                    <Zap size={13} />
                    {avgPaceKmh} km/h
                  </span>
                  <span className="stride-stat-chip">
                    <Heart size={13} />
                    {session.isRunning ? session.liveBpm : telemetry.heartRate} bpm
                  </span>
                </div>

                <div className="stride-big-distance">
                  <strong>{totalDistanceKm.toFixed(1)}km</strong>
                  <span>/ Goal {goalKm} km</span>
                </div>

                <div className="stride-mode-pills">
                  {[
                    { id: 'timer', icon: Timer },
                    { id: 'run', icon: Zap },
                    { id: 'walk', icon: Footprints },
                    { id: 'route', icon: Route },
                    { id: 'activity', icon: Activity },
                  ].map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      className={`stride-mode-pill ${activityMode === id ? 'active' : ''}`}
                      onClick={() => setActivityMode(id)}
                      aria-label={id}
                    >
                      <Icon size={15} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Live Tracking Frosted Card */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 14,
                    fontSize: 11.5,
                    marginBottom: 10,
                  }}
                >
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showRoutes}
                      onChange={(e) => setShowRoutes(e.target.checked)}
                    />
                    Show Routes
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showAlerts}
                      onChange={(e) => setShowAlerts(e.target.checked)}
                    />
                    Show Alerts
                  </label>
                </div>

                <div className="stride-live-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>Live Tracking</span>
                    <span className="stride-tempo-pill">
                      {session.isRunning ? 'Live · Active' : 'Ready · 0'}
                    </span>
                  </div>

                  {showRoutes && (
                    <svg viewBox="0 0 220 74" style={{ width: '100%', height: 68, display: 'block' }}>
                      <path
                        d="M 24 44 C 24 18, 86 12, 118 28 C 148 42, 198 18, 198 42 C 198 64, 146 62, 108 56 C 72 50, 24 66, 24 44 Z"
                        fill="none"
                        stroke="rgba(255,255,255,0.8)"
                        strokeWidth="2.4"
                      />
                      <circle cx="25" cy="46" r="4.5" fill="#d4f639" />
                    </svg>
                  )}

                  <div style={{ textAlign: 'center', margin: '4px 0 10px' }}>
                    <span style={{ fontSize: 24, fontWeight: 600 }}>
                      {Number(session.distanceKm || 0).toFixed(1)}
                    </span>{' '}
                    <span style={{ fontSize: 12, opacity: 0.85 }}>km</span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 8,
                      fontSize: 11,
                      borderTop: '1px solid rgba(255,255,255,0.18)',
                      paddingTop: 8,
                    }}
                  >
                    <div>
                      <div style={{ opacity: 0.75 }}>Time</div>
                      <div style={{ fontWeight: 600 }}>
                        {session.elapsedSec > 0 ? formatDuration(session.elapsedSec) : '00:00'}
                      </div>
                    </div>
                    <div>
                      <div style={{ opacity: 0.75 }}>Pace</div>
                      <div style={{ fontWeight: 600 }}>{avgPaceKmh} km/h</div>
                    </div>
                    <div>
                      <div style={{ opacity: 0.75 }}>Avg HR</div>
                      <div style={{ fontWeight: 600 }}>
                        {session.isRunning ? session.liveBpm : telemetry.heartRate} bpm
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 6-Card Bento Grid */}
            <div className="stride-bento-grid">
              {/* 1. Weekly Distance (Tall Left Card) */}
              <div className="stride-card stride-card-tall">
                <div>
                  <div className="stride-card-head">
                    <span>Weekly distance</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 10 }}>
                    <span className="stride-card-num">{totalDistanceKm.toFixed(1)}km</span>
                    <span style={{ fontSize: 11.5, color: '#788278' }}>Goal {weeklyGoalKm} km</span>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: totalDistanceKm >= goalKm ? '#d4f639' : '#f1f4ee',
                        color: '#111411',
                      }}
                    >
                      {totalDistanceKm >= goalKm ? 'Goal Achieved Today' : '0% Started · Ready'}
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: 5,
                      marginBottom: 8,
                    }}
                  >
                    {weeklyDots.map((on, i) => (
                      <span
                        key={i}
                        style={{
                          height: 7,
                          borderRadius: 2,
                          background: on ? (i > 34 ? '#111411' : '#d4f639') : '#e9ede4',
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#788278' }}>
                    <span>Mon</span>
                    <span>Tue</span>
                    <span>Wed</span>
                    <span>Thu</span>
                    <span>Fri</span>
                  </div>
                </div>
              </div>

              {/* 2 & 3 & 4 & 5: Middle 2x2 Stack */}
              <div className="stride-sub-stack">
                {/* Stress */}
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Stress</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
                    <span className="stride-card-num">{stressPct}%</span>
                    <span style={{ fontSize: 11, color: '#788278' }}>Today</span>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <svg viewBox="0 0 180 54" style={{ width: '100%', height: 48 }}>
                      <path
                        d="M 16 46 A 74 74 0 0 1 164 46"
                        fill="none"
                        stroke="#ebefe7"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      {stressPct > 0 && (
                        <path
                          d="M 16 46 A 74 74 0 0 1 130 22"
                          fill="none"
                          stroke="#d4f639"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                      )}
                      <text x="90" y="45" textAnchor="middle" fontSize="10" fill="#525b52">
                        {stressPct === 0 ? 'Fresh Baseline' : 'Good Condition'}
                      </text>
                    </svg>
                  </div>
                </div>

                {/* VO2 Max */}
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>VO2 Max</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
                    <span className="stride-card-num">{vo2Pct}%</span>
                    <span style={{ fontSize: 11, color: '#788278' }}>Last 4 weeks</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 42, marginTop: 12 }}>
                    {[14, 18, 28, 36].map((h, idx) => (
                      <div
                        key={idx}
                        style={{
                          flex: 1,
                          height: vo2Pct > 0 ? h : 6,
                          borderRadius: 4,
                          background: idx === 3 && vo2Pct > 0 ? '#d4f639' : '#ebefe7',
                          borderTop: '2px solid #111411',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Avg Pace */}
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Avg pace</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
                    <span className="stride-card-num">{avgPaceKmh}km/h</span>
                    <span style={{ fontSize: 11, color: '#788278' }}>Average</span>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div style={{ height: 4, borderRadius: 999, background: '#e9ede4', position: 'relative' }}>
                      <div
                        style={{
                          width: `${Math.min(100, avgPaceKmh * 5)}%`,
                          height: '100%',
                          background: '#d4f639',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#788278', marginTop: 8 }}>
                      <span>Fastest: {avgPaceKmh > 0 ? '4:55' : '0:00'}</span>
                      <span>Slowest: {avgPaceKmh > 0 ? '5:24' : '0:00'}</span>
                    </div>
                  </div>
                </div>

                {/* Recovery */}
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Recovery</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
                    <span className="stride-card-num">{recoveryPct}%</span>
                    <span style={{ fontSize: 10.5, color: '#788278' }}>
                      Sleep {telemetry.sleepHours}h · HRV {telemetry.hrvMs}
                    </span>
                  </div>
                  <svg viewBox="0 0 180 42" style={{ width: '100%', height: 38, marginTop: 8 }}>
                    <path
                      d="M 4 24 Q 45 6, 90 22 T 176 20"
                      fill="none"
                      stroke="#d4f639"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M 4 20 Q 45 36, 90 20 T 176 24"
                      fill="none"
                      stroke="#111411"
                      strokeWidth="1.6"
                    />
                  </svg>
                </div>
              </div>

              {/* 6. Focus Activity Score (Tall Right Card) */}
              <div className="stride-card stride-card-tall">
                <div>
                  <div className="stride-card-head">
                    <span>Focus Activity Score</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 10 }}>
                    <span className="stride-card-num">{focusScore}</span>
                    <span style={{ fontSize: 11.5, color: '#788278' }}>Avg session {avgSessionMin} min</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 96, marginTop: 16 }}>
                  {barHeights.map((h, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: focusScore > 0 ? `${h}%` : '8%',
                        borderRadius: 999,
                        background: i % 3 === 0 ? '#111411' : '#d4f639',
                      }}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#525b52', marginTop: 10 }}>
                  <span>● Endurance</span>
                  <span>{workouts.length} logged</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Workout History Strip below Bento Grid */}
        <div
          style={{
            marginTop: 18,
            background: '#ffffff',
            borderRadius: 20,
            padding: '18px 22px',
            boxShadow: '0 10px 28px rgba(17, 24, 17, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <strong style={{ fontSize: 14 }}>Your Logged Fitness Sessions</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label style={{ fontSize: 12, color: '#525b52', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                Daily Goal (km):
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={goalKm}
                  onChange={(e) => setGoalKm(Math.max(1, Number(e.target.value) || 5))}
                  style={{
                    width: 58,
                    padding: '4px 8px',
                    borderRadius: 8,
                    border: '1px solid rgba(17,20,17,0.14)',
                  }}
                />
              </label>
              <button
                type="button"
                onClick={onOpenLogModal}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '7px 14px',
                  background: '#d4f639',
                  color: '#111411',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + Add Workout
              </button>
            </div>
          </div>

          {workouts.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: '#788278' }}>
              All metrics are reset to <strong>0</strong>. Click <strong>Start Live Tracking</strong> or <strong>+ Add Workout</strong> to begin tracking your fitness!
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
              {workouts.map((w) => (
                <div
                  key={w.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: '#f6f8f4',
                    border: '1px solid rgba(17,20,17,0.07)',
                  }}
                >
                  <div style={{ fontSize: 11, color: '#788278' }}>{w.date} · {w.type}</div>
                  <div style={{ fontSize: 14, fontWeight: 600, margin: '3px 0' }}>{w.title}</div>
                  <div style={{ fontSize: 12, color: '#525b52' }}>
                    {w.durationMin}m · {w.distanceKm} km · {w.calories} cal · {w.avgHr} bpm
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer
          style={{
            marginTop: 22,
            padding: '16px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: 12,
            color: '#525b52',
          }}
        >
          <span>FIT365 OS 3.1 // Personal Fitness Tracker</span>
          <span style={{ fontWeight: 600, color: '#111411' }}>Developed in India</span>
        </footer>
      </div>
    </div>
  );
}

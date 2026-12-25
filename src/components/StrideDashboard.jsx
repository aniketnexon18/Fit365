import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Bike,
  Clock,
  Download,
  Flame,
  Footprints,
  Heart,
  LogOut,
  Moon,
  PauseCircle,
  Play,
  Plus,
  Settings,
  Square,
  Target,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { formatTimer } from '../utils/formatters';
import FeedbackSection from './FeedbackSection';
import AdminAthletesPanel from './AdminAthletesPanel';
import {
  ACTIVITY_MODES,
  computeExactFitnessMetrics,
  DEFAULT_PROFILE,
  formatPaceMinKm,
} from '../utils/fitnessMath';
import './StrideDashboard.css';

const TOP_TABS = [
  { id: 'heart', label: 'Heart & Zones' },
  { id: 'performance', label: 'Performance' },
  { id: 'recovery', label: 'Recovery & Sleep' },
  { id: 'load', label: 'Training Load' },
  { id: 'goals', label: 'Race Goals' },
];

const RACE_PRESETS = [
  { id: '5k', label: '5K Run', distanceKm: 5 },
  { id: '10k', label: '10K Run', distanceKm: 10 },
  { id: 'hm', label: 'Half Marathon', distanceKm: 21.1 },
  { id: 'fm', label: 'Marathon', distanceKm: 42.2 },
];

export default function StrideDashboard({
  athleteName,
  timeGreeting,
  telemetry,
  workouts,
  session,
  onToggleSession,
  onChangeActivityMode,
  onUpdateSleepRecovery,
  onCompleteSession,
  onOpenLogModal,
  onDownloadApp,
  isAppInstalled,
  siteStats = { visits: 18, signups: 0, total: 18 },
  accessToken = null,
  onSyncSignupCount,
  onSignOut,
  onOpenOverview,
}) {
  const [activeTab, setActiveTab] = useState('performance');
  const [showRoutes, setShowRoutes] = useState(true);
  const [showAlerts, setShowAlerts] = useState(true);
  const [goalKm, setGoalKm] = useState(() => {
    try {
      const savedGoal = Number(localStorage.getItem('fit365_daily_goal_km'));
      return savedGoal >= 1 ? savedGoal : 5;
    } catch {
      return 5;
    }
  });
  const [goalInput, setGoalInput] = useState(() => String(goalKm));
  const [goalSavedMsg, setGoalSavedMsg] = useState('');
  const [selectedRaceId, setSelectedRaceId] = useState('5k');

  const handleSaveDailyGoal = (e) => {
    if (e) e.preventDefault();
    const parsed = Math.min(200, Math.max(0.5, Number(goalInput) || 5));
    setGoalKm(parsed);
    setGoalInput(String(parsed));
    try {
      localStorage.setItem('fit365_daily_goal_km', String(parsed));
    } catch {
      // Ignore storage errors
    }
    setGoalSavedMsg('Saved!');
    setTimeout(() => setGoalSavedMsg(''), 2000);
  };

  const sleepHours = Number(telemetry.sleepHours || 0);
  const hrvMs = Number(telemetry.hrvMs || 0);
  const restingHr = Number(telemetry.restingHr || DEFAULT_PROFILE.restingHr);

  const metrics = computeExactFitnessMetrics({
    workouts,
    session,
    sleepHours,
    hrvMs,
    restingHr,
  });

  const activeMode = session.activityMode || 'walk';
  const modeCfg = ACTIVITY_MODES[activeMode] || ACTIVITY_MODES.walk;
  const weeklyGoalKm = 45;

  const liveSpeedDisplay = session.isRunning
    ? Number(session.currentSpeedKmh || 0).toFixed(1)
    : metrics.avgSpeedKmh.toFixed(1);

  const livePaceDisplay =
    session.isRunning && session.distanceKm > 0.01
      ? formatPaceMinKm(session.distanceKm, session.elapsedSec / 60)
      : metrics.avgPaceStr;

  const weeklyDots = Array.from({ length: 49 }, (_, idx) => {
    const activeCount = Math.min(49, Math.round((metrics.totalDistanceKm / weeklyGoalKm) * 49));
    return idx < activeCount;
  });

  const barHeights = [22, 34, 48, 28, 18, 42, 36, 52, 30, 24, 46, 58, 38, 26, 44, 32, 20, 38, 28, 16];

  const activeRace = RACE_PRESETS.find((r) => r.id === selectedRaceId) || { label: 'Custom Goal', distanceKm: goalKm };
  const targetRaceKm = selectedRaceId === 'custom' ? goalKm : activeRace.distanceKm;
  const raceProgressPct = Math.min(100, Math.round((metrics.totalDistanceKm / Math.max(0.1, targetRaceKm)) * 100));
  const remainingRaceKm = Math.max(0, Number((targetRaceKm - metrics.totalDistanceKm).toFixed(2)));
  const projectedFinishMin =
    metrics.avgSpeedKmh > 0 ? Math.round((targetRaceKm / metrics.avgSpeedKmh) * 60) : 0;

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
              Welcome, {timeGreeting},{' '}
              <span style={{ textDecoration: 'underline', textDecorationColor: '#d4f639', textUnderlineOffset: 4 }}>
                {athleteName}
              </span>
              !
            </span>
            <span
              title="Total Website Visits + Signed-Up / Logged-In Users"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 999,
                background: '#f1f4ee',
                border: '1px solid rgba(17,20,17,0.1)',
                fontSize: 12,
                fontWeight: 600,
                color: '#111411',
              }}
            >
              <Users size={13} />
              <span>
                <strong>{siteStats.total}</strong> Visitors ({siteStats.visits} Visits · {siteStats.signups} Registrations{siteStats.uniqueAthletes ? ` · ${siteStats.uniqueAthletes} Unique` : ''})
              </span>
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
              {session.locationStatus === 'requesting'
                ? 'Allow Location...'
                : session.isRunning
                  ? 'Stop Tracking'
                  : 'Start Live Tracking'}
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
                  &lsaquo; Tracking {TOP_TABS.find((t) => t.id === activeTab)?.label} · {modeCfg.label}
                </div>

                <div className="stride-stat-chips">
                  <span className="stride-stat-chip">
                    <Clock size={13} />
                    {formatTimer(session.elapsedSec)}
                  </span>
                  <span className="stride-stat-chip">
                    <Flame size={13} />
                    {metrics.totalCalories} cal
                  </span>
                  <span className="stride-stat-chip">
                    <Zap size={13} />
                    {liveSpeedDisplay} km/h
                  </span>
                  <span className="stride-stat-chip">
                    <Footprints size={13} />
                    {Number(session.steps || 0).toLocaleString()} steps
                  </span>
                  <span className="stride-stat-chip">
                    <Heart size={13} />
                    {metrics.currentHr} bpm
                  </span>
                </div>

                <div className="stride-big-distance">
                  <strong>{metrics.totalDistanceKm.toFixed(2)}km</strong>
                  <span>/ Goal {goalKm} km</span>
                </div>

                {/* Activity Mode Selector (Walk, Run, Cycle, HIIT, Stationary/Stop) */}
                <div className="stride-mode-pills">
                  {[
                    { id: 'walk', label: 'Walk', icon: Footprints },
                    { id: 'run', label: 'Run', icon: Zap },
                    { id: 'cycle', label: 'Cycle', icon: Bike },
                    { id: 'hiit', label: 'HIIT', icon: Activity },
                    { id: 'rest', label: 'Stationary', icon: PauseCircle },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      title={label}
                      className={`stride-mode-pill ${activeMode === id ? 'active' : ''}`}
                      onClick={() => onChangeActivityMode(id)}
                      aria-label={label}
                    >
                      <Icon size={15} />
                    </button>
                  ))}
                  <span style={{ fontSize: 11.5, marginLeft: 6, opacity: 0.9 }}>
                    {modeCfg.label} ·{' '}
                    {session.isRunning
                      ? session.currentSpeedKmh > 0
                        ? `${session.gpsLocked ? 'GPS' : 'Step Sensor'} Moving (${session.currentSpeedKmh} km/h)`
                        : `${session.gpsLocked ? 'GPS + Step Sensor' : 'Indoor Step Sensor'} · Stationary (0.0 km/h)`
                      : session.locationStatus === 'denied'
                        ? 'Indoor Step Sensor Ready (GPS Off)'
                        : 'Ready · Tap Start Live Tracking'}
                  </span>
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
                    <span style={{ fontSize: 13, fontWeight: 500 }}>Live GPS Tracking</span>
                    <span className="stride-tempo-pill">
                      {session.isRunning
                        ? session.currentSpeedKmh > 0
                          ? `${modeCfg.label} · Moving`
                          : `${modeCfg.label} · Stationary`
                        : 'Stopped · 0'}
                    </span>
                  </div>

                  {session.lastPosition && (
                    <div style={{ fontSize: 10.5, opacity: 0.85, marginBottom: 6 }}>
                      Lat {session.lastPosition.lat.toFixed(5)} · Lng {session.lastPosition.lng.toFixed(5)} (±{session.lastPosition.accuracy}m)
                    </div>
                  )}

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
                      {Number(session.distanceKm || 0).toFixed(2)}
                    </span>{' '}
                    <span style={{ fontSize: 12, opacity: 0.85 }}>km</span>
                    <div style={{ fontSize: 11, opacity: 0.85, marginTop: 2 }}>
                      {Number(session.steps || 0).toLocaleString()} steps
                    </div>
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
                      <div style={{ fontWeight: 600 }}>{formatTimer(session.elapsedSec)}</div>
                    </div>
                    <div>
                      <div style={{ opacity: 0.75 }}>Pace</div>
                      <div style={{ fontWeight: 600 }}>{livePaceDisplay} /km</div>
                    </div>
                    <div>
                      <div style={{ opacity: 0.75 }}>Avg HR</div>
                      <div style={{ fontWeight: 600 }}>{metrics.currentHr} bpm</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* TAB 1: PERFORMANCE (6-Card Bento Grid) */}
            {activeTab === 'performance' && (
              <div className="stride-bento-grid">
                {/* 1. Weekly Distance */}
                <div className="stride-card stride-card-tall">
                  <div>
                    <div className="stride-card-head">
                      <span>Weekly distance</span>
                      <ArrowUpRight size={14} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 10 }}>
                      <span className="stride-card-num">{metrics.totalDistanceKm.toFixed(2)}km</span>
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
                          background: metrics.totalDistanceKm >= goalKm ? '#d4f639' : '#f1f4ee',
                          color: '#111411',
                        }}
                      >
                        {metrics.totalDistanceKm >= goalKm ? 'Daily Goal Achieved' : `${Math.min(100, Math.round((metrics.totalDistanceKm / goalKm) * 100))}% of Daily Goal`}
                      </span>
                    </div>
                  </div>

                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5, marginBottom: 8 }}>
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

                {/* Middle 2x2 Stack */}
                <div className="stride-sub-stack">
                  {/* Stress */}
                  <div className="stride-card">
                    <div className="stride-card-head">
                      <span>Stress</span>
                      <ArrowUpRight size={14} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 6 }}>
                      <span className="stride-card-num">{metrics.stressPct}%</span>
                      <span style={{ fontSize: 11, color: '#788278' }}>TRIMP {metrics.totalTrimp}</span>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <svg viewBox="0 0 180 54" style={{ width: '100%', height: 48 }}>
                        <path d="M 16 46 A 74 74 0 0 1 164 46" fill="none" stroke="#ebefe7" strokeWidth="6" strokeLinecap="round" />
                        {metrics.stressPct > 0 && (
                          <path
                            d="M 16 46 A 74 74 0 0 1 130 22"
                            fill="none"
                            stroke={metrics.stressPct > 75 ? '#ef4444' : '#d4f639'}
                            strokeWidth="6"
                            strokeLinecap="round"
                          />
                        )}
                        <text x="90" y="45" textAnchor="middle" fontSize="10" fill="#525b52">
                          {metrics.stressPct === 0 ? 'Resting · 0 Load' : metrics.stressPct > 70 ? 'High Strain' : 'Optimal Zone'}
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
                      <span className="stride-card-num">{metrics.vo2Max}</span>
                      <span style={{ fontSize: 11, color: '#788278' }}>mL/kg/min</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 42, marginTop: 12 }}>
                      {[14, 18, 28, 36].map((h, idx) => (
                        <div
                          key={idx}
                          style={{
                            flex: 1,
                            height: metrics.vo2Max > 0 ? h : 6,
                            borderRadius: 4,
                            background: idx === 3 && metrics.vo2Max > 0 ? '#d4f639' : '#ebefe7',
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
                      <span className="stride-card-num">{metrics.avgSpeedKmh}km/h</span>
                      <span style={{ fontSize: 11, color: '#788278' }}>{metrics.avgPaceStr} /km</span>
                    </div>
                    <div style={{ marginTop: 14 }}>
                      <div style={{ height: 4, borderRadius: 999, background: '#e9ede4' }}>
                        <div
                          style={{
                            width: `${Math.min(100, metrics.avgSpeedKmh * 5)}%`,
                            height: '100%',
                            background: '#d4f639',
                            borderRadius: 999,
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#788278', marginTop: 8 }}>
                        <span>Moving: {Math.round(metrics.totalMinutes)}m</span>
                        <span>Dist: {metrics.totalDistanceKm.toFixed(2)}km</span>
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
                      <span className="stride-card-num">{metrics.recoveryPct}%</span>
                      <span style={{ fontSize: 10.5, color: '#788278' }}>
                        Sleep {sleepHours}h · HRV {hrvMs}
                      </span>
                    </div>
                    <svg viewBox="0 0 180 42" style={{ width: '100%', height: 38, marginTop: 8 }}>
                      <path d="M 4 24 Q 45 6, 90 22 T 176 20" fill="none" stroke="#d4f639" strokeWidth="2.5" />
                      <path d="M 4 20 Q 45 36, 90 20 T 176 24" fill="none" stroke="#111411" strokeWidth="1.6" />
                    </svg>
                  </div>
                </div>

                {/* Focus Activity Score */}
                <div className="stride-card stride-card-tall">
                  <div>
                    <div className="stride-card-head">
                      <span>Focus Activity Score</span>
                      <ArrowUpRight size={14} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 10 }}>
                      <span className="stride-card-num">{metrics.focusScore}</span>
                      <span style={{ fontSize: 11.5, color: '#788278' }}>Avg session {metrics.avgSessionMin} min</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 96, marginTop: 16 }}>
                    {barHeights.map((h, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: metrics.focusScore > 0 ? `${h}%` : '8%',
                          borderRadius: 999,
                          background: i % 3 === 0 ? '#111411' : '#d4f639',
                        }}
                      />
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#525b52', marginTop: 10 }}>
                    <span>● Strain {metrics.dailyStrain}</span>
                    <span>{workouts.length} logged</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: HEART & ZONES */}
            {activeTab === 'heart' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Heart Rate Telemetry</span>
                    <Heart size={15} color="#ef4444" />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                    <div style={{ padding: 12, borderRadius: 12, background: '#f5f7f2' }}>
                      <div style={{ fontSize: 11, color: '#788278' }}>Current / Avg HR</div>
                      <div style={{ fontSize: 28, fontWeight: 700 }}>{metrics.currentHr} bpm</div>
                    </div>
                    <div style={{ padding: 12, borderRadius: 12, background: '#f5f7f2' }}>
                      <div style={{ fontSize: 11, color: '#788278' }}>Max HR (Tanaka)</div>
                      <div style={{ fontSize: 28, fontWeight: 700 }}>{metrics.hrMax} bpm</div>
                    </div>
                    <div style={{ padding: 12, borderRadius: 12, background: '#f5f7f2' }}>
                      <div style={{ fontSize: 11, color: '#788278' }}>Resting HR</div>
                      <div style={{ fontSize: 22, fontWeight: 700 }}>{restingHr} bpm</div>
                    </div>
                    <div style={{ padding: 12, borderRadius: 12, background: '#f5f7f2' }}>
                      <div style={{ fontSize: 11, color: '#788278' }}>HR Reserve</div>
                      <div style={{ fontSize: 22, fontWeight: 700 }}>{metrics.hrMax - restingHr} bpm</div>
                    </div>
                  </div>
                </div>

                <div className="stride-card" style={{ gridColumn: 'span 2' }}>
                  <div className="stride-card-head" style={{ marginBottom: 12 }}>
                    <span>5-Zone Heart Rate Distribution (Karvonen / % HRmax)</span>
                    <span style={{ fontSize: 11, color: '#788278' }}>{Math.round(metrics.totalMinutes)} min total</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {metrics.zones.map((z) => (
                      <div key={z.id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                          <span style={{ fontWeight: 600 }}>
                            {z.name} <span style={{ color: '#788278', fontWeight: 400 }}>({z.minBpm}–{z.maxBpm} bpm)</span>
                          </span>
                          <span style={{ fontWeight: 600 }}>{z.minutes} min ({z.pct}%)</span>
                        </div>
                        <div style={{ height: 8, borderRadius: 999, background: '#eef1ea', overflow: 'hidden' }}>
                          <div style={{ width: `${z.pct}%`, height: '100%', background: z.color, borderRadius: 999 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: RECOVERY & SLEEP */}
            {activeTab === 'recovery' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Readiness & Recovery</span>
                    <Moon size={15} />
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <div className="stride-card-num" style={{ fontSize: 42 }}>{metrics.recoveryPct}%</div>
                    <div style={{ fontSize: 13, color: '#525b52', marginTop: 6 }}>
                      {metrics.recoveryPct === 0
                        ? 'Log your sleep hours & morning HRV to calculate exact readiness.'
                        : metrics.recoveryPct >= 75
                          ? 'Primed for high-intensity intervals or tempo work.'
                          : metrics.recoveryPct >= 50
                            ? 'Moderate readiness — ideal for steady Zone 2 aerobic base.'
                            : 'Low recovery — prioritize light walking, mobility, and sleep.'}
                    </div>
                  </div>
                </div>

                <div className="stride-card" style={{ gridColumn: 'span 2' }}>
                  <div className="stride-card-head" style={{ marginBottom: 12 }}>
                    <span>Update Sleep & Morning Biometrics</span>
                    <span style={{ fontSize: 11, color: '#788278' }}>Recalculates Recovery % live</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <span>Sleep Duration: <strong>{sleepHours} hrs</strong></span>
                      <input
                        type="range"
                        min="0"
                        max="11"
                        step="0.5"
                        value={sleepHours}
                        onChange={(e) =>
                          onUpdateSleepRecovery({
                            sleepHours: Number(e.target.value),
                            hrvMs,
                            restingHr,
                          })
                        }
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <span>Morning HRV: <strong>{hrvMs} ms</strong></span>
                      <input
                        type="range"
                        min="0"
                        max="140"
                        step="2"
                        value={hrvMs}
                        onChange={(e) =>
                          onUpdateSleepRecovery({
                            sleepHours,
                            hrvMs: Number(e.target.value),
                            restingHr,
                          })
                        }
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <span>Resting HR: <strong>{restingHr} bpm</strong></span>
                      <input
                        type="range"
                        min="38"
                        max="90"
                        step="1"
                        value={restingHr}
                        onChange={(e) =>
                          onUpdateSleepRecovery({
                            sleepHours,
                            hrvMs,
                            restingHr: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: TRAINING LOAD */}
            {activeTab === 'load' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Acute Load (TRIMP)</span>
                    <TrendingUp size={15} />
                  </div>
                  <div className="stride-card-num" style={{ marginTop: 10 }}>{metrics.acuteLoad}</div>
                  <div style={{ fontSize: 12, color: '#788278', marginTop: 6 }}>
                    Banister impulse across {workouts.length} logged session(s)
                  </div>
                </div>

                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Chronic Baseline (28d)</span>
                    <Activity size={15} />
                  </div>
                  <div className="stride-card-num" style={{ marginTop: 10 }}>{metrics.chronicLoad}</div>
                  <div style={{ fontSize: 12, color: '#788278', marginTop: 6 }}>
                    Daily Strain Score: <strong>{metrics.dailyStrain} / 21.0</strong>
                  </div>
                </div>

                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Workload Ratio (ACWR)</span>
                    <Zap size={15} />
                  </div>
                  <div className="stride-card-num" style={{ marginTop: 10 }}>{metrics.acwr}</div>
                  <div style={{ fontSize: 12, color: '#525b52', marginTop: 6 }}>
                    {metrics.acwr === 0
                      ? 'No load yet (0.8–1.3 is optimal sweet spot).'
                      : metrics.acwr <= 1.3
                        ? 'Optimal Sweet Spot (Low injury risk)'
                        : 'High Load Spike — schedule recovery'}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: RACE GOALS */}
            {activeTab === 'goals' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div className="stride-card">
                  <div className="stride-card-head">
                    <span>Select Race Target</span>
                    <Target size={15} />
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                    {RACE_PRESETS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRaceId(r.id)}
                        style={{
                          border: 'none',
                          borderRadius: 999,
                          padding: '7px 13px',
                          background: selectedRaceId === r.id ? '#d4f639' : '#f1f4ee',
                          color: '#111411',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {r.label} ({r.distanceKm} km)
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSelectedRaceId('custom')}
                      style={{
                        border: 'none',
                        borderRadius: 999,
                        padding: '7px 13px',
                        background: selectedRaceId === 'custom' ? '#d4f639' : '#f1f4ee',
                        color: '#111411',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Custom ({goalKm} km)
                    </button>
                  </div>
                </div>

                <div className="stride-card" style={{ gridColumn: 'span 2' }}>
                  <div className="stride-card-head">
                    <span>{selectedRaceId === 'custom' ? `Custom ${goalKm} km Goal` : activeRace.label} Progress</span>
                    <span style={{ fontWeight: 700 }}>{raceProgressPct}% Complete</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
                    <span className="stride-card-num">{metrics.totalDistanceKm.toFixed(2)} / {targetRaceKm} km</span>
                    <span style={{ fontSize: 12.5, color: '#525b52' }}>
                      Remaining: <strong>{remainingRaceKm} km</strong> · Est. Finish Time:{' '}
                      <strong>{projectedFinishMin > 0 ? `${projectedFinishMin} min` : '0 min (need pace)'}</strong>
                    </span>
                  </div>
                  <div style={{ height: 10, borderRadius: 999, background: '#eef1ea', marginTop: 14, overflow: 'hidden' }}>
                    <div style={{ width: `${raceProgressPct}%`, height: '100%', background: '#d4f639', borderRadius: 999 }} />
                  </div>
                </div>
              </div>
            )}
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <strong style={{ fontSize: 14 }}>Your Logged Fitness Sessions</strong>
            <form onSubmit={handleSaveDailyGoal} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <label style={{ fontSize: 12, color: '#525b52', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                Daily Goal (km):
                <input
                  type="number"
                  inputMode="decimal"
                  min="0.5"
                  max="200"
                  step="0.5"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  style={{
                    width: 68,
                    padding: '6px 8px',
                    borderRadius: 8,
                    border: '1px solid rgba(17,20,17,0.18)',
                    fontSize: 14,
                  }}
                />
              </label>
              <button
                type="submit"
                style={{
                  border: '1px solid rgba(17,20,17,0.14)',
                  borderRadius: 999,
                  padding: '6px 12px',
                  background: '#111411',
                  color: '#d4f639',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {goalSavedMsg || 'Save Goal'}
              </button>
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
            </form>
          </div>

          {workouts.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: '#788278' }}>
              All metrics are reset to <strong>0</strong>. Select <strong>Walk</strong>, <strong>Run</strong>, or <strong>Cycle</strong> and click <strong>Start Live Tracking</strong> or <strong>+ Add Workout</strong>!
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

        {/* Registered Athletes Directory (Authorized Admin Only) */}
        <AdminAthletesPanel
          accessToken={accessToken}
          onTotalCountSync={onSyncSignupCount}
        />

        {/* Community Feedback Section */}
        <FeedbackSection defaultName={athleteName} />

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
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 600, color: '#111411' }}>Developed in India</div>
            <div style={{ fontSize: 11.5, color: '#525b52', marginTop: 2 }}>Made by Aniket kr.</div>
          </div>
        </footer>
      </div>
    </div>
  );
}

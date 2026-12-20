import React, { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { VoltBolt } from './ui/VoltVisuals';
import { supabase } from '../lib/supabase';

const inputStyle = {
  background: '#f5f7f2',
  border: '1px solid var(--border-strong)',
  borderRadius: 10,
  padding: '10px 12px',
  color: 'var(--text-primary)',
};

export function GetFit365Modal({ onClose, onLaunchTracker, onProfileSaved }) {
  const [name, setName] = useState('Alex Mercer');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (supabase) {
      const { error } = await supabase.from('athlete_signups').insert([
        {
          full_name: name.trim(),
          email: trimmedEmail,
          phone: trimmedPhone || null,
          source: 'get_fit365_modal',
        },
      ]);

      if (error) {
        setSubmitting(false);
        setErrorMsg('Could not save your profile right now. Please check your details and try again.');
        return;
      }
    }

    const profile = {
      name: name.trim(),
      email: trimmedEmail,
      userId: null,
    };

    try {
      localStorage.setItem('fit365_athlete_email', trimmedEmail);
      localStorage.setItem('fit365_athlete_profile', JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }

    if (onProfileSaved) {
      onProfileSaved(profile);
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Get Fit365">
      <div className="modal-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <span className="hud-badge">
            <VoltBolt size={12} />
            FIT365 OS 3.1 // FREE FOR ALL
          </span>
          <button type="button" className="btn-subtle" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        {!submitted ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="font-display" style={{ fontSize: 32, fontWeight: 800, margin: 0, textTransform: 'uppercase' }}>
              START TRAINING WITH FIT365
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
              Create your athlete profile to save your progress and activate your live dashboard.
            </p>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
              <span className="font-mono" style={{ color: 'var(--text-muted)' }}>ATHLETE NAME</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={inputStyle}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <span className="font-mono" style={{ color: 'var(--text-muted)' }}>EMAIL ADDRESS</span>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <span className="font-mono" style={{ color: 'var(--text-muted)' }}>PHONE NUMBER</span>
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={inputStyle}
                />
              </label>
            </div>

            {errorMsg && (
              <p style={{ fontSize: 12.5, color: '#ff6b6b', margin: 0 }}>
                {errorMsg}
              </p>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button type="submit" className="btn-volt" style={{ flex: 1 }} disabled={submitting}>
                {submitting ? 'ACTIVATING...' : 'ACTIVATE LIVE HUD'}
              </button>
              <button type="button" className="btn-ghost" onClick={onClose}>
                CANCEL
              </button>
            </div>
          </form>
        ) : (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <CheckCircle2 size={44} color="var(--volt)" style={{ marginBottom: 12 }} />
            <h3 className="font-display" style={{ fontSize: 30, fontWeight: 800, margin: '0 0 8px' }}>
              PROFILE ARMED, {name.toUpperCase()}
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 20px' }}>
              Your Fit365 profile is saved. Your morning readiness (87 PRIMED) and 5 × 4:00 VO₂ session are queued.
            </p>
            <button
              type="button"
              className="btn-volt"
              style={{ width: '100%' }}
              onClick={() => {
                onClose();
                onLaunchTracker();
              }}
            >
              OPEN LIVE TRACKER NOW
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function LogWorkoutModal({ onClose, onSaveWorkout }) {
  const [title, setTitle] = useState('Threshold Tempo Run');
  const [type, setType] = useState('Run');
  const [durationMin, setDurationMin] = useState(42);
  const [avgHr, setAvgHr] = useState(158);
  const [distanceKm, setDistanceKm] = useState(8.5);
  const [notes, setNotes] = useState('Smooth cadence, steady Zone 4 effort.');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const dur = Math.max(5, Number(durationMin) || 30);
    const hr = Math.min(205, Math.max(85, Number(avgHr) || 140));
    const strain = Number(Math.min(20.8, (dur / 60) * ((hr - 60) / 100) * 14).toFixed(1));
    const calories = Math.round(dur * (hr / 145) * 12);
    const maxHr = Math.min(205, hr + 14);
    const dist = Number(distanceKm) || 0;
    const cleanTitle = title.trim() || `${type} Session`;
    const cleanNotes = notes.trim();

    if (supabase) {
      let athleteEmail = null;
      try {
        athleteEmail = localStorage.getItem('fit365_athlete_email') || null;
      } catch {
        // Ignore storage errors
      }
      const { data: userData } = await supabase.auth.getUser();

      await supabase.from('workout_logs').insert([
        {
          user_id: userData?.user?.id || null,
          athlete_email: userData?.user?.email || athleteEmail,
          title: cleanTitle,
          discipline: type,
          duration_min: dur,
          avg_hr: hr,
          max_hr: maxHr,
          strain,
          distance_km: dist,
          calories,
          notes: cleanNotes || null,
        },
      ]);
    }

    onSaveWorkout({
      id: `w-${Date.now()}`,
      date: 'Today · Just logged',
      title: cleanTitle,
      type,
      durationMin: dur,
      avgHr: hr,
      maxHr,
      strain,
      distanceKm: dist,
      calories,
      notes: cleanNotes,
    });
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Log Workout">
      <div className="modal-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <span className="hud-badge">LOG MANUAL SESSION</span>
          <button type="button" className="btn-subtle" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
            <span className="font-mono" style={{ color: 'var(--text-muted)' }}>SESSION TITLE</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={inputStyle}
            />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              <span className="font-mono" style={{ color: 'var(--text-muted)' }}>DISCIPLINE</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={inputStyle}
              >
                <option value="Run">Run</option>
                <option value="Strength">Strength</option>
                <option value="Cycle">Cycle</option>
                <option value="HIIT">HIIT</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              <span className="font-mono" style={{ color: 'var(--text-muted)' }}>DURATION (MIN)</span>
              <input
                type="number"
                min="5"
                max="360"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                style={inputStyle}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              <span className="font-mono" style={{ color: 'var(--text-muted)' }}>AVG HEART RATE</span>
              <input
                type="number"
                min="80"
                max="210"
                value={avgHr}
                onChange={(e) => setAvgHr(e.target.value)}
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              <span className="font-mono" style={{ color: 'var(--text-muted)' }}>DISTANCE (KM)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                style={inputStyle}
              />
            </label>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
            <span className="font-mono" style={{ color: 'var(--text-muted)' }}>NOTES</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{
                background: '#090b09',
                border: '1px solid var(--border-strong)',
                borderRadius: 6,
                padding: '10px 12px',
                color: 'var(--text-primary)',
                resize: 'vertical',
              }}
            />
          </label>

          <button type="submit" className="btn-volt" style={{ marginTop: 4 }} disabled={submitting}>
            {submitting ? 'SAVING...' : 'SAVE TO FIT365 LOG'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function InstallAppModal({ onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Download Fit365 App">
      <div className="modal-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span className="hud-badge">
            <VoltBolt size={12} />
            INSTALL FIT365 APP
          </span>
          <button type="button" className="btn-subtle" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <h2 className="font-display" style={{ fontSize: 30, fontWeight: 800, margin: '0 0 8px' }}>
          USE FIT365 LIKE A NATIVE APP
        </h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.55 }}>
          Install Fit365 on your phone or computer for instant one-tap launch and full-screen tracking:
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
          <div style={{ padding: '12px 14px', borderRadius: 12, background: '#f5f7f2', border: '1px solid var(--border-subtle)' }}>
            <strong>Android / Chrome / Edge</strong>
            <div style={{ color: 'var(--text-secondary)', marginTop: 3 }}>
              Open the browser menu (⋮) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 12, background: '#f5f7f2', border: '1px solid var(--border-subtle)' }}>
            <strong>iPhone / iPad (Safari)</strong>
            <div style={{ color: 'var(--text-secondary)', marginTop: 3 }}>
              Tap the <strong>Share</strong> button at the bottom, then choose <strong>Add to Home Screen</strong>.
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 12, background: '#f5f7f2', border: '1px solid var(--border-subtle)' }}>
            <strong>Windows / Mac Desktop</strong>
            <div style={{ color: 'var(--text-secondary)', marginTop: 3 }}>
              Click the <strong>Install</strong> icon on the right side of your browser address bar.
            </div>
          </div>
        </div>

        <button type="button" className="btn-volt" style={{ width: '100%', marginTop: 18 }} onClick={onClose}>
          GOT IT
        </button>
      </div>
    </div>
  );
}

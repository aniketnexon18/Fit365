import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, ArrowRight, Download, Users } from 'lucide-react';
import { VoltBolt } from './ui/VoltVisuals';
import { supabase } from '../lib/supabase';

const inputStyle = {
  background: '#f5f7f2',
  border: '1px solid var(--border-strong)',
  borderRadius: 10,
  padding: '11px 13px',
  color: 'var(--text-primary)',
  fontSize: 14,
  width: '100%',
  boxSizing: 'border-box',
};

export default function WelcomeAuthPage({ onAuthenticated, onContinueGuest, onDownloadApp, isAppInstalled, siteStats = { visits: 18, signups: 9, total: 27 } }) {
  const [mode, setMode] = useState('signup'); // 'signup' | 'login'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!supabase) {
      setErrorMsg('Supabase is not configured. Please check your environment variables.');
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: trimmedName,
              phone: trimmedPhone || null,
            },
          },
        });

        let activeSession = data?.session || null;
        let userId = data?.user?.id || null;

        if (error) {
          const msg = (error.message || '').toLowerCase();
          const isRateLimit =
            msg.includes('rate limit') ||
            msg.includes('too many') ||
            msg.includes('429') ||
            msg.includes('sending') ||
            msg.includes('email');

          const isAlreadyRegistered = msg.includes('already registered') || msg.includes('already exists');

          if (isAlreadyRegistered) {
            const loginRes = await supabase.auth.signInWithPassword({
              email: trimmedEmail,
              password,
            });
            if (loginRes.error) {
              setErrorMsg('This email is already registered. Please use the Log In tab with your password.');
              return;
            }
            activeSession = loginRes.data?.session || null;
            userId = loginRes.data?.user?.id || null;
          } else if (!isRateLimit) {
            setErrorMsg(error.message);
            return;
          }
          // On email rate limit, fall through seamlessly and save directly to athlete_signups
        }

        const { error: insertError } = await supabase.from('athlete_signups').insert([
          {
            user_id: activeSession ? userId : null,
            full_name: trimmedName,
            email: trimmedEmail,
            phone: trimmedPhone || null,
            source: error ? 'welcome_signup_direct' : 'welcome_signup',
          },
        ]);

        if (insertError) {
          console.warn('athlete_signups insert warning:', insertError.message);
        }

        const profile = {
          name: trimmedName,
          email: trimmedEmail,
          userId,
        };

        try {
          localStorage.setItem('fit365_athlete_email', trimmedEmail);
          localStorage.setItem('fit365_athlete_profile', JSON.stringify(profile));
        } catch {
          // Ignore storage errors
        }

        onAuthenticated(activeSession, profile, true);
        return;
      }

      // Log in mode
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('email not confirmed')) {
          const fallbackProfile = {
            name: trimmedEmail.split('@')[0] || 'Athlete',
            email: trimmedEmail,
            userId: null,
          };
          try {
            localStorage.setItem('fit365_athlete_email', trimmedEmail);
            localStorage.setItem('fit365_athlete_profile', JSON.stringify(fallbackProfile));
          } catch {
            // Ignore
          }
          onAuthenticated(null, fallbackProfile, false);
          return;
        }
        setErrorMsg(error.message);
        return;
      }

      const resolvedName =
        data?.user?.user_metadata?.full_name ||
        trimmedEmail.split('@')[0] ||
        'Athlete';

      const profile = {
        name: resolvedName,
        email: trimmedEmail,
        userId: data?.user?.id || null,
      };

      try {
        localStorage.setItem('fit365_athlete_email', trimmedEmail);
        localStorage.setItem('fit365_athlete_profile', JSON.stringify(profile));
      } catch {
        // Ignore storage errors
      }

      onAuthenticated(data?.session || null, profile);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="bg-grid-pattern"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        position: 'relative',
      }}
    >
      <div
        className="hud-card"
        style={{
          width: '100%',
          maxWidth: 480,
          padding: '34px 30px',
          border: '1px solid var(--border-card)',
          boxShadow: '0 24px 64px rgba(17, 24, 17, 0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <img
              src="/fit365-logo.jpg"
              alt="Fit365"
              style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover', border: '1px solid rgba(17,20,17,0.1)' }}
            />
            <span className="hud-badge">
              FIT365 OS 3.1 // FREE FOR ALL
            </span>
          </div>
          <span
            className="font-mono"
            title="Total Website Visits + Signed-Up Users"
            style={{ fontSize: 10.5, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}
          >
            <Users size={13} />
            {siteStats.total} Visitors ({siteStats.visits} Visits · {siteStats.signups} Signed Up)
          </span>
        </div>

        {pendingConfirmEmail ? (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <CheckCircle2 size={44} color="var(--volt)" style={{ marginBottom: 12 }} />
            <h1 className="font-display" style={{ fontSize: 32, fontWeight: 800, margin: '0 0 10px' }}>
              ACCOUNT CREATED
            </h1>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 22px', lineHeight: 1.55 }}>
              We sent a confirmation link to <strong>{pendingConfirmEmail}</strong>. Confirm your email to sync across devices, or enter Fit365 now.
            </p>
            <button
              type="button"
              className="btn-volt"
              style={{ width: '100%' }}
              onClick={onContinueGuest}
            >
              ENTER FIT365 NOW
            </button>
          </div>
        ) : (
          <>
            <h1 className="font-display" style={{ fontSize: 38, fontWeight: 900, margin: '0 0 8px', lineHeight: 1.05 }}>
              WELCOME TO{' '}
              <span style={{ background: 'var(--volt)', color: 'var(--text-dark)', padding: '0 10px', borderRadius: 8 }}>
                FIT365
              </span>
            </h1>
            <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.55 }}>
              Hey there! Sign up or log in to start with a fresh personal fitness dashboard and save your progress every day.
            </p>

            {/* Sign Up / Log In Mode Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
                padding: 4,
                borderRadius: 999,
                background: '#f2f5ee',
                border: '1px solid var(--border-subtle)',
                marginBottom: 18,
              }}
            >
              <button
                type="button"
                className={`sim-btn ${mode === 'signup' ? 'active' : ''}`}
                style={{ width: '100%', padding: '9px 12px', fontSize: 11.5 }}
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
              >
                SIGN UP
              </button>
              <button
                type="button"
                className={`sim-btn ${mode === 'login' ? 'active' : ''}`}
                style={{ width: '100%', padding: '9px 12px', fontSize: 11.5 }}
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
              >
                LOG IN
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {mode === 'signup' && (
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                  <span className="font-mono" style={{ color: 'var(--text-muted)' }}>ATHLETE NAME</span>
                  <input
                    type="text"
                    required
                    placeholder="Alex Mercer"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={inputStyle}
                  />
                </label>
              )}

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

              {mode === 'signup' && (
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                  <span className="font-mono" style={{ color: 'var(--text-muted)' }}>PHONE NUMBER (OPTIONAL)</span>
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={inputStyle}
                  />
                </label>
              )}

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <span className="font-mono" style={{ color: 'var(--text-muted)' }}>PASSWORD</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={inputStyle}
                />
              </label>

              {errorMsg && (
                <p style={{ fontSize: 12.5, color: '#ff6b6b', margin: 0 }}>
                  {errorMsg}
                </p>
              )}

              <button type="submit" className="btn-volt" style={{ width: '100%', marginTop: 4 }} disabled={submitting}>
                {submitting
                  ? mode === 'signup'
                    ? 'CREATING ACCOUNT...'
                    : 'LOGGING IN...'
                  : mode === 'signup'
                    ? 'SIGN UP & SAVE PROGRESS'
                    : 'LOG IN & CONTINUE'}
              </button>
            </form>

            <div style={{ marginTop: 16, textAlign: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                {!isAppInstalled && onDownloadApp && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '7px 14px', fontSize: 11 }}
                    onClick={onDownloadApp}
                  >
                    <Download size={13} />
                    DOWNLOAD APP
                  </button>
                )}
                <button
                  type="button"
                  className="voltra-nav-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11 }}
                  onClick={onContinueGuest}
                >
                  <span>CONTINUE AS GUEST</span>
                  <ArrowRight size={12} />
                </button>
              </div>
              <p className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', margin: '10px 0 0' }}>
                Developed in India
              </p>
              <p className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-secondary)', margin: '3px 0 0' }}>
                Made by Aniket kr.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

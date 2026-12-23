import React, { useEffect, useState } from 'react';
import { ArrowRight, Menu, Users } from 'lucide-react';

const MOTIVATIONAL_QUOTES = [
  'Every step forward is a victory over yesterday.',
  'Discipline builds the body motivation only dreams about.',
  'Small daily miles create unstoppable momentum.',
];

export default function WelcomeSplashAndHero({
  isSignedIn,
  athleteName,
  siteStats = { visits: 18, signups: 9, total: 27 },
  onGetStarted,
  onOpenLogin,
}) {
  const [splashDone, setSplashDone] = useState(false);
  const [quoteIdx] = useState(() => Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length));

  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashDone(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!splashDone) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(160deg, #101712 0%, #1d2b1f 55%, #111612 100%)',
          color: '#ffffff',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <img
          src="/fit365-logo.jpg"
          alt="Fit365"
          style={{
            width: 82,
            height: 82,
            borderRadius: 20,
            objectFit: 'cover',
            boxShadow: '0 18px 48px rgba(212, 246, 57, 0.25)',
            marginBottom: 20,
          }}
        />
        <h1 className="font-display" style={{ fontSize: 42, fontWeight: 800, margin: '0 0 8px', letterSpacing: '0.04em' }}>
          FIT<span style={{ color: '#d4f639' }}>365</span>
        </h1>
        <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.8)', maxWidth: 380, margin: '0 0 24px', lineHeight: 1.55 }}>
          “{MOTIVATIONAL_QUOTES[quoteIdx]}”
        </p>

        <div
          style={{
            width: 220,
            height: 4,
            borderRadius: 999,
            background: 'rgba(255,255,255,0.14)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              background: '#d4f639',
              borderRadius: 999,
              animation: 'fit365SplashBar 3s linear forwards',
            }}
          />
        </div>
        <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.6)', marginTop: 12, letterSpacing: '0.08em' }}>
          PREPARING YOUR FITNESS EXPERIENCE...
        </div>

        <style>{`
          @keyframes fit365SplashBar {
            from { width: 0%; }
            to { width: 100%; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#141814',
        padding: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* White-Framed Hero Canvas inspired by Terra UI */}
      <div
        style={{
          width: '100%',
          maxWidth: 1220,
          minHeight: 'calc(100vh - 36px)',
          borderRadius: 18,
          border: '10px solid #ffffff',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '22px 26px 28px',
          color: '#ffffff',
          backgroundImage: `linear-gradient(180deg, rgba(16, 26, 18, 0.45) 0%, rgba(16, 26, 18, 0.32) 50%, rgba(12, 20, 14, 0.72) 100%), url('/fit365%20runner.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.45)',
        }}
      >
        {/* Top Bar inside Frame */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            zIndex: 2,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              background: 'rgba(17, 20, 17, 0.78)',
              backdropFilter: 'blur(10px)',
              color: '#ffffff',
              padding: '8px 13px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
            }}
          >
            <Users size={13} color="#d4f639" />
            <span>{siteStats.total} VISITORS ({siteStats.visits} VISITS · {siteStats.signups} SIGNED UP)</span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              background: '#ffffff',
              color: '#111411',
              padding: '6px 12px',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            }}
          >
            <img
              src="/fit365-logo.jpg"
              alt="Fit365"
              style={{ width: 22, height: 22, borderRadius: 5, objectFit: 'cover' }}
            />
            <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.14em' }}>FIT365</span>
            <Menu size={15} />
          </div>

          <button
            type="button"
            onClick={isSignedIn ? onGetStarted : onOpenLogin}
            style={{
              background: '#ffffff',
              color: '#111411',
              border: 'none',
              padding: '8px 14px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.08em',
              cursor: 'pointer',
            }}
          >
            {isSignedIn ? `HI, ${athleteName.toUpperCase()}` : 'LOGIN / SIGN UP'}
          </button>
        </div>

        {/* Middle 3-Column Layout with Frosted Center Card */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 24,
            alignItems: 'center',
            margin: '28px 0',
            zIndex: 2,
          }}
        >
          {/* Left Copy */}
          <div style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.35, maxWidth: 260, textShadow: '0 2px 14px rgba(0,0,0,0.4)' }}>
            Built for real movement, not guesswork.
          </div>

          {/* Center Frosted Glass Telemetry Card */}
          <div
            style={{
              background: 'rgba(42, 54, 40, 0.45)',
              backdropFilter: 'blur(18px)',
              border: '1px solid rgba(255, 255, 255, 0.24)',
              borderRadius: 16,
              padding: '18px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)',
              maxWidth: 360,
              width: '100%',
              margin: '0 auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.2 }}>
                  Fit365 Daily
                  <br />
                  Performance
                </div>
              </div>
              <span style={{ fontSize: 10, fontWeight: 600, opacity: 0.85, letterSpacing: '0.08em' }}>
                DAY 1 · 365
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: 10,
                  padding: '12px',
                  border: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <div style={{ fontSize: 10.5, opacity: 0.85 }}>GPS Accuracy</div>
                <div style={{ fontSize: 28, fontWeight: 700, margin: '6px 0 2px' }}>100%</div>
                <div style={{ fontSize: 9.5, opacity: 0.75, letterSpacing: '0.06em' }}>REAL LOCATION</div>
              </div>

              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: 10,
                  padding: '12px',
                  border: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <div style={{ fontSize: 10.5, opacity: 0.85 }}>Active Streak</div>
                <div style={{ fontSize: 28, fontWeight: 700, margin: '6px 0 2px' }}>365</div>
                <div style={{ fontSize: 9.5, opacity: 0.75, letterSpacing: '0.06em' }}>DAYS STRONG</div>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.14)',
                borderRadius: 10,
                padding: '12px',
                border: '1px solid rgba(255,255,255,0.14)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, opacity: 0.85, marginBottom: 6 }}>
                <span>Daily Motivation</span>
                <span style={{ color: '#d4f639', fontWeight: 700 }}>MINDSET</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.4 }}>
                “{MOTIVATIONAL_QUOTES[quoteIdx]}”
              </div>
            </div>
          </div>

          {/* Right Copy */}
          <div style={{ fontSize: 14.5, lineHeight: 1.5, maxWidth: 260, marginLeft: 'auto', opacity: 0.92, textShadow: '0 2px 12px rgba(0,0,0,0.4)' }}>
            Fit365 tracks your GPS distance, footsteps, heart zones, recovery, and training load so every workout counts.
          </div>
        </div>

        {/* Bottom Headline + Get Started CTA */}
        <div style={{ textAlign: 'center', zIndex: 2 }}>
          <h2
            style={{
              fontSize: 'clamp(28px, 4.4vw, 52px)',
              fontWeight: 600,
              lineHeight: 1.06,
              letterSpacing: '-0.025em',
              margin: '0 0 18px',
              textShadow: '0 4px 24px rgba(0,0,0,0.45)',
            }}
          >
            Fitness decisions
            <br />
            your body will thank you for
          </h2>

          <button
            type="button"
            onClick={onGetStarted}
            style={{
              border: 'none',
              borderRadius: 999,
              padding: '14px 32px',
              background: '#d4f639',
              color: '#111411',
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: '0.06em',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 12px 32px rgba(212, 246, 57, 0.35)',
            }}
          >
            <span>GET STARTED</span>
            <ArrowRight size={16} />
          </button>

          <div style={{ fontSize: 11, opacity: 0.78, marginTop: 12 }}>
            Developed in India · Made by Aniket kr.
          </div>
        </div>
      </div>
    </div>
  );
}

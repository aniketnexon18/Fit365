import React, { useEffect, useState } from 'react';
import {
  COACH_PRESCRIPTIONS,
  INITIAL_TELEMETRY,
  INITIAL_WORKOUT_LOG,
  TELEMETRY_MODES,
  WEARABLE_DEVICES,
  ZERO_TELEMETRY,
} from './data/sampleData';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import WidgetsShowcase from './components/WidgetsShowcase';
import CoachSection from './components/CoachSection';
import HowItWorksSection from './components/HowItWorksSection';
import TrackerApp from './components/TrackerApp';
import StrideDashboard from './components/StrideDashboard';
import Footer from './components/Footer';
import WelcomeAuthPage from './components/WelcomeAuthPage';
import { GetFit365Modal, LogWorkoutModal, InstallAppModal } from './components/VoltraModals';
import { supabase } from './lib/supabase';
import { useInstallApp } from './hooks/useInstallApp';

const STORAGE_KEY = 'fit365_os_state_v1';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function createInitialSession(plan) {
  return {
    planId: plan.id,
    planTitle: plan.title,
    isRunning: false,
    elapsedSec: 0,
    intervalIndex: 0,
    intervalElapsedSec: 0,
    intervals: plan.intervals,
    liveBpm: plan.intervals[0]?.targetHr || 132,
    distanceKm: 0,
    calories: 0,
    laps: [],
  };
}

export default function App() {
  const saved = loadSavedState();

  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('fit365_athlete_profile') ? 'app' : 'landing';
    } catch {
      return 'landing';
    }
  }); // 'landing' | 'app'
  const [appTab, setAppTab] = useState('overview');
  const [telemetry, setTelemetry] = useState(saved?.telemetry || INITIAL_TELEMETRY);
  const [workouts, setWorkouts] = useState(saved?.workouts || INITIAL_WORKOUT_LOG);
  const [wearables, setWearables] = useState(saved?.wearables || WEARABLE_DEVICES);
  const [isSwappedEasy, setIsSwappedEasy] = useState(saved?.isSwappedEasy || false);

  const activePrescription = isSwappedEasy ? COACH_PRESCRIPTIONS.easy : COACH_PRESCRIPTIONS.primary;

  const [session, setSession] = useState(() => createInitialSession(activePrescription));
  const [hrCycleIdx, setHrCycleIdx] = useState(2); // starts at 162 BPM Zone 4 Threshold
  const [getFit365Open, setGetFit365Open] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [authSession, setAuthSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [activeProfile, setActiveProfile] = useState(() => {
    try {
      const raw = localStorage.getItem('fit365_athlete_profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [welcomeDismissed, setWelcomeDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('fit365_guest_mode') === '1';
    } catch {
      return false;
    }
  });

  const { isInstalled, showGuideModal, setShowGuideModal, triggerInstall } = useInstallApp();
  const showToast = (msg) => setToast(msg);

  // Sync Supabase Auth session & load saved workouts for signed-in users
  useEffect(() => {
    if (!supabase) return undefined;
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const nextSession = data?.session || null;
        setAuthSession(nextSession);
        if (nextSession?.user) {
          const nextProfile = {
            name:
              nextSession.user.user_metadata?.full_name ||
              nextSession.user.email?.split('@')[0] ||
              'Athlete',
            email: nextSession.user.email,
            userId: nextSession.user.id,
          };
          setActiveProfile(nextProfile);
          try {
            localStorage.setItem('fit365_athlete_profile', JSON.stringify(nextProfile));
          } catch {
            // Ignore storage errors
          }
          setViewMode('app');
        }
        setAuthReady(true);
      })
      .catch(() => {
        if (mounted) setAuthReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setAuthSession(nextSession || null);
      if (nextSession?.user) {
        const nextProfile = {
          name:
            nextSession.user.user_metadata?.full_name ||
            nextSession.user.email?.split('@')[0] ||
            'Athlete',
          email: nextSession.user.email,
          userId: nextSession.user.id,
        };
        setActiveProfile(nextProfile);
        try {
          localStorage.setItem('fit365_athlete_profile', JSON.stringify(nextProfile));
        } catch {
          // Ignore storage errors
        }
        if (event === 'SIGNED_IN') {
          setViewMode('app');
          setWelcomeDismissed(true);
        }
      } else if (event === 'SIGNED_OUT') {
        setActiveProfile(null);
      }
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !authSession?.user?.id) return;
    // Reset dashboard to 0 on sign-in, then load only this user's saved workouts
    setTelemetry(ZERO_TELEMETRY);
    setWorkouts([]);
    setIsSwappedEasy(false);
    setViewMode('app');

    supabase
      .from('workout_logs')
      .select('id, title, discipline, duration_min, avg_hr, max_hr, strain, distance_km, calories, notes, created_at')
      .eq('user_id', authSession.user.id)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (data && data.length > 0) {
          const mapped = data.map((row) => ({
            id: row.id,
            date: new Date(row.created_at).toLocaleDateString(),
            title: row.title,
            type: row.discipline,
            durationMin: row.duration_min,
            avgHr: row.avg_hr,
            maxHr: row.max_hr || row.avg_hr + 10,
            strain: Number(row.strain || 0),
            distanceKm: Number(row.distance_km || 0),
            calories: row.calories || 0,
            notes: row.notes || '',
          }));
          setWorkouts(mapped);
          const totalCalories = mapped.reduce((sum, w) => sum + (w.calories || 0), 0);
          const totalMinutes = mapped.reduce((sum, w) => sum + (w.durationMin || 0), 0);
          const latestHr = mapped[0]?.avgHr || 0;
          const totalStrain = Number(mapped.reduce((sum, w) => sum + (w.strain || 0), 0).toFixed(1));
          setTelemetry((prev) => ({
            ...prev,
            heartRate: latestHr,
            caloriesBurned: totalCalories,
            activeMinutes: totalMinutes,
            dailyStrain: Math.min(21, totalStrain),
            streakDays: mapped.length,
          }));
        }
      });
  }, [authSession?.user?.id]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  // Persist user tracker state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ telemetry, workouts, wearables, isSwappedEasy })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [telemetry, workouts, wearables, isSwappedEasy]);

  // Live Workout Session Interval Timer
  useEffect(() => {
    if (!session.isRunning) return undefined;

    const timer = setInterval(() => {
      setSession((prev) => {
        const current = prev.intervals[prev.intervalIndex];
        if (!current) {
          return { ...prev, isRunning: false };
        }

        const nextElapsed = prev.elapsedSec + 1;
        let nextIdx = prev.intervalIndex;
        let nextIntElapsed = prev.intervalElapsedSec + 1;

        if (nextIntElapsed >= current.durationSec) {
          if (nextIdx + 1 < prev.intervals.length) {
            nextIdx += 1;
            nextIntElapsed = 0;
          } else {
            return { ...prev, isRunning: false };
          }
        }

        const activeBlock = prev.intervals[nextIdx] || current;
        const jitter = Math.round(Math.sin(nextElapsed * 0.7) * 3);
        const bpm = Math.min(194, Math.max(92, activeBlock.targetHr + jitter));
        const speedKmPerSec = activeBlock.type === 'work' ? 12.8 / 3600 : 9.4 / 3600;
        const kcalPerSec = (bpm / 145) * (13 / 60);

        return {
          ...prev,
          elapsedSec: nextElapsed,
          intervalIndex: nextIdx,
          intervalElapsedSec: nextIntElapsed,
          liveBpm: bpm,
          distanceKm: prev.distanceKm + speedKmPerSec,
          calories: prev.calories + kcalPerSec,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session.isRunning]);

  const navigateSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenAppTab = (tab = 'overview') => {
    setAppTab(tab);
    setViewMode('app');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartSession = () => {
    setSession((prev) => ({
      ...createInitialSession(activePrescription),
      isRunning: true,
      elapsedSec: prev.elapsedSec > 0 ? prev.elapsedSec : 0,
    }));
    setAppTab('train');
    setViewMode('app');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Started ${activePrescription.title}`);
  };

  const handleSwapEasy = () => {
    const nextSwapped = !isSwappedEasy;
    setIsSwappedEasy(nextSwapped);
    const nextPlan = nextSwapped ? COACH_PRESCRIPTIONS.easy : COACH_PRESCRIPTIONS.primary;
    setSession(createInitialSession(nextPlan));
    showToast(nextSwapped ? 'Swapped to 35:00 Zone 2 Recovery Run' : 'Restored 5 × 4:00 VO₂ Repeats');
  };

  const handleCycleHr = () => {
    const nextIdx = (hrCycleIdx + 1) % TELEMETRY_MODES.length;
    setHrCycleIdx(nextIdx);
    const mode = TELEMETRY_MODES[nextIdx];
    setTelemetry((prev) => ({ ...prev, heartRate: mode.bpm, zone: mode.zone }));
  };

  const handleToggleStreakTile = (idx) => {
    setTelemetry((prev) => {
      const nextTiles = [...prev.streakTiles];
      nextTiles[idx] = !nextTiles[idx];
      const delta = nextTiles[idx] ? 1 : -1;
      return {
        ...prev,
        streakTiles: nextTiles,
        streakDays: Math.max(0, prev.streakDays + delta),
      };
    });
  };

  const handleCompleteSession = () => {
    const durationMin = Math.max(1, Math.round(session.elapsedSec / 60));
    const burned = Math.max(18, Math.round(session.calories));
    const addedStrain = Number(Math.max(0.8, (durationMin / 30) * 4.5).toFixed(1));

    const entry = {
      id: `w-${Date.now()}`,
      date: 'Today · Completed live',
      title: session.planTitle,
      type: session.planId === 'power-lift' ? 'Strength' : 'Run',
      durationMin,
      avgHr: session.liveBpm,
      maxHr: Math.min(196, session.liveBpm + 11),
      strain: addedStrain,
      distanceKm: Number(session.distanceKm.toFixed(2)),
      calories: burned,
      notes: `Live Fit365 session (${session.laps.length} lap split${session.laps.length === 1 ? '' : 's'}).`,
    };

    setWorkouts((prev) => [entry, ...prev]);
    if (supabase) {
      let athleteEmail = null;
      try {
        athleteEmail = localStorage.getItem('fit365_athlete_email') || null;
      } catch {
        // Ignore storage errors
      }
      supabase
        .from('workout_logs')
        .insert([
          {
            user_id: authSession?.user?.id || null,
            athlete_email: authSession?.user?.email || athleteEmail,
            title: entry.title,
            discipline: entry.type,
            duration_min: entry.durationMin,
            avg_hr: entry.avgHr,
            max_hr: entry.maxHr,
            strain: entry.strain,
            distance_km: entry.distanceKm,
            calories: entry.calories,
            notes: entry.notes,
          },
        ])
        .then(() => {});
    }
    setTelemetry((prev) => ({
      ...prev,
      dailyStrain: Number(Math.min(21, prev.dailyStrain + addedStrain).toFixed(1)),
      caloriesBurned: prev.caloriesBurned + burned,
      streakDays: prev.streakDays + 1,
    }));
    setSession(createInitialSession(activePrescription));
    setAppTab('log');
    showToast(`Saved ${entry.title} (+${burned} kcal)`);
  };

  const handleToggleWearable = (id) => {
    setWearables((prev) =>
      prev.map((d) =>
        d.id === id
          ? { ...d, connected: !d.connected, lastSync: !d.connected ? 'Just now' : 'Paused' }
          : d
      )
    );
    showToast('Wearable telemetry sync updated');
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    try {
      sessionStorage.removeItem('fit365_guest_mode');
      localStorage.removeItem('fit365_athlete_profile');
      localStorage.removeItem('fit365_athlete_email');
    } catch {
      // Ignore storage errors
    }
    setWelcomeDismissed(false);
    setAuthSession(null);
    setActiveProfile(null);
    showToast('Signed out');
  };

  if (!authReady) {
    return null;
  }

  const isSignedIn = Boolean(authSession || activeProfile);

  if (!isSignedIn && !welcomeDismissed) {
    return (
      <>
        <WelcomeAuthPage
          onAuthenticated={(newSession, profile) => {
            setTelemetry(ZERO_TELEMETRY);
            setWorkouts([]);
            setAuthSession(newSession);
            if (profile) {
              setActiveProfile(profile);
            }
            setWelcomeDismissed(true);
            setViewMode('app');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showToast(`Welcome, ${profile?.name || 'Athlete'}! Fresh dashboard ready.`);
          }}
          onContinueGuest={() => {
            try {
              sessionStorage.setItem('fit365_guest_mode', '1');
            } catch {
              // Ignore storage errors
            }
            setWelcomeDismissed(true);
          }}
          onDownloadApp={triggerInstall}
          isAppInstalled={isInstalled}
        />
        {showGuideModal && <InstallAppModal onClose={() => setShowGuideModal(false)} />}
      </>
    );
  }

  const timeGreeting = getTimeGreeting();
  const athleteName =
    authSession?.user?.user_metadata?.full_name ||
    activeProfile?.name ||
    authSession?.user?.email?.split('@')[0] ||
    activeProfile?.email?.split('@')[0] ||
    'Athlete';

  return (
    <div>
      {viewMode === 'app' && isSignedIn ? (
        <StrideDashboard
          athleteName={athleteName}
          timeGreeting={timeGreeting}
          telemetry={telemetry}
          workouts={workouts}
          session={session}
          onToggleSession={(running) => setSession((s) => ({ ...s, isRunning: running }))}
          onCompleteSession={handleCompleteSession}
          onOpenLogModal={() => setLogModalOpen(true)}
          onDownloadApp={triggerInstall}
          isAppInstalled={isInstalled}
          onSignOut={handleSignOut}
          onOpenOverview={() => setViewMode('landing')}
        />
      ) : (
        <>
          <Navbar
            viewMode={viewMode}
            onSwitchView={(mode) => {
              setViewMode(mode);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateSection={navigateSection}
            onOpenGetFit365={() => setGetFit365Open(true)}
            onDownloadApp={triggerInstall}
            isAppInstalled={isInstalled}
            onOpenAuth={() => setWelcomeDismissed(false)}
            onSignOut={handleSignOut}
            user={isSignedIn ? { email: activeProfile?.email || authSession?.user?.email, name: athleteName } : null}
            isSessionRunning={session.isRunning}
          />

          {isSignedIn && (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.85)',
                borderBottom: '1px solid var(--border-subtle)',
                padding: '10px 0',
              }}
            >
              <div
                className="container"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="hud-badge">WELCOME</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Welcome, {timeGreeting}, {athleteName}
                  </span>
                </div>
                <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {workouts.length === 0 ? 'FRESH DASHBOARD · 0 LOGGED' : `${workouts.length} WORKOUT${workouts.length === 1 ? '' : 'S'} SYNCED`}
                </span>
              </div>
            </div>
          )}

          {viewMode === 'landing' ? (
            <main>
              <HeroSection
                telemetry={telemetry}
                prescription={activePrescription}
                isSwappedEasy={isSwappedEasy}
                onStartTrainingFree={() => handleOpenAppTab('overview')}
                onSeeSystem={() => navigateSection('widgets')}
                onStartSession={handleStartSession}
                onSwapEasy={handleSwapEasy}
                onCycleHr={handleCycleHr}
                onToggleStreakTile={handleToggleStreakTile}
              />

              <WidgetsShowcase
                telemetry={telemetry}
                onSelectTelemetryMode={(mode) => {
                  setTelemetry((prev) => ({ ...prev, heartRate: mode.bpm, zone: mode.zone }));
                  showToast(`Telemetry simulated: ${mode.bpm} BPM (${mode.label})`);
                }}
                onToggleStreakTile={handleToggleStreakTile}
                onOpenAppTab={handleOpenAppTab}
              />

              <CoachSection onLaunchSession={handleStartSession} />

              <HowItWorksSection
                wearables={wearables}
                onToggleWearable={handleToggleWearable}
              />

              <Footer
                onLaunchTracker={() => handleOpenAppTab('overview')}
                onJumpSection={navigateSection}
              />
            </main>
          ) : (
            <TrackerApp
              activeTab={appTab}
              onChangeTab={setAppTab}
              athleteName={isSignedIn ? athleteName : null}
              timeGreeting={timeGreeting}
              telemetry={telemetry}
              setTelemetry={setTelemetry}
              prescription={activePrescription}
              isSwappedEasy={isSwappedEasy}
              onSwapEasy={handleSwapEasy}
              session={session}
              onToggleSession={(running) => setSession((s) => ({ ...s, isRunning: running }))}
              onSelectSessionPlan={(plan) => {
                setSession(createInitialSession(plan));
                showToast(`Loaded protocol: ${plan.title}`);
              }}
              onSkipInterval={() =>
                setSession((s) => {
                  const nextIdx = Math.min(s.intervals.length - 1, s.intervalIndex + 1);
                  return {
                    ...s,
                    intervalIndex: nextIdx,
                    intervalElapsedSec: 0,
                    liveBpm: s.intervals[nextIdx]?.targetHr || s.liveBpm,
                  };
                })
              }
              onAddLap={() => {
                setSession((s) => ({
                  ...s,
                  laps: [
                    { num: s.laps.length + 1, elapsedSec: s.elapsedSec, bpm: s.liveBpm },
                    ...s.laps,
                  ],
                }));
                showToast('Lap split captured');
              }}
              onCompleteSession={handleCompleteSession}
              onResetSession={() => setSession(createInitialSession(activePrescription))}
              workouts={workouts}
              onOpenLogModal={() => setLogModalOpen(true)}
              onDeleteWorkout={(id) => {
                setWorkouts((prev) => prev.filter((w) => w.id !== id));
                showToast('Workout removed');
              }}
              onResetDemo={() => {
                setTelemetry(INITIAL_TELEMETRY);
                setWorkouts(INITIAL_WORKOUT_LOG);
                setWearables(WEARABLE_DEVICES);
                setIsSwappedEasy(false);
                showToast('FIT365 sample data restored');
              }}
              wearables={wearables}
              onToggleWearable={handleToggleWearable}
              onToggleStreakTile={handleToggleStreakTile}
            />
          )}
        </>
      )}

      {getFit365Open && (
        <GetFit365Modal
          onClose={() => setGetFit365Open(false)}
          onLaunchTracker={() => handleOpenAppTab('overview')}
          onProfileSaved={(profile) => {
            setTelemetry(ZERO_TELEMETRY);
            setWorkouts([]);
            setActiveProfile(profile);
          }}
        />
      )}

      {logModalOpen && (
        <LogWorkoutModal
          onClose={() => setLogModalOpen(false)}
          onSaveWorkout={(entry) => {
            setWorkouts((prev) => [entry, ...prev]);
            setTelemetry((prev) => ({
              ...prev,
              dailyStrain: Number(Math.min(21, prev.dailyStrain + entry.strain * 0.4).toFixed(1)),
              caloriesBurned: prev.caloriesBurned + entry.calories,
            }));
            showToast(`Logged ${entry.title}`);
          }}
        />
      )}

      {showGuideModal && <InstallAppModal onClose={() => setShowGuideModal(false)} />}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: viewMode === 'app' ? 76 : 24,
            right: 20,
            zIndex: 180,
            padding: '10px 16px',
            borderRadius: 6,
            background: 'var(--volt)',
            color: 'var(--text-dark)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: '0.06em',
            boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

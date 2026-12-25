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
import FeedbackSection from './components/FeedbackSection';
import WelcomeAuthPage from './components/WelcomeAuthPage';
import WelcomeSplashAndHero from './components/WelcomeSplashAndHero';
import { ChristmasBanner, ChristmasSnowfall } from './components/ChristmasOverlay';
import { isChristmasThemeActive } from './utils/christmasTheme';
import { GetFit365Modal, LogWorkoutModal, InstallAppModal } from './components/VoltraModals';
import { supabase } from './lib/supabase';
import { useInstallApp } from './hooks/useInstallApp';
import { getSiteStats, incrementSignedUpUsersCount, recordSiteVisit, subscribeToSiteStats } from './utils/visitorCounter';
import { requestMotionPermission, startStepPedometer } from './utils/stepPedometer';
import {
  ACTIVITY_MODES,
  computeExactCalories,
  computeTrimp,
  haversineKm,
  trimpToStrain,
} from './utils/fitnessMath';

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

function createInitialSession(plan, mode = 'walk') {
  return {
    planId: plan.id,
    planTitle: plan.title,
    activityMode: mode,
    isRunning: false,
    elapsedSec: 0,
    intervalIndex: 0,
    intervalElapsedSec: 0,
    intervals: plan.intervals,
    liveBpm: 0,
    currentSpeedKmh: 0,
    gpsLocked: false,
    locationStatus: 'idle', // 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported'
    lastPosition: null,
    gpsPoints: [],
    lastMovedAt: 0,
    targetDistanceKm: 0,
    distanceKm: 0,
    steps: 0,
    calories: 0,
    laps: [],
  };
}

export default function App() {
  const saved = loadSavedState();

  const hasProfileOnBoot = (() => {
    try {
      return Boolean(localStorage.getItem('fit365_athlete_profile'));
    } catch {
      return false;
    }
  })();

  const [viewMode, setViewMode] = useState(hasProfileOnBoot ? 'app' : 'landing'); // 'landing' | 'app'
  const [appTab, setAppTab] = useState('overview');
  const [telemetry, setTelemetry] = useState(() =>
    hasProfileOnBoot ? ZERO_TELEMETRY : saved?.telemetry || INITIAL_TELEMETRY
  );
  const [workouts, setWorkouts] = useState(() =>
    hasProfileOnBoot ? [] : saved?.workouts || INITIAL_WORKOUT_LOG
  );
  const [siteStats, setSiteStats] = useState({ visits: 18, signups: 0, total: 18 });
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
  const [showIntroWelcome, setShowIntroWelcome] = useState(true);
  const [welcomeDismissed, setWelcomeDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('fit365_guest_mode') === '1';
    } catch {
      return false;
    }
  });

  const { isInstalled, showGuideModal, setShowGuideModal, triggerInstall } = useInstallApp();
  const showToast = (msg) => setToast(msg);

  useEffect(() => {
    recordSiteVisit().then((stats) => setSiteStats(stats));
    const unsubscribe = subscribeToSiteStats((stats) => setSiteStats(stats));
    return () => unsubscribe();
  }, []);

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

  // Live Workout Session Timer + Real GPS + Indoor/Outdoor Accelerometer Step Pedometer
  useEffect(() => {
    if (!session.isRunning) return undefined;

    let lastPos = session.lastPosition;
    let lastPosTime = Date.now();
    let lastGpsMoveAt = 0;
    let gpsWatchId = null;

    const stopPedometer = startStepPedometer(({ cadenceSpm, timestamp }) => {
      setSession((prev) => {
        if (prev.activityMode === 'cycle' || prev.activityMode === 'rest') {
          return prev;
        }
        const strideKm = prev.activityMode === 'run' ? 0.00105 : 0.00076;
        const speedKmh = Number(Math.min(18, Math.max(1.8, cadenceSpm * strideKm * 60)).toFixed(1));
        const activeHr = Math.min(185, Math.max(82, Math.round(70 + speedKmh * 7.5)));
        const stepHours = 1 / Math.max(60, cadenceSpm * 60);
        const stepKcal = computeExactCalories({
          met: prev.activityMode === 'run' ? 9.0 : 3.8,
          durationMin: stepHours * 60,
          avgHr: activeHr,
        });

        // If GPS hasn't logged a move in the last 4s (e.g. walking indoors), advance distance from real steps
        const gpsMovedRecently = lastGpsMoveAt > 0 && timestamp - lastGpsMoveAt < 4000;
        const nextTargetKm = gpsMovedRecently
          ? prev.targetDistanceKm
          : Number(((prev.targetDistanceKm || prev.distanceKm) + strideKm).toFixed(4));
        const nextDistKm = gpsMovedRecently
          ? prev.distanceKm
          : Number((prev.distanceKm + strideKm).toFixed(4));

        return {
          ...prev,
          steps: Number(prev.steps || 0) + 1,
          lastMovedAt: timestamp,
          currentSpeedKmh: speedKmh,
          liveBpm: activeHr,
          targetDistanceKm: nextTargetKm,
          distanceKm: nextDistKm,
          calories: prev.calories + stepKcal,
        };
      });
    });

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      gpsWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy, speed } = pos.coords;
          const acc = accuracy || 50;
          // Ignore very coarse IP-level jumps (> 200m)
          if (acc > 200) return;

          const now = pos.timestamp || Date.now();
          const minMoveKm = acc <= 35 ? 0.005 : 0.012;

          if (lastPos) {
            const dtSec = Math.max(0.5, (now - lastPosTime) / 1000);
            const deltaKm = haversineKm(lastPos.lat, lastPos.lng, latitude, longitude);
            const impliedSpeedKmh = (deltaKm / dtSec) * 3600;

            // Require real movement above GPS noise threshold and realistic human speed (1.0 - 55 km/h)
            const isMoving = deltaKm >= minMoveKm && impliedSpeedKmh >= 1.0 && impliedSpeedKmh <= 55;
            const validDeltaKm = isMoving ? deltaKm : 0;
            if (isMoving) {
              lastGpsMoveAt = now;
              lastPos = { lat: latitude, lng: longitude };
              lastPosTime = now;
            }
            const liveSpeedKmh = isMoving
              ? typeof speed === 'number' && speed > 0.3
                ? Number((speed * 3.6).toFixed(1))
                : Number(impliedSpeedKmh.toFixed(1))
              : 0;

            setSession((prev) => {
              const speedFactorMet = isMoving
                ? Math.max(2.0, Math.min(14.0, liveSpeedKmh * 0.85))
                : 1.2;
              const activeHr = isMoving
                ? Math.min(190, Math.max(85, Math.round(70 + liveSpeedKmh * 7.5)))
                : Number(telemetry.restingHr || 62);
              const addedKcal = isMoving
                ? computeExactCalories({
                    met: speedFactorMet,
                    durationMin: dtSec / 60,
                    avgHr: activeHr,
                  })
                : 0;

              return {
                ...prev,
                gpsLocked: true,
                locationStatus: 'granted',
                lastPosition: isMoving
                  ? { lat: latitude, lng: longitude, accuracy: Math.round(acc) }
                  : prev.lastPosition,
                gpsPoints: isMoving
                  ? [...prev.gpsPoints.slice(-120), { lat: latitude, lng: longitude }]
                  : prev.gpsPoints,
                lastMovedAt: isMoving ? now : prev.lastMovedAt,
                currentSpeedKmh: isMoving ? liveSpeedKmh : prev.currentSpeedKmh,
                liveBpm: isMoving ? activeHr : prev.liveBpm,
                distanceKm: prev.distanceKm,
                targetDistanceKm: Number(((prev.targetDistanceKm || prev.distanceKm) + validDeltaKm).toFixed(4)),
                calories: prev.calories + addedKcal,
              };
            });
          } else {
            lastPos = { lat: latitude, lng: longitude };
            lastPosTime = now;
            setSession((prev) => ({
              ...prev,
              gpsLocked: true,
              locationStatus: 'granted',
              lastPosition: { lat: latitude, lng: longitude, accuracy: Math.round(acc) },
              gpsPoints: [{ lat: latitude, lng: longitude }],
              currentSpeedKmh: 0,
            }));
          }
        },
        (err) => {
          // Keep indoor step pedometer running even if GPS times out
          if (err?.code === 1) {
            setSession((prev) => ({
              ...prev,
              gpsLocked: false,
              locationStatus: 'denied',
            }));
          }
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
      );
    }

    const timer = setInterval(() => {
      const now = Date.now();
      setSession((prev) => {
        const stationaryForMs = now - (prev.lastMovedAt || 0);
        const isCurrentlyMoving = prev.lastMovedAt > 0 && stationaryForMs < 4000;
        const restingBpm = Number(telemetry.restingHr || 62);

        return {
          ...prev,
          elapsedSec: prev.elapsedSec + 1,
          currentSpeedKmh: isCurrentlyMoving ? prev.currentSpeedKmh : 0,
          liveBpm: isCurrentlyMoving ? prev.liveBpm : restingBpm,
        };
      });
    }, 1000);

    // Smoothly step distance toward GPS targetDistanceKm without overwriting pedometer steps
    const stepTicker = setInterval(() => {
      setSession((prev) => {
        const targetKm = Number(prev.targetDistanceKm || 0);
        const currentKm = Number(prev.distanceKm || 0);
        const strideKm = prev.activityMode === 'run' ? 0.00105 : 0.00076;
        const gpsSteps = prev.activityMode === 'cycle' ? 0 : Math.floor(currentKm / strideKm);
        const currentSteps = Number(prev.steps || 0);

        if (currentKm >= targetKm && currentSteps >= gpsSteps) {
          return prev;
        }

        const gapKm = targetKm - currentKm;
        const stepKm = gapKm > 0 ? Math.min(gapKm, Math.max(0.001, gapKm * 0.15)) : 0;
        const nextKm = Number((currentKm + stepKm).toFixed(4));
        const nextSteps = currentSteps < gpsSteps ? currentSteps + 1 : currentSteps;

        return {
          ...prev,
          distanceKm: nextKm,
          steps: nextSteps,
        };
      });
    }, 180);

    return () => {
      clearInterval(timer);
      clearInterval(stepTicker);
      stopPedometer();
      if (gpsWatchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(gpsWatchId);
      }
    };
  }, [session.isRunning, telemetry.restingHr]);

  const handleToggleLiveTracking = async (shouldRun) => {
    if (!shouldRun) {
      setSession((s) => ({
        ...s,
        isRunning: false,
        currentSpeedKmh: 0,
        liveBpm: 0,
      }));
      return;
    }

    await requestMotionPermission();

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setSession((s) => ({
        ...s,
        isRunning: true,
        gpsLocked: false,
        locationStatus: 'unsupported',
        currentSpeedKmh: 0,
        liveBpm: Number(telemetry.restingHr || 62),
      }));
      showToast('Step sensor active! Start walking to count every step.');
      return;
    }

    setSession((s) => ({ ...s, locationStatus: 'requesting' }));
    showToast('Connecting GPS & step sensor...');

    const onLocationSuccess = (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      setSession((s) => ({
        ...s,
        isRunning: true,
        gpsLocked: true,
        locationStatus: 'granted',
        lastPosition: { lat: latitude, lng: longitude, accuracy: Math.round(accuracy || 0) },
        gpsPoints: [{ lat: latitude, lng: longitude }],
        currentSpeedKmh: 0,
        liveBpm: Number(telemetry.restingHr || 62),
      }));
      showToast('GPS + Step Sensor locked! Walk indoors or outdoors to count steps.');
    };

    const onLocationFailure = (err) => {
      // Fall back to Indoor Step Pedometer so walking inside a house still counts every step!
      setSession((s) => ({
        ...s,
        isRunning: true,
        gpsLocked: false,
        locationStatus: err?.code === 1 ? 'denied' : 'unsupported',
        currentSpeedKmh: 0,
        liveBpm: Number(telemetry.restingHr || 62),
      }));
      showToast('Indoor Step Sensor active! Walk anywhere to count your steps.');
    };

    navigator.geolocation.getCurrentPosition(
      onLocationSuccess,
      (err) => {
        if (err?.code === 1) {
          onLocationFailure(err);
          return;
        }
        // Retry with network/Wi-Fi location if high-accuracy hardware GPS timed out or is unavailable
        navigator.geolocation.getCurrentPosition(
          onLocationSuccess,
          onLocationFailure,
          { enableHighAccuracy: false, maximumAge: 30000, timeout: 15000 }
        );
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 }
    );
  };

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
    const modeCfg = ACTIVITY_MODES[session.activityMode] || ACTIVITY_MODES.walk;
    const durationMin = Math.max(1, Math.round(session.elapsedSec / 60));
    const avgHr = session.liveBpm > 0 ? session.liveBpm : modeCfg.targetHr;
    const burned = Math.max(
      1,
      Math.round(session.calories) ||
        computeExactCalories({ met: modeCfg.met, durationMin, avgHr })
    );
    const trimp = computeTrimp({ durationMin, avgHr });
    const addedStrain = trimpToStrain(trimp);

    const entry = {
      id: `w-${Date.now()}`,
      date: 'Today · Completed live',
      title: `${modeCfg.label} Session`,
      type: modeCfg.discipline,
      durationMin,
      avgHr,
      maxHr: Math.min(196, avgHr + 11),
      strain: addedStrain,
      distanceKm: Number(session.distanceKm.toFixed(2)),
      calories: burned,
      notes: `Live Fit365 ${modeCfg.label} (${session.gpsLocked ? 'GPS' : 'Activity'} tracked).`,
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
            discipline: entry.type === 'Walk' ? 'Run' : entry.type,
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
      heartRate: avgHr,
      dailyStrain: Number(Math.min(21, prev.dailyStrain + addedStrain).toFixed(1)),
      caloriesBurned: prev.caloriesBurned + burned,
      streakDays: prev.streakDays + 1,
    }));
    setSession(createInitialSession(activePrescription, session.activityMode));
    setAppTab('log');
    showToast(`Saved ${entry.title} (${entry.distanceKm} km · +${burned} kcal)`);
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
  const christmasActive = isChristmasThemeActive();

  const timeGreeting = getTimeGreeting();
  const athleteName =
    authSession?.user?.user_metadata?.full_name ||
    activeProfile?.name ||
    authSession?.user?.email?.split('@')[0] ||
    activeProfile?.email?.split('@')[0] ||
    'Athlete';

  if (showIntroWelcome) {
    return (
      <div className={christmasActive ? 'christmas-theme' : ''}>
        {christmasActive && <ChristmasSnowfall />}
        {christmasActive && <ChristmasBanner />}
        <WelcomeSplashAndHero
          isSignedIn={isSignedIn}
          athleteName={athleteName}
          siteStats={siteStats}
          onGetStarted={() => {
            setShowIntroWelcome(false);
            if (isSignedIn) {
              setViewMode('app');
            }
          }}
          onOpenLogin={() => {
            setShowIntroWelcome(false);
            setWelcomeDismissed(false);
          }}
        />
      </div>
    );
  }

  if (!isSignedIn && !welcomeDismissed) {
    return (
      <div className={christmasActive ? 'christmas-theme' : ''}>
        {christmasActive && <ChristmasSnowfall />}
        {christmasActive && <ChristmasBanner />}
        <WelcomeAuthPage
          onAuthenticated={(newSession, profile, isNewSignup) => {
            setTelemetry(ZERO_TELEMETRY);
            setWorkouts([]);
            setAuthSession(newSession);
            if (profile) {
              setActiveProfile(profile);
            }
            if (isNewSignup) {
              incrementSignedUpUsersCount().then((stats) => setSiteStats(stats));
            }
            setWelcomeDismissed(true);
            setShowIntroWelcome(false);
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
          siteStats={siteStats}
        />
        {showGuideModal && <InstallAppModal onClose={() => setShowGuideModal(false)} />}
      </div>
    );
  }

  return (
    <div className={christmasActive ? 'christmas-theme' : ''}>
      {christmasActive && <ChristmasSnowfall />}
      {christmasActive && <ChristmasBanner />}
      {viewMode === 'app' && isSignedIn ? (
        <StrideDashboard
          athleteName={athleteName}
          timeGreeting={timeGreeting}
          telemetry={telemetry}
          workouts={workouts}
          session={session}
          onToggleSession={handleToggleLiveTracking}
          onChangeActivityMode={(mode) =>
            setSession((s) => ({
              ...s,
              activityMode: mode,
            }))
          }
          onUpdateSleepRecovery={({ sleepHours, hrvMs, restingHr }) =>
            setTelemetry((prev) => ({
              ...prev,
              sleepHours,
              hrvMs,
              restingHr,
            }))
          }
          onCompleteSession={handleCompleteSession}
          onOpenLogModal={() => setLogModalOpen(true)}
          onDownloadApp={triggerInstall}
          isAppInstalled={isInstalled}
          siteStats={siteStats}
          accessToken={authSession?.access_token || null}
          onSyncSignupCount={({ totalRegistrations, uniqueAthletes }) =>
            setSiteStats((prev) => ({
              ...prev,
              signups: totalRegistrations,
              uniqueAthletes,
              total: prev.visits + totalRegistrations,
            }))
          }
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
            siteStats={siteStats}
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

              <div className="container" style={{ paddingBottom: 48 }}>
                <FeedbackSection defaultName={isSignedIn ? athleteName : ''} />
              </div>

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
            incrementSignedUpUsersCount().then((stats) => setSiteStats(stats));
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

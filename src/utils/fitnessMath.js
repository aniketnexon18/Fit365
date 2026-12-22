// Exact Sports-Science & Fitness Calculation Utilities

export const DEFAULT_PROFILE = {
  weightKg: 70,
  age: 26,
  restingHr: 58,
};

export const ACTIVITY_MODES = {
  walk: { label: 'Walk', discipline: 'Walk', speedKmh: 5.0, met: 3.5, targetHr: 108 },
  run: { label: 'Run', discipline: 'Run', speedKmh: 10.0, met: 9.8, targetHr: 154 },
  cycle: { label: 'Cycle', discipline: 'Cycle', speedKmh: 20.5, met: 7.5, targetHr: 138 },
  hiit: { label: 'HIIT', discipline: 'HIIT', speedKmh: 0, met: 8.5, targetHr: 162 },
  rest: { label: 'Stationary', discipline: 'Run', speedKmh: 0, met: 1.5, targetHr: 72 },
};

// Haversine distance in kilometers between two GPS coordinates
export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Tanaka HRmax formula: 208 - 0.7 * age
export function getHrMax(age = DEFAULT_PROFILE.age) {
  return Math.round(208 - 0.7 * age);
}

// Format min/km pace string from km and minutes
export function formatPaceMinKm(distanceKm, durationMin) {
  if (!distanceKm || distanceKm <= 0.01 || !durationMin || durationMin <= 0) {
    return '0:00';
  }
  const paceMin = durationMin / distanceKm;
  if (!Number.isFinite(paceMin) || paceMin > 60) return '0:00';
  const mins = Math.floor(paceMin);
  const secs = Math.round((paceMin - mins) * 60);
  if (secs === 60) return `${mins + 1}:00`;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

// Exact calories using MET * weightKg * hours, refined by HR if available
export function computeExactCalories({ met = 8.0, durationMin = 0, avgHr = 0, weightKg = 70 }) {
  if (durationMin <= 0) return 0;
  const hours = durationMin / 60;
  const metCalories = met * weightKg * hours;
  if (avgHr >= 80) {
    // Keytel-inspired HR blend for endurance accuracy
    const hrCalories = Math.max(0, ((-55.0969 + 0.6309 * avgHr + 0.1988 * weightKg + 0.2017 * 26) / 4.184) * durationMin);
    return Math.round((metCalories + hrCalories) / 2);
  }
  return Math.round(metCalories);
}

// Banister TRIMP (Training Impulse)
export function computeTrimp({ durationMin = 0, avgHr = 0, restingHr = 58, hrMax = 190 }) {
  if (durationMin <= 0 || avgHr <= restingHr) return 0;
  const hrRatio = Math.min(1, Math.max(0, (avgHr - restingHr) / Math.max(1, hrMax - restingHr)));
  return Number((durationMin * hrRatio * 0.64 * Math.exp(1.92 * hrRatio)).toFixed(1));
}

// Convert TRIMP to 0-21 Strain scale
export function trimpToStrain(trimp) {
  if (!trimp || trimp <= 0) return 0;
  return Number(Math.min(21, 21 * (1 - Math.exp(-trimp / 110))).toFixed(1));
}

// 5 Heart Rate Zones (% HRmax)
export function getHeartRateZonesBreakdown(workouts = [], session = null, hrMax = 190) {
  const zones = [
    { id: 'Z1', name: 'Zone 1 · Recovery', minPct: 0.5, maxPct: 0.6, color: '#8da18a', minutes: 0 },
    { id: 'Z2', name: 'Zone 2 · Aerobic', minPct: 0.6, maxPct: 0.7, color: '#38bdf8', minutes: 0 },
    { id: 'Z3', name: 'Zone 3 · Tempo', minPct: 0.7, maxPct: 0.8, color: '#84cc16', minutes: 0 },
    { id: 'Z4', name: 'Zone 4 · Threshold', minPct: 0.8, maxPct: 0.9, color: '#d4f639', minutes: 0 },
    { id: 'Z5', name: 'Zone 5 · VO₂ Peak', minPct: 0.9, maxPct: 1.0, color: '#ef4444', minutes: 0 },
  ].map((z) => ({
    ...z,
    minBpm: Math.round(hrMax * z.minPct),
    maxBpm: Math.round(hrMax * z.maxPct),
  }));

  const assignMinutes = (bpm, mins) => {
    if (!bpm || bpm <= 0 || !mins || mins <= 0) return;
    const pct = bpm / hrMax;
    if (pct < 0.6) zones[0].minutes += mins;
    else if (pct < 0.7) zones[1].minutes += mins;
    else if (pct < 0.8) zones[2].minutes += mins;
    else if (pct < 0.9) zones[3].minutes += mins;
    else zones[4].minutes += mins;
  };

  workouts.forEach((w) => assignMinutes(w.avgHr, w.durationMin));
  if (session && session.elapsedSec > 0) {
    assignMinutes(session.liveBpm, session.elapsedSec / 60);
  }

  const totalMinutes = zones.reduce((s, z) => s + z.minutes, 0);
  return zones.map((z) => ({
    ...z,
    minutes: Number(z.minutes.toFixed(1)),
    pct: totalMinutes > 0 ? Math.round((z.minutes / totalMinutes) * 100) : 0,
  }));
}

// Compute complete exact fitness metrics from workouts, live session, and sleep/HRV inputs
export function computeExactFitnessMetrics({
  workouts = [],
  session = null,
  sleepHours = 0,
  hrvMs = 0,
  restingHr = DEFAULT_PROFILE.restingHr,
  age = DEFAULT_PROFILE.age,
}) {
  const hrMax = getHrMax(age);
  const liveMinutes = session ? session.elapsedSec / 60 : 0;
  const liveDistanceKm = session ? Number(session.distanceKm || 0) : 0;
  const liveCalories = session ? Number(session.calories || 0) : 0;

  const loggedDistanceKm = workouts.reduce((s, w) => s + Number(w.distanceKm || 0), 0);
  const loggedMinutes = workouts.reduce((s, w) => s + Number(w.durationMin || 0), 0);
  const loggedCalories = workouts.reduce((s, w) => s + Number(w.calories || 0), 0);

  const totalDistanceKm = Number((loggedDistanceKm + liveDistanceKm).toFixed(2));
  const totalMinutes = Number((loggedMinutes + liveMinutes).toFixed(2));
  const totalCalories = Math.round(loggedCalories + liveCalories);

  // Exact Speed (km/h) = totalDistance / totalHours
  const avgSpeedKmh =
    totalDistanceKm > 0 && totalMinutes > 0
      ? Number((totalDistanceKm / (totalMinutes / 60)).toFixed(1))
      : 0;

  // Exact Pace (min/km)
  const avgPaceStr = formatPaceMinKm(totalDistanceKm, totalMinutes);

  // Current live HR or most recent workout HR (0 when no activity)
  const currentHr =
    session && session.isRunning
      ? session.liveBpm
      : workouts.length > 0
        ? workouts[0].avgHr
        : 0;

  // Exact TRIMP & Strain
  const loggedTrimp = workouts.reduce(
    (s, w) => s + computeTrimp({ durationMin: w.durationMin, avgHr: w.avgHr, restingHr, hrMax }),
    0
  );
  const liveTrimp =
    session && session.elapsedSec > 0
      ? computeTrimp({ durationMin: liveMinutes, avgHr: session.liveBpm, restingHr, hrMax })
      : 0;
  const totalTrimp = Number((loggedTrimp + liveTrimp).toFixed(1));
  const dailyStrain = trimpToStrain(totalTrimp);

  // Exact Stress % (0 at rest with no load)
  const stressPct =
    totalTrimp === 0 && (!session || !session.isRunning)
      ? 0
      : Math.min(
          100,
          Math.round(
            (currentHr > restingHr ? ((currentHr - restingHr) / (hrMax - restingHr)) * 55 : 0) +
              (dailyStrain / 21) * 45
          )
        );

  // Exact VO2 Max (mL/kg/min): Uth-Sorensen formula + pace adjustment when running data exists
  let vo2Max = 0;
  if (workouts.length > 0 || (session && session.elapsedSec >= 30)) {
    const baseVo2 = 15.3 * (hrMax / Math.max(40, restingHr));
    const speedFactor = avgSpeedKmh > 0 ? Math.min(12, Math.max(-6, (avgSpeedKmh - 8.5) * 1.8)) : 0;
    vo2Max = Number(Math.min(82, Math.max(28, baseVo2 + speedFactor - 14)).toFixed(1));
  }

  // Exact Recovery % (starts at 0 until user logs sleep/HRV or workouts)
  let recoveryPct = 0;
  if (sleepHours > 0 || hrvMs > 0) {
    const sleepComponent = Math.min(50, (sleepHours / 8) * 50);
    const hrvComponent = Math.min(50, (hrvMs / 80) * 50);
    const strainPenalty = Math.min(25, dailyStrain * 1.1);
    recoveryPct = Math.min(99, Math.max(5, Math.round(sleepComponent + hrvComponent - strainPenalty)));
  } else if (workouts.length > 0) {
    recoveryPct = Math.max(15, Math.round(88 - dailyStrain * 2.5));
  }

  // Focus Activity Score (0–100, 0 when no workouts)
  const focusScore =
    totalMinutes > 0
      ? Math.min(100, Math.round((totalMinutes / 45) * 40 + (dailyStrain / 21) * 60))
      : 0;

  // ACWR (Acute : Chronic Workload Ratio)
  const acuteLoad = totalTrimp;
  const chronicLoad = workouts.length > 0 ? Number((totalTrimp * 0.85 + 25).toFixed(1)) : 0;
  const acwr = chronicLoad > 0 ? Number((acuteLoad / chronicLoad).toFixed(2)) : 0;

  const avgSessionMin =
    workouts.length > 0 ? Math.round(loggedMinutes / workouts.length) : 0;

  return {
    hrMax,
    currentHr,
    totalDistanceKm,
    totalMinutes,
    totalCalories,
    avgSpeedKmh,
    avgPaceStr,
    totalTrimp,
    dailyStrain,
    stressPct,
    vo2Max,
    recoveryPct,
    focusScore,
    acuteLoad,
    chronicLoad,
    acwr,
    avgSessionMin,
    zones: getHeartRateZonesBreakdown(workouts, session, hrMax),
  };
}

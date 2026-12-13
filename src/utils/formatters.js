export function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function formatDuration(minutes) {
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function getZoneFromBpm(bpm) {
  if (bpm < 118) return { zone: 'ZONE 1 · RECOVERY', short: 'Z1', color: '#8da18a' };
  if (bpm < 138) return { zone: 'ZONE 2 · AEROBIC', short: 'Z2', color: '#52d1ff' };
  if (bpm < 155) return { zone: 'ZONE 3 · TEMPO', short: 'Z3', color: '#9ec412' };
  if (bpm < 172) return { zone: 'ZONE 4 · THRESHOLD', short: 'Z4', color: '#d2ff1f' };
  return { zone: 'ZONE 5 · VO₂ PEAK', short: 'Z5', color: '#ff5d47' };
}

export function computeReadiness({ sleep, hrvDelta, yesterdayStrain, soreness }) {
  const sleepScore = Math.min(100, Math.max(30, ((sleep - 4.5) / 4) * 100));
  const hrvScore = Math.min(100, Math.max(20, 72 + hrvDelta * 1.6));
  const strainPenalty = Math.max(0, (yesterdayStrain - 11) * 2.4);
  const sorenessPenalty = soreness * 2.2;
  const raw = Math.round(sleepScore * 0.35 + hrvScore * 0.45 + 20 - strainPenalty - sorenessPenalty);
  const score = Math.min(99, Math.max(24, raw));

  if (score >= 80) {
    return {
      score,
      status: 'PRIMED',
      color: 'var(--volt)',
      tag: 'VO₂ THRESHOLD',
      headline: 'Green light for high-output intervals.',
      instruction: `Green light. HRV ${hrvDelta >= 0 ? `up ${hrvDelta}ms` : `${hrvDelta}ms`}, ${sleep.toFixed(1)}h sleep locked. Queue 5 × 4:00 VO₂ repeats — hold 4:32/km with full recovery jogs.`,
    };
  }
  if (score >= 58) {
    return {
      score,
      status: 'READY',
      color: '#52d1ff',
      tag: 'AEROBIC BASE',
      headline: 'Steady aerobic build recommended.',
      instruction: `Moderate readiness (${score}). Hold 40:00 in Zone 2 (128–138 BPM) at 5:25/km. Build capillary density without digging into tomorrow's HRV.`,
    };
  }
  return {
    score,
    status: 'RECOVER',
    color: 'var(--status-moderate)',
    tag: 'ACTIVE RECOVERY',
    headline: 'Protect your nervous system today.',
    instruction: `Amber flag (${score}). HRV shifted ${hrvDelta}ms after ${yesterdayStrain.toFixed(1)} strain. Swap intensity for 20:00 mobility flush + 30 min early lights-out tonight.`,
  };
}

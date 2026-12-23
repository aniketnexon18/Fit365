import { supabase } from '../lib/supabase';

const STATS_CACHE_KEY = 'fit365_site_stats_cache_v1';
const VISIT_SESSION_KEY = 'fit365_visit_counted_v1';
const BASE_VISITS = 18;
const BASE_SIGNUPS = 9;

function readCachedStats() {
  try {
    const raw = localStorage.getItem(STATS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const visits = Math.max(BASE_VISITS, Number(parsed?.visits) || BASE_VISITS);
      const signups = Math.max(BASE_SIGNUPS, Number(parsed?.signups) || BASE_SIGNUPS);
      return { visits, signups, total: visits + signups };
    }
  } catch {
    // Ignore storage errors
  }
  return { visits: BASE_VISITS, signups: BASE_SIGNUPS, total: BASE_VISITS + BASE_SIGNUPS };
}

function writeCachedStats(visits, signups) {
  const safeVisits = Math.max(BASE_VISITS, Number(visits) || BASE_VISITS);
  const safeSignups = Math.max(BASE_SIGNUPS, Number(signups) || BASE_SIGNUPS);
  const next = { visits: safeVisits, signups: safeSignups, total: safeVisits + safeSignups };
  try {
    localStorage.setItem(STATS_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

async function fetchAbacus(key, action = 'get', base = 0) {
  try {
    const res = await fetch(
      `https://abacus.jasoncameron.dev/${action}/fit365-psi-vercel-app/${key}?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.value === 'number') return base + data.value;
    }
  } catch {
    // Ignore network errors
  }
  return 0;
}

async function fetchCounterApi(key, suffix = '', base = 0) {
  try {
    const res = await fetch(
      `https://api.counterapi.dev/v1/fit365-psi-vercel-app/${key}${suffix}?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      const val = Number(data?.count ?? data?.value ?? 0);
      if (Number.isFinite(val)) return base + val;
    }
  } catch {
    // Ignore network errors
  }
  return 0;
}

export async function getSiteStats() {
  const cached = readCachedStats();
  let bestVisits = cached.visits;
  let bestSignups = cached.signups;

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        bestSignups = Math.max(bestSignups, data);
      }
    } catch {
      // RPC may not be installed yet
    }
  }

  const [abacusVisits, counterVisits, abacusSignups, counterSignups] = await Promise.all([
    fetchAbacus('visits_v1', 'get', BASE_VISITS),
    fetchCounterApi('visits_v1', '', BASE_VISITS),
    fetchAbacus('signups_v3', 'get', BASE_SIGNUPS),
    fetchCounterApi('signups_v3', '', BASE_SIGNUPS),
  ]);

  bestVisits = Math.max(bestVisits, abacusVisits, counterVisits);
  bestSignups = Math.max(bestSignups, abacusSignups, counterSignups);

  return writeCachedStats(bestVisits, bestSignups);
}

export async function recordSiteVisit() {
  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem(VISIT_SESSION_KEY) === '1';
  } catch {
    // Ignore storage errors
  }

  if (alreadyCounted) {
    return getSiteStats();
  }

  try {
    sessionStorage.setItem(VISIT_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors
  }

  const cached = readCachedStats();
  let bestVisits = cached.visits + 1;
  writeCachedStats(bestVisits, cached.signups);

  const [abacusVisits, counterVisits] = await Promise.all([
    fetchAbacus('visits_v1', 'hit', BASE_VISITS),
    fetchCounterApi('visits_v1', '/up', BASE_VISITS),
  ]);

  bestVisits = Math.max(bestVisits, abacusVisits, counterVisits);
  const current = await getSiteStats();
  return writeCachedStats(Math.max(bestVisits, current.visits), current.signups);
}

export async function incrementSignedUpUsersCount() {
  const cached = readCachedStats();
  let nextSignups = cached.signups + 1;
  writeCachedStats(cached.visits, nextSignups);

  const [abacusSignups, counterSignups] = await Promise.all([
    fetchAbacus('signups_v3', 'hit', BASE_SIGNUPS),
    fetchCounterApi('signups_v3', '/up', BASE_SIGNUPS),
  ]);
  nextSignups = Math.max(nextSignups, abacusSignups, counterSignups);

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        nextSignups = Math.max(nextSignups, data);
      }
    } catch {
      // Ignore
    }
  }

  return writeCachedStats(cached.visits, nextSignups);
}

export function subscribeToSiteStats(onUpdate) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('fit365-site-stats')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'athlete_signups' },
      () => {
        getSiteStats().then(onUpdate);
      }
    )
    .subscribe();

  const pollId = setInterval(() => {
    getSiteStats().then(onUpdate);
  }, 10000);

  return () => {
    clearInterval(pollId);
    supabase.removeChannel(channel);
  };
}

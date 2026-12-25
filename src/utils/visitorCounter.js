import { supabase } from '../lib/supabase';

const STATS_CACHE_KEY = 'fit365_site_stats_cache_v2';
const VISIT_SESSION_KEY = 'fit365_visit_counted_v1';
const BASE_VISITS = 18;

function readCachedStats() {
  try {
    const raw = localStorage.getItem(STATS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const visits = Math.max(BASE_VISITS, Number(parsed?.visits) || BASE_VISITS);
      const signups = Math.max(0, Number(parsed?.signups) || 0);
      const uniqueAthletes = Math.max(0, Number(parsed?.uniqueAthletes) || 0);
      return { visits, signups, uniqueAthletes, total: visits + signups };
    }
  } catch {
    // Ignore storage errors
  }
  return { visits: BASE_VISITS, signups: 0, uniqueAthletes: 0, total: BASE_VISITS };
}

function writeCachedStats(visits, signups, uniqueAthletes = 0) {
  const safeVisits = Math.max(BASE_VISITS, Number(visits) || BASE_VISITS);
  const safeSignups = Math.max(0, Number(signups) || 0);
  const safeUnique = Math.max(0, Number(uniqueAthletes) || 0);
  const next = {
    visits: safeVisits,
    signups: safeSignups,
    uniqueAthletes: safeUnique,
    total: safeVisits + safeSignups,
  };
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
  let exactSignups = cached.signups;
  let exactUnique = cached.uniqueAthletes || 0;
  let gotSupabaseCount = false;

  // 1. Primary authoritative source: exact Total Registrations & Unique Athletes from Supabase
  if (supabase) {
    try {
      const { data: statsData, error: statsErr } = await supabase.rpc('get_registration_stats');
      if (!statsErr && statsData && typeof statsData.total_registrations === 'number') {
        exactSignups = statsData.total_registrations;
        exactUnique = Number(statsData.unique_athletes ?? 0);
        gotSupabaseCount = true;
      } else {
        const { data, error } = await supabase.rpc('get_signed_up_users_count');
        if (!error && typeof data === 'number' && data >= 0) {
          exactSignups = data;
          gotSupabaseCount = true;
        }
      }
    } catch {
      // RPC may not be installed yet
    }
  }

  const [abacusVisits, counterVisits] = await Promise.all([
    fetchAbacus('visits_v1', 'get', BASE_VISITS),
    fetchCounterApi('visits_v1', '', BASE_VISITS),
  ]);

  bestVisits = Math.max(bestVisits, abacusVisits, counterVisits);

  if (!gotSupabaseCount) {
    const [abacusSignups, counterSignups] = await Promise.all([
      fetchAbacus('signups_v3', 'get', 9),
      fetchCounterApi('signups_v3', '', 9),
    ]);
    exactSignups = Math.max(exactSignups, abacusSignups, counterSignups);
  }

  return writeCachedStats(bestVisits, exactSignups, exactUnique);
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

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        return writeCachedStats(cached.visits, data);
      }
    } catch {
      // Fall through
    }
  }

  const [abacusSignups, counterSignups] = await Promise.all([
    fetchAbacus('signups_v3', 'hit', 9),
    fetchCounterApi('signups_v3', '/up', 9),
  ]);
  nextSignups = Math.max(nextSignups, abacusSignups, counterSignups);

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

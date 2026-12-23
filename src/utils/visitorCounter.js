import { supabase } from '../lib/supabase';

const SIGNUP_COUNT_KEY = 'fit365_signup_count_cache_v3';
const BASE_SIGNUPS = 9;

function readCachedCount() {
  try {
    const raw = localStorage.getItem(SIGNUP_COUNT_KEY);
    if (raw) return Math.max(BASE_SIGNUPS, Number(raw) || BASE_SIGNUPS);
  } catch {
    // Ignore storage errors
  }
  return BASE_SIGNUPS;
}

function writeCachedCount(count) {
  try {
    localStorage.setItem(SIGNUP_COUNT_KEY, String(count));
  } catch {
    // Ignore storage errors
  }
}

async function fetchAbacus(action) {
  try {
    const res = await fetch(
      `https://abacus.jasoncameron.dev/${action}/fit365-psi-vercel-app/signups_v3?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.value === 'number') {
        return BASE_SIGNUPS + data.value;
      }
    }
  } catch {
    // Ignore network errors
  }
  return 0;
}

async function fetchCounterApi(suffix = '') {
  try {
    const res = await fetch(
      `https://api.counterapi.dev/v1/fit365-psi-vercel-app/signups_v3${suffix}?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      const val = Number(data?.count ?? data?.value ?? 0);
      if (Number.isFinite(val)) return BASE_SIGNUPS + val;
    }
  } catch {
    // Ignore network errors
  }
  return 0;
}

export async function getSignedUpUsersCount() {
  let bestCount = readCachedCount();

  // 1. Primary: Exact signed-up user count from Supabase RPC
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        bestCount = Math.max(bestCount, data);
      }
    } catch {
      // RPC may not be installed yet
    }
  }

  // 2. Shared global counters (works across all devices even before RPC is installed)
  const [abacusCount, counterCount] = await Promise.all([
    fetchAbacus('get'),
    fetchCounterApi(''),
  ]);
  bestCount = Math.max(bestCount, abacusCount, counterCount);

  writeCachedCount(bestCount);
  return bestCount;
}

export async function incrementSignedUpUsersCount() {
  let nextCount = readCachedCount() + 1;
  writeCachedCount(nextCount);

  const [abacusCount, counterCount] = await Promise.all([
    fetchAbacus('hit'),
    fetchCounterApi('/up'),
  ]);
  nextCount = Math.max(nextCount, abacusCount, counterCount);

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        nextCount = Math.max(nextCount, data);
      }
    } catch {
      // Ignore
    }
  }

  writeCachedCount(nextCount);
  return nextCount;
}

export function subscribeToSignupCount(onUpdate) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel('fit365-signup-count')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'athlete_signups' },
      () => {
        getSignedUpUsersCount().then(onUpdate);
      }
    )
    .subscribe();

  const pollId = setInterval(() => {
    getSignedUpUsersCount().then(onUpdate);
  }, 10000);

  return () => {
    clearInterval(pollId);
    supabase.removeChannel(channel);
  };
}

import { supabase } from '../lib/supabase';

const SIGNUP_COUNT_KEY = 'fit365_signup_count_cache_v2';
const BASE_SIGNUPS = 9; // Current confirmed signed-up users across all devices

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

export async function getSignedUpUsersCount() {
  let bestCount = readCachedCount();

  // 1. Query exact signed-up user count from Supabase RPC (auth.users + athlete_signups)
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

  // 2. Query shared counter with cache-busting so mobile browsers never show stale counts
  try {
    const res = await fetch(
      `https://api.counterapi.dev/v1/fit365-psi-vercel-app/signups_v3?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      const apiTotal = BASE_SIGNUPS + Number(data?.count || data?.value || 0);
      bestCount = Math.max(bestCount, apiTotal);
    }
  } catch {
    // Ignore network errors
  }

  writeCachedCount(bestCount);
  return bestCount;
}

export async function incrementSignedUpUsersCount() {
  let nextCount = readCachedCount() + 1;

  // Increment shared counter 1-by-1 with no-store so all devices see it immediately
  try {
    const res = await fetch(
      `https://api.counterapi.dev/v1/fit365-psi-vercel-app/signups_v3/up?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      const apiTotal = BASE_SIGNUPS + Number(data?.count || data?.value || 0);
      nextCount = Math.max(nextCount, apiTotal);
    }
  } catch {
    // Ignore network errors
  }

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

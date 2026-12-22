import { supabase } from '../lib/supabase';

const SIGNUP_COUNT_KEY = 'fit365_signup_count_cache';
const BASE_SIGNUPS = 3;

export async function getSignedUpUsersCount() {
  let cached = BASE_SIGNUPS;
  try {
    const raw = localStorage.getItem(SIGNUP_COUNT_KEY);
    if (raw) cached = Math.max(BASE_SIGNUPS, Number(raw) || BASE_SIGNUPS);
  } catch {
    // Ignore storage errors
  }

  // 1. Primary: Query exact signed-up user count directly from Supabase RPC
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        const count = Math.max(1, data);
        try {
          localStorage.setItem(SIGNUP_COUNT_KEY, String(count));
        } catch {
          // Ignore storage errors
        }
        return count;
      }
    } catch {
      // Fall through if RPC is not yet created
    }
  }

  // 2. Fallback: Public counter if Supabase RPC has not been applied yet
  try {
    const res = await fetch('https://api.counterapi.dev/v1/fit365-psi-vercel-app/signups');
    if (res.ok) {
      const data = await res.json();
      const count = Math.max(BASE_SIGNUPS, Number(data?.count || data?.value || 0) + BASE_SIGNUPS);
      try {
        localStorage.setItem(SIGNUP_COUNT_KEY, String(count));
      } catch {
        // Ignore storage errors
      }
      return count;
    }
  } catch {
    // Ignore network errors
  }

  return cached;
}

export async function incrementSignedUpUsersCount() {
  // Refresh directly from Supabase first
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('get_signed_up_users_count');
      if (!error && typeof data === 'number' && data >= 0) {
        const count = Math.max(1, data);
        try {
          localStorage.setItem(SIGNUP_COUNT_KEY, String(count));
        } catch {
          // Ignore storage errors
        }
        return count;
      }
    } catch {
      // Fall through
    }
  }

  try {
    const res = await fetch('https://api.counterapi.dev/v1/fit365-psi-vercel-app/signups/up');
    if (res.ok) {
      const data = await res.json();
      const count = Math.max(BASE_SIGNUPS, Number(data?.count || data?.value || 0) + BASE_SIGNUPS);
      try {
        localStorage.setItem(SIGNUP_COUNT_KEY, String(count));
      } catch {
        // Ignore storage errors
      }
      return count;
    }
  } catch {
    // Ignore network errors
  }

  return getSignedUpUsersCount();
}

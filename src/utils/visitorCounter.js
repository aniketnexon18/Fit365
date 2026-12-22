const SIGNUP_COUNT_KEY = 'fit365_signup_count_cache';
const BASE_SIGNUPS = 3; // Seeded with existing registered users in Supabase

export async function getSignedUpUsersCount() {
  let cached = BASE_SIGNUPS;
  try {
    const raw = localStorage.getItem(SIGNUP_COUNT_KEY);
    if (raw) cached = Math.max(BASE_SIGNUPS, Number(raw) || BASE_SIGNUPS);
  } catch {
    // Ignore storage errors
  }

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
    // Fallback to cached count if offline
  }

  return cached;
}

export async function incrementSignedUpUsersCount() {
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

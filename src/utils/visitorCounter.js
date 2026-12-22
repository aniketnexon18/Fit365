const VISITOR_COUNT_KEY = 'fit365_visitor_count_cache';
const VISITED_SESSION_KEY = 'fit365_session_counted';

export async function trackAndGetVisitorCount() {
  let cached = 1;
  try {
    const raw = localStorage.getItem(VISITOR_COUNT_KEY);
    if (raw) cached = Math.max(1, Number(raw) || 1);
  } catch {
    // Ignore storage errors
  }

  try {
    const alreadyCounted = sessionStorage.getItem(VISITED_SESSION_KEY) === '1';
    const endpoint = alreadyCounted
      ? 'https://api.counterapi.dev/v1/fit365-psi-vercel-app/visits'
      : 'https://api.counterapi.dev/v1/fit365-psi-vercel-app/visits/up';

    const res = await fetch(endpoint);
    if (res.ok) {
      const data = await res.json();
      const count = Number(data?.count || data?.value || cached);
      if (Number.isFinite(count) && count > 0) {
        try {
          sessionStorage.setItem(VISITED_SESSION_KEY, '1');
          localStorage.setItem(VISITOR_COUNT_KEY, String(count));
        } catch {
          // Ignore storage errors
        }
        return count;
      }
    }
  } catch {
    // Fallback to cached count if offline
  }

  return cached;
}

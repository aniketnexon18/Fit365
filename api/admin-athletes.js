import { createClient } from '@supabase/supabase-js';

function getAdminEmails() {
  const raw = process.env.ADMIN_EMAILS || 'aniketnexon18@gmail.com';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({
      error: 'Server configuration error: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.',
    });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // 1. Verify the caller's JWT with Supabase Auth
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }

  const caller = userData.user;
  const callerEmail = (caller.email || '').toLowerCase();
  const isAdminRole = caller.app_metadata?.role === 'admin';
  const isAllowedAdminEmail = getAdminEmails().includes(callerEmail);

  if (!isAdminRole && !isAllowedAdminEmail) {
    return res.status(403).json({ error: 'Forbidden: Administrator access required.' });
  }

  // 2. Parse pagination & search parameters
  const page = Math.max(1, parseInt(req.query?.page || '1', 10) || 1);
  const rawPageSize = parseInt(req.query?.pageSize || '10', 10) || 10;
  const pageSize = Math.min(100, Math.max(1, rawPageSize));
  const search = String(req.query?.search || '').trim();

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // 3. Query total unfiltered signup count, unique emails, and filtered paginated records
  const [{ count: totalDatabaseCount, error: totalErr }, allEmailsRes, filteredRes] = await Promise.all([
    supabaseAdmin
      .from('athlete_signups')
      .select('id', { count: 'exact', head: true }),
    supabaseAdmin
      .from('athlete_signups')
      .select('email')
      .range(0, 9999),
    (() => {
      let query = supabaseAdmin
        .from('athlete_signups')
        .select(
          'id, full_name, email, phone, primary_wearable, primary_target, source, user_id, created_at',
          { count: 'exact' }
        )
        .order('created_at', { ascending: false });

      if (search) {
        const sanitized = search.replace(/[%_,]/g, '');
        if (sanitized) {
          query = query.or(`full_name.ilike.%${sanitized}%,email.ilike.%${sanitized}%`);
        }
      }

      return query.range(from, to);
    })(),
  ]);

  if (totalErr || allEmailsRes.error || filteredRes.error) {
    return res.status(500).json({
      error:
        filteredRes.error?.message ||
        allEmailsRes.error?.message ||
        totalErr?.message ||
        'Failed to load athlete signups.',
    });
  }

  const uniqueEmails = new Set(
    (allEmailsRes.data || [])
      .map((row) => String(row.email || '').trim().toLowerCase())
      .filter(Boolean)
  );

  const filteredCount = filteredRes.count ?? 0;
  const totalRegistrations = totalDatabaseCount ?? filteredCount;
  const uniqueAthletes = uniqueEmails.size;
  const totalPages = Math.max(1, Math.ceil(filteredCount / pageSize));

  return res.status(200).json({
    athletes: filteredRes.data || [],
    totalCount: totalRegistrations,
    totalRegistrations,
    uniqueAthletes,
    filteredCount,
    page,
    pageSize,
    totalPages,
  });
}

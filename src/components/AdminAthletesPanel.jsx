import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, RefreshCw, Search, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AdminAthletesPanel({ accessToken, onTotalCountSync }) {
  const [athletes, setAthletes] = useState([]);
  const [totalRegistrations, setTotalRegistrations] = useState(0);
  const [uniqueAthletes, setUniqueAthletes] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [accessState, setAccessState] = useState('idle'); // 'idle' | 'authorized' | 'unauthorized' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  // Debounce search input so typing doesn't spam the API
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(id);
  }, [searchInput]);

  const fetchAthletes = useCallback(async () => {
    if (!accessToken) {
      setAccessState('unauthorized');
      setAthletes([]);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (debouncedSearch) {
        params.set('search', debouncedSearch);
      }

      const res = await fetch(`/api/admin-athletes?${params.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      });

      const payload = await res.json().catch(() => ({}));

      if (res.status === 401 || res.status === 403) {
        setAccessState('unauthorized');
        setAthletes([]);
        setErrorMsg(payload?.error || 'Administrator access required.');
        return;
      }

      if (!res.ok) {
        setAccessState('error');
        setErrorMsg(payload?.error || 'Unable to load registered athletes.');
        return;
      }

      setAccessState('authorized');
      setAthletes(Array.isArray(payload.athletes) ? payload.athletes : []);
      const nextTotal = Number(payload.totalRegistrations ?? payload.totalCount ?? 0);
      const nextUnique = Number(payload.uniqueAthletes ?? 0);
      setTotalRegistrations(nextTotal);
      setUniqueAthletes(nextUnique);
      setFilteredCount(Number(payload.filteredCount ?? nextTotal));
      setTotalPages(Math.max(1, Number(payload.totalPages ?? 1)));

      if (onTotalCountSync && nextTotal > 0) {
        onTotalCountSync({ totalRegistrations: nextTotal, uniqueAthletes: nextUnique });
      }
    } catch {
      setAccessState('error');
      setErrorMsg('Network error loading registered athletes.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, page, pageSize, debouncedSearch, onTotalCountSync]);

  useEffect(() => {
    fetchAthletes();
  }, [fetchAthletes]);

  // Automatically refresh when new athletes register
  useEffect(() => {
    if (!supabase || accessState !== 'authorized') return undefined;

    const channel = supabase
      .channel('fit365-admin-athletes-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'athlete_signups' },
        () => {
          fetchAthletes();
        }
      )
      .subscribe();

    const pollId = setInterval(() => {
      fetchAthletes();
    }, 20000);

    return () => {
      clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [accessState, fetchAthletes]);

  if (accessState === 'unauthorized') {
    return (
      <section
        style={{
          marginTop: 18,
          background: '#ffffff',
          borderRadius: 20,
          padding: '16px 22px',
          boxShadow: '0 10px 28px rgba(17, 24, 17, 0.05)',
          border: '1px solid rgba(17, 20, 17, 0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#525b52' }}>
          <Lock size={15} color="#788278" />
          <span>
            <strong>Registered Athletes Directory:</strong> Protected for authorized administrators only.
          </span>
        </div>
      </section>
    );
  }

  const startRow = filteredCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(filteredCount, page * pageSize);

  return (
    <section
      id="admin-athletes"
      style={{
        marginTop: 18,
        background: '#ffffff',
        borderRadius: 20,
        padding: '20px 22px',
        boxShadow: '0 10px 28px rgba(17, 24, 17, 0.05)',
        border: '1px solid rgba(17, 20, 17, 0.07)',
      }}
    >
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Users size={18} color="#111411" />
          <strong style={{ fontSize: 15.5, color: '#111411' }}>
            Registered Athletes
          </strong>
          <span
            style={{
              background: '#d4f639',
              color: '#111411',
              fontSize: 12,
              fontWeight: 700,
              padding: '4px 11px',
              borderRadius: 999,
            }}
          >
            {totalRegistrations} Total Registrations
          </span>
          <span
            style={{
              background: '#f1f4ee',
              border: '1px solid rgba(17, 20, 17, 0.12)',
              color: '#111411',
              fontSize: 12,
              fontWeight: 600,
              padding: '4px 11px',
              borderRadius: 999,
            }}
          >
            {uniqueAthletes} Unique Athletes
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              color="#788278"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="search"
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              style={{
                padding: '7px 12px 7px 32px',
                borderRadius: 999,
                border: '1px solid rgba(17, 20, 17, 0.14)',
                background: '#f6f8f4',
                color: '#111411',
                fontSize: 12.5,
                minWidth: 210,
              }}
            />
          </div>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Rows per page"
            style={{
              padding: '7px 11px',
              borderRadius: 999,
              border: '1px solid rgba(17, 20, 17, 0.14)',
              background: '#f6f8f4',
              color: '#111411',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>

          <button
            type="button"
            onClick={fetchAthletes}
            disabled={loading}
            style={{
              border: '1px solid rgba(17, 20, 17, 0.14)',
              borderRadius: 999,
              padding: '7px 12px',
              background: '#ffffff',
              color: '#111411',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <RefreshCw size={12} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {errorMsg && accessState === 'error' && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            background: '#fff3f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: 13,
            marginBottom: 14,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Athletes Table */}
      <div style={{ overflowX: 'auto' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 13,
            textAlign: 'left',
          }}
        >
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(17, 20, 17, 0.1)', color: '#525b52', fontSize: 11.5 }}>
              <th style={{ padding: '10px 10px' }}>Full Name</th>
              <th style={{ padding: '10px 10px' }}>Email</th>
              <th style={{ padding: '10px 10px' }}>Phone</th>
              <th style={{ padding: '10px 10px' }}>Primary Wearable</th>
              <th style={{ padding: '10px 10px' }}>Fitness Target</th>
              <th style={{ padding: '10px 10px' }}>Registered</th>
            </tr>
          </thead>
          <tbody>
            {athletes.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '20px 10px', textAlign: 'center', color: '#788278' }}>
                  {loading
                    ? 'Loading registered athletes...'
                    : debouncedSearch
                      ? `No athletes matched "${debouncedSearch}".`
                      : 'No athlete signups found.'}
                </td>
              </tr>
            ) : (
              athletes.map((a) => (
                <tr
                  key={a.id}
                  style={{
                    borderBottom: '1px solid rgba(17, 20, 17, 0.06)',
                  }}
                >
                  <td style={{ padding: '11px 10px', fontWeight: 600, color: '#111411' }}>
                    {a.full_name || '—'}
                  </td>
                  <td style={{ padding: '11px 10px', color: '#525b52' }}>
                    {a.email || '—'}
                  </td>
                  <td style={{ padding: '11px 10px', color: '#525b52' }}>
                    {a.phone || '—'}
                  </td>
                  <td style={{ padding: '11px 10px', color: '#525b52' }}>
                    {a.primary_wearable || '—'}
                  </td>
                  <td style={{ padding: '11px 10px', color: '#525b52' }}>
                    {a.primary_target || '—'}
                  </td>
                  <td style={{ padding: '11px 10px', color: '#788278', whiteSpace: 'nowrap' }}>
                    {a.created_at ? new Date(a.created_at).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          marginTop: 14,
          paddingTop: 12,
          borderTop: '1px solid rgba(17, 20, 17, 0.07)',
          fontSize: 12,
          color: '#525b52',
        }}
      >
        <span>
          Showing <strong>{startRow}–{endRow}</strong> of <strong>{filteredCount}</strong>
          {debouncedSearch ? ` (filtered from ${totalRegistrations} total)` : ' registrations'}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            style={{
              border: '1px solid rgba(17, 20, 17, 0.14)',
              borderRadius: 999,
              padding: '5px 11px',
              background: page <= 1 ? '#f6f8f4' : '#ffffff',
              color: '#111411',
              fontSize: 12,
              fontWeight: 600,
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <ChevronLeft size={13} />
            Prev
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => setPage(pageNum)}
              style={{
                border: '1px solid rgba(17, 20, 17, 0.14)',
                borderRadius: 999,
                minWidth: 30,
                height: 30,
                background: page === pageNum ? '#d4f639' : '#ffffff',
                color: '#111411',
                fontSize: 12,
                fontWeight: page === pageNum ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {pageNum}
            </button>
          ))}

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            style={{
              border: '1px solid rgba(17, 20, 17, 0.14)',
              borderRadius: 999,
              padding: '5px 11px',
              background: page >= totalPages ? '#f6f8f4' : '#ffffff',
              color: '#111411',
              fontSize: 12,
              fontWeight: 600,
              cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            Next
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </section>
  );
}

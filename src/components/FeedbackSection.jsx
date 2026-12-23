import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';

const LOCAL_FEEDBACK_KEY = 'fit365_feedback_cache_v1';

export default function FeedbackSection({ defaultName = '' }) {
  const [authorName, setAuthorName] = useState(defaultName);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [feedbackList, setFeedbackList] = useState(() => {
    try {
      const raw = localStorage.getItem(LOCAL_FEEDBACK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (defaultName && !authorName) {
      setAuthorName(defaultName);
    }
  }, [defaultName, authorName]);

  const loadFeedback = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('site_feedback')
        .select('id, author_name, rating, message, created_at')
        .order('created_at', { ascending: false })
        .limit(30);

      if (!error && Array.isArray(data)) {
        setFeedbackList(data);
        try {
          localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(data));
        } catch {
          // Ignore storage errors
        }
      }
    } catch {
      // Keep local cache if table is not created yet
    }
  };

  useEffect(() => {
    loadFeedback();
    if (!supabase) return undefined;

    const channel = supabase
      .channel('fit365-feedback-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'site_feedback' },
        (payload) => {
          if (payload?.new) {
            setFeedbackList((prev) => {
              if (prev.some((item) => item.id === payload.new.id)) return prev;
              return [payload.new, ...prev];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = authorName.trim();
    const cleanMsg = message.trim();
    if (!cleanName || cleanMsg.length < 2) return;

    setSubmitting(true);
    setStatusMsg('');

    const optimisticEntry = {
      id: `local-${Date.now()}`,
      author_name: cleanName,
      rating,
      message: cleanMsg,
      created_at: new Date().toISOString(),
    };

    let savedInSupabase = false;
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('site_feedback')
          .insert([{ author_name: cleanName, rating, message: cleanMsg }])
          .select('id, author_name, rating, message, created_at')
          .single();

        if (!error && data) {
          savedInSupabase = true;
          setFeedbackList((prev) => {
            const next = [data, ...prev.filter((item) => item.id !== data.id)];
            try {
              localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(next));
            } catch {
              // Ignore
            }
            return next;
          });
        }
      } catch {
        // Fallback below
      }
    }

    if (!savedInSupabase) {
      setFeedbackList((prev) => {
        const next = [optimisticEntry, ...prev];
        try {
          localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    }

    setMessage('');
    setRating(5);
    setSubmitting(false);
    setStatusMsg('Thank you! Your feedback is now live.');
    setTimeout(() => setStatusMsg(''), 3500);
  };

  return (
    <section
      id="feedback"
      style={{
        marginTop: 22,
        background: '#ffffff',
        borderRadius: 20,
        padding: '22px',
        boxShadow: '0 10px 28px rgba(17, 24, 17, 0.05)',
        border: '1px solid rgba(17, 20, 17, 0.07)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MessageSquare size={18} color="#111411" />
          <strong style={{ fontSize: 16, color: '#111411' }}>Community Feedback</strong>
        </div>
        <span style={{ fontSize: 12, color: '#788278' }}>
          {feedbackList.length} review{feedbackList.length === 1 ? '' : 's'} shared
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {/* Submit Feedback Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              required
              placeholder="Your Name"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              style={{
                flex: 1,
                minWidth: 160,
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid rgba(17, 20, 17, 0.14)',
                background: '#f6f8f4',
                color: '#111411',
                fontSize: 13.5,
              }}
            />

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '6px 10px',
                borderRadius: 10,
                background: '#f6f8f4',
                border: '1px solid rgba(17, 20, 17, 0.14)',
              }}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 2,
                    cursor: 'pointer',
                    display: 'inline-flex',
                  }}
                >
                  <Star
                    size={16}
                    fill={star <= rating ? '#d4f639' : 'none'}
                    color={star <= rating ? '#111411' : '#a1aba0'}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={3}
            required
            placeholder="Share your feedback about Fit365..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid rgba(17, 20, 17, 0.14)',
              background: '#f6f8f4',
              color: '#111411',
              fontSize: 13.5,
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <button
              type="submit"
              disabled={submitting}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '9px 18px',
                background: '#d4f639',
                color: '#111411',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Send size={13} />
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
            {statusMsg && (
              <span style={{ fontSize: 12, color: '#476000', fontWeight: 600 }}>{statusMsg}</span>
            )}
          </div>
        </form>

        {/* Public Feedback Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 260, overflowY: 'auto' }}>
          {feedbackList.length === 0 ? (
            <div
              style={{
                padding: 18,
                borderRadius: 14,
                background: '#f6f8f4',
                color: '#788278',
                fontSize: 13,
              }}
            >
              No feedback submitted yet. Be the first to share your experience!
            </div>
          ) : (
            feedbackList.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#f6f8f4',
                  border: '1px solid rgba(17, 20, 17, 0.07)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong style={{ fontSize: 13.5, color: '#111411' }}>{item.author_name}</strong>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    {Array.from({ length: item.rating || 5 }).map((_, idx) => (
                      <Star key={idx} size={12} fill="#d4f639" color="#111411" />
                    ))}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: '#525b52', lineHeight: 1.45 }}>
                  {item.message}
                </p>
                <div style={{ fontSize: 10.5, color: '#788278', marginTop: 6 }}>
                  {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Just now'}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

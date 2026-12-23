import React, { useState } from 'react';
import { Menu, X, Activity, Download, Users } from 'lucide-react';
import { VoltBolt } from './ui/VoltVisuals';
import './Navbar.css';

const NAV_ITEMS = [
  { id: 'widgets', label: 'WIDGETS' },
  { id: 'coach', label: 'COACH' },
  { id: 'how-it-works', label: 'HOW IT WORKS' },
];

export default function Navbar({
  viewMode,
  onSwitchView,
  onNavigateSection,
  onOpenGetFit365,
  onDownloadApp,
  isAppInstalled,
  siteStats = { visits: 18, signups: 9, total: 27 },
  onOpenAuth,
  onSignOut,
  user,
  isSessionRunning,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (id) => {
    setMenuOpen(false);
    if (viewMode !== 'landing') {
      onSwitchView('landing');
      setTimeout(() => {
        onNavigateSection(id);
      }, 60);
    } else {
      onNavigateSection(id);
    }
  };

  return (
    <>
      <header className="voltra-nav">
        <div className="container voltra-nav-inner">
          <button
            type="button"
            className="voltra-brand"
            onClick={() => {
              setMenuOpen(false);
              onSwitchView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <img
              src="/fit365-logo.jpg"
              alt="Fit365"
              style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover' }}
            />
            <span>FIT365</span>
          </button>

          <nav className="voltra-nav-links" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="voltra-nav-link"
                onClick={() => handleNavClick(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="voltra-nav-actions">
            <span
              title="Total Website Visits + Signed-Up Users"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 11px',
                borderRadius: 999,
                background: 'rgba(17,20,17,0.06)',
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--text-primary)',
              }}
            >
              <Users size={13} />
              {siteStats.total} ({siteStats.visits} Visits · {siteStats.signups} Signed Up)
            </span>
            <button
              type="button"
              className="mode-switch-pill"
              onClick={() => onSwitchView(viewMode === 'app' ? 'landing' : 'app')}
            >
              {isSessionRunning ? <span className="live-dot" /> : <Activity size={13} />}
              <span>{viewMode === 'app' ? 'OVERVIEW SITE' : 'LIVE TRACKER'}</span>
            </button>

            {user ? (
              <button
                type="button"
                className="btn-ghost btn-volt-sm nav-desktop-only"
                onClick={onSignOut}
                title={user.email}
              >
                SIGN OUT
              </button>
            ) : (
              <button
                type="button"
                className="btn-ghost btn-volt-sm nav-desktop-only"
                onClick={onOpenAuth}
              >
                SIGN IN
              </button>
            )}

            {!isAppInstalled && onDownloadApp && (
              <button
                type="button"
                className="btn-ghost btn-volt-sm nav-desktop-only"
                onClick={onDownloadApp}
              >
                <Download size={13} />
                DOWNLOAD APP
              </button>
            )}

            <button
              type="button"
              className="btn-volt btn-volt-sm nav-desktop-only"
              onClick={onOpenGetFit365}
            >
              GET FIT365
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="voltra-nav-link"
            style={{ textAlign: 'left', padding: '10px 4px', fontSize: 13 }}
            onClick={() => handleNavClick(item.id)}
          >
            {item.label}
          </button>
        ))}
        <div style={{ display: 'flex', gap: 10, paddingTop: 10 }}>
          <button
            type="button"
            className="btn-volt"
            style={{ flex: 1 }}
            onClick={() => {
              setMenuOpen(false);
              onOpenGetFit365();
            }}
          >
            GET FIT365
          </button>
          {!isAppInstalled && onDownloadApp && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setMenuOpen(false);
                onDownloadApp();
              }}
            >
              <Download size={14} />
              APP
            </button>
          )}
        </div>
      </div>
    </>
  );
}

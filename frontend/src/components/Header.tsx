'use client';

import React, { useState, useEffect } from 'react';
import { HealthResponse } from '@/types';
import { Menu, X, SlidersHorizontal } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isConnected: boolean;
  backendInfo: HealthResponse | null;
  onOpenConfig: () => void;
}

const NAV_ITEMS = [
  { id: 'inspector', label: 'Console' },
  { id: 'evaluation', label: 'Evaluation' },
  { id: 'ablation', label: 'Ablation' },
  { id: 'graph', label: 'Knowledge' },
];

export default function Header({
  activeTab,
  setActiveTab,
  isConnected,
  backendInfo,
  onOpenConfig,
}: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleSelectTab = (id: string) => {
    setActiveTab(id);
    setDrawerOpen(false);
  };

  return (
    <>
      <div className="nav-float-wrap">
        <header className="nav-float">
          <a
            href="#main-content"
            className="nav-brand title-4"
            onClick={(e) => {
              e.preventDefault();
              handleSelectTab('inspector');
            }}
          >
            <span
              className="mono caption-4"
              style={{
                width: 26,
                height: 26,
                borderRadius: 'var(--r-sm)',
                background: 'var(--accent)',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              5
            </span>
            <span>5in1 Hotel Agent</span>
          </a>

          <nav className="nav-links" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-pill-btn ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelectTab(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="nav-desktop-action">
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 36, padding: '4px 12px', fontSize: 13 }}
              onClick={onOpenConfig}
              title={
                isConnected && backendInfo?.model_name
                  ? `Connected to ${backendInfo.model_name}`
                  : 'Configure live Colab tunnel URL'
              }
            >
              <span className={`dot ${isConnected ? 'online' : 'sandbox'}`} aria-hidden="true" />
              <span>{isConnected ? 'Live Colab' : 'Sandbox'}</span>
              <SlidersHorizontal size={14} strokeWidth={1.5} color="var(--text-muted)" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            className="nav-mobile-toggle"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            {drawerOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
          </button>
        </header>
      </div>

      {drawerOpen && (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div>
            <div className="section-head" style={{ marginBottom: 'var(--s-400)' }}>
              <span className="title-3">Menu</span>
              <button
                type="button"
                className="nav-mobile-toggle"
                style={{ display: 'inline-flex' }}
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-75)' }}>
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`mobile-drawer-link ${activeTab === item.id ? 'active' : ''}`}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  onClick={() => handleSelectTab(item.id)}
                >
                  <span>{item.label}</span>
                  {activeTab === item.id && <span className="dot accent" />}
                </button>
              ))}
            </nav>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%' }}
            onClick={() => {
              setDrawerOpen(false);
              onOpenConfig();
            }}
          >
            <span className={`dot ${isConnected ? 'online' : 'sandbox'}`} />
            <span>{isConnected ? 'Live Colab connected' : 'Configure Colab endpoint'}</span>
          </button>
        </div>
      )}
    </>
  );
}

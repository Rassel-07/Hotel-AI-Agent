'use client';

import React, { useState, useEffect } from 'react';
import { getBackendUrl, setBackendUrl, getEnvUrl, clearBackendUrlOverride, checkHealth } from '@/lib/api';
import { X } from 'lucide-react';

interface BackendConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnected: () => void;
}

export default function BackendConfigModal({ isOpen, onClose, onConnected }: BackendConfigModalProps) {
  const [url, setUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const envUrl = getEnvUrl();

  useEffect(() => {
    if (isOpen) {
      setUrl(getBackendUrl());
      setStatus(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleResetToEnv = () => {
    clearBackendUrlOverride();
    const active = getBackendUrl();
    setUrl(active);
    setStatus({
      success: true,
      message: envUrl ? `Reset to ${envUrl}` : 'Custom URL cleared. Sandbox mode is active.',
    });
    setTimeout(() => onConnected(), 350);
  };

  const handleTestAndSave = async () => {
    if (!url.trim()) return;
    setTesting(true);
    setStatus(null);

    const health = await checkHealth(url.trim());
    setTesting(false);

    if (health && (health.status === 'ok' || health.status === 'healthy' || health.model_loaded)) {
      setBackendUrl(url.trim(), envUrl.length > 0 && url.trim() !== envUrl);
      const modelLabel = health.model_name || 'Qwen3 8B';
      setStatus({
        success: true,
        message: `Connected to ${modelLabel}.`,
      });
      setTimeout(() => {
        onConnected();
        onClose();
      }, 700);
    } else {
      setStatus({
        success: false,
        message: 'Connection failed. Confirm your Colab FastAPI server and Cloudflare Tunnel are active, then try again.',
      });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="section-head" style={{ marginBottom: 'var(--s-100)' }}>
          <h2 id="modal-title" className="title-2">
            Colab inference endpoint
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-secondary"
            style={{ width: 40, minHeight: 40, padding: 0 }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <p className="body-6" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-200)' }}>
          Paste the Cloudflare Tunnel URL from your Google Colab backend. When no tunnel is active, the console runs recorded empirical traces.
        </p>

        <div style={{ marginBottom: 'var(--s-200)' }}>
          <label
            htmlFor="colab-url-input"
            className="caption-4"
            style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}
          >
            Tunnel URL
          </label>
          <input
            id="colab-url-input"
            type="url"
            className="text-input"
            style={{ width: '100%' }}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.trycloudflare.com"
          />
        </div>

        {status && (
          <div
            className="body-6"
            style={{
              padding: 'var(--s-100) var(--s-200)',
              borderRadius: 'var(--r-md)',
              marginBottom: 'var(--s-200)',
              background: status.success ? 'var(--positive-tint)' : 'var(--negative-tint)',
              color: status.success ? 'var(--positive)' : 'var(--negative)',
            }}
          >
            {status.message}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--s-75)', flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={handleResetToEnv}>
            {envUrl ? 'Reset to default' : 'Clear URL'}
          </button>

          <div style={{ display: 'flex', gap: 'var(--s-75)' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleTestAndSave}
              disabled={testing || !url.trim()}
            >
              <span>{testing ? 'Testing' : 'Test and save'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

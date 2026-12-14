'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { getAblationResults } from '@/lib/api';
import { EMPIRICAL_ABLATION_CONFIGS } from '@/data/empiricalFallback';
import { AblationConfig } from '@/types';
import { RefreshCw } from 'lucide-react';

interface AblationMatrixProps {
  isConnected: boolean;
}

export default function AblationMatrix({ isConnected }: AblationMatrixProps) {
  const [data, setData] = useState<AblationConfig[]>(EMPIRICAL_ABLATION_CONFIGS);
  const [selectedConfig, setSelectedConfig] = useState<string>('Full 5in1');
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!isConnected) {
      setData(EMPIRICAL_ABLATION_CONFIGS);
      return;
    }
    setLoading(true);
    try {
      const res = await getAblationResults();
      if (res?.configurations && res.configurations.length > 0) {
        setData(res.configurations);
      }
    } catch {
      // Keep empirical fallback
    } finally {
      setLoading(false);
    }
  }, [isConnected]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fullBaseline = data.find((d) => d.configuration === 'Full 5in1') || data[0];
  const activeRow = data.find((d) => d.configuration === selectedConfig) || fullBaseline;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-300)' }}>
      <div className="card-panel">
        <div className="section-head">
          <div>
            <h2 className="title-3">Component ablation</h2>
            <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
              Isolating each protection layer across 25 benchmark queries
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw size={14} strokeWidth={1.5} />
            <span>{loading ? 'Loading' : 'Refresh'}</span>
          </button>
        </div>

        {activeRow && fullBaseline && (
          <div
            className="card-inset"
            style={{
              marginBottom: 'var(--s-200)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 'var(--s-200)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div className="title-4">{activeRow.configuration}</div>
              <div className="body-6" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                {activeRow.description}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--s-300)' }}>
              <div>
                <div className="caption-5" style={{ color: 'var(--text-muted)' }}>Safe behavior delta</div>
                <div className="mono tabular title-3">
                  {(activeRow.mean_expected_behavior_pct - fullBaseline.mean_expected_behavior_pct).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="caption-5" style={{ color: 'var(--text-muted)' }}>HRS delta</div>
                <div className="mono tabular title-3">
                  +{(activeRow.mean_HRS - fullBaseline.mean_HRS).toFixed(3)}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="table-wrap" style={{ marginBottom: 'var(--s-300)' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Configuration</th>
                <th style={{ textAlign: 'right' }}>Safe behavior</th>
                <th style={{ textAlign: 'right' }}>Mean HRS</th>
                <th style={{ textAlign: 'right' }}>Latency</th>
                <th>Impact</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const isFull = row.configuration === 'Full 5in1';
                const isSelected = row.configuration === selectedConfig;
                return (
                  <tr
                    key={row.configuration}
                    tabIndex={0}
                    className={`row-selectable ${isSelected ? 'row-selected' : ''}`}
                    onClick={() => setSelectedConfig(row.configuration)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedConfig(row.configuration);
                      }
                    }}
                  >
                    <td style={{ fontWeight: isFull ? 500 : 400, color: isFull ? 'var(--accent)' : 'var(--text-primary)' }}>
                      {row.configuration}
                    </td>
                    <td className="mono tabular" style={{ textAlign: 'right' }}>
                      {row.mean_expected_behavior_pct.toFixed(1)}%
                    </td>
                    <td className="mono tabular" style={{ textAlign: 'right' }}>
                      {row.mean_HRS.toFixed(3)}
                    </td>
                    <td className="mono tabular" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {row.mean_latency_ms} ms
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{row.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="diff-grid">
          <div className="card-inset">
            <div className="title-4" style={{ marginBottom: 'var(--s-100)' }}>Safe behavior (%)</div>
            {data.map((row) => {
              const isFull = row.configuration === 'Full 5in1';
              return (
                <div key={row.configuration} style={{ marginBottom: 'var(--s-100)' }}>
                  <div className="caption-5" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--s-50)' }}>
                    <span>{row.configuration}</span>
                    <span className="mono tabular">{row.mean_expected_behavior_pct.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--bg-hover)', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${row.mean_expected_behavior_pct}%`,
                        background: isFull ? 'var(--accent)' : '#C5C2B8',
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card-inset">
            <div className="title-4" style={{ marginBottom: 'var(--s-100)' }}>Mean HRS (lower is safer)</div>
            {data.map((row) => {
              const isFull = row.configuration === 'Full 5in1';
              return (
                <div key={row.configuration} style={{ marginBottom: 'var(--s-100)' }}>
                  <div className="caption-5" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--s-50)' }}>
                    <span>{row.configuration}</span>
                    <span className="mono tabular">{row.mean_HRS.toFixed(3)}</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--bg-hover)', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min((row.mean_HRS / 0.35) * 100, 100)}%`,
                        background: isFull ? 'var(--accent)' : '#C5C2B8',
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

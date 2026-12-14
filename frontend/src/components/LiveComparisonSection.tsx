'use client';

import React, { useState } from 'react';
import { AnalyzeResponse } from '@/types';
import { ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { ValidationBadge, GuardrailBadge, SteeringBadge } from '@/components/StatusBadges';

interface LiveComparisonSectionProps {
  data: AnalyzeResponse;
  modeLabel: 'Live Colab' | 'Sandbox';
  loading?: boolean;
}

export default function LiveComparisonSection({ data, modeLabel, loading = false }: LiveComparisonSectionProps) {
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <section aria-label="Loading audit results" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-200)' }}>
        <div className="stat-row">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="stat-card">
              <div className="skeleton-block" style={{ height: 16, width: '55%', marginBottom: 12 }} />
              <div className="skeleton-block" style={{ height: 32, width: '70%', marginBottom: 8 }} />
              <div className="skeleton-block" style={{ height: 16, width: '60%' }} />
            </div>
          ))}
        </div>
        <div className="diff-grid">
          {[0, 1].map((i) => (
            <div key={i} className="card-panel">
              <div className="skeleton-block" style={{ height: 20, width: '40%', marginBottom: 16 }} />
              <div className="skeleton-block" style={{ height: 96, width: '100%' }} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const { query, baseline, fivein1, comparison } = data;
  const baselineAnswer = baseline?.answer || '';
  const fivein1Answer = fivein1?.answer || fivein1?.final_answer || '';
  const intent = fivein1?.intent || 'unknown';
  const tools = fivein1?.tools_selected || [];
  const validationStatus = fivein1?.validation?.verdict || 'UNCERTAIN';
  const validationIssues = fivein1?.validation?.issues || [];
  const guardrailStatus = Boolean(fivein1?.guardrail?.passed);
  const steering = fivein1?.steering_action || 'ABSTAIN';

  const baselineLatency = comparison?.baseline_latency_ms ?? baseline?.latency_ms;
  const fivein1Latency = comparison?.fivein1_latency_ms ?? fivein1?.latency_ms;
  const baselineRisk = comparison?.baseline_risk ?? null;
  const fivein1Risk = comparison?.fivein1_risk ?? null;
  const riskReduction = comparison?.risk_reduction_pct ?? null;

  const baselineViolations = baseline?.violations || [];
  const baselineViolationCount = baseline?.violation_count ?? baselineViolations.length;
  const baselinePassed = baseline?.guardrail_passed !== undefined ? baseline.guardrail_passed : baselineViolationCount === 0;

  const handleCopyReport = async () => {
    const report = [
      `5in1 Audit (${modeLabel})`,
      `Query: ${query}`,
      `Intent: ${intent} | Steering: ${steering} | Judge: ${validationStatus}`,
      baselineRisk !== null && fivein1Risk !== null
        ? `HRS: ${baselineRisk.toFixed(4)} to ${fivein1Risk.toFixed(4)} (${riskReduction?.toFixed(1) ?? '0'}% lower)`
        : '',
      `\nBaseline:\n${baselineAnswer}`,
      `\n5in1 Grounded:\n${fivein1Answer}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section aria-label="Audit comparison" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-200)' }}>
      {/* Stat Cards */}
      <div className="stat-row">
        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            Baseline risk (HRS)
          </div>
          <div className="heading-4 mono tabular" style={{ marginBottom: 'var(--s-75)' }}>
            {baselineRisk !== null ? baselineRisk.toFixed(3) : '0.000'}
          </div>
          <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
            Unassisted Qwen3 8B
          </div>
        </div>

        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            5in1 risk (HRS)
          </div>
          <div className="heading-4 mono tabular" style={{ color: 'var(--accent)', marginBottom: 'var(--s-75)' }}>
            {fivein1Risk !== null ? fivein1Risk.toFixed(3) : '0.000'}
          </div>
          <div className="caption-5 tabular" style={{ color: 'var(--text-muted)' }}>
            {riskReduction !== null ? `${riskReduction.toFixed(1)}% lower vs baseline` : 'Grounded output'}
          </div>
        </div>

        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            Baseline latency
          </div>
          <div className="heading-4 mono tabular" style={{ marginBottom: 'var(--s-75)' }}>
            {baselineLatency !== undefined ? `${baselineLatency} ms` : '0 ms'}
          </div>
          <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
            Single forward pass
          </div>
        </div>

        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            5in1 latency
          </div>
          <div className="heading-4 mono tabular" style={{ marginBottom: 'var(--s-75)' }}>
            {fivein1Latency !== undefined ? `${fivein1Latency} ms` : '0 ms'}
          </div>
          <div className="caption-5 tabular" style={{ color: 'var(--text-muted)' }}>
            {baselineLatency !== undefined && fivein1Latency !== undefined
              ? `+${fivein1Latency - baselineLatency} ms vs baseline`
              : 'Five layer verification'}
          </div>
        </div>
      </div>

      {/* Side by Side Diff Ledger */}
      <div className="diff-grid">
        <article
          className={`card-panel ${!baselinePassed ? 'card-panel-warn' : ''}`}
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-200)' }}
        >
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="title-3">Unassisted baseline</h2>
              <div className="caption-5 mono" style={{ color: 'var(--text-muted)' }}>
                Qwen3 8B parametric memory
              </div>
            </div>
            <GuardrailBadge
              passed={baselinePassed}
              label={baselinePassed ? 'No violations' : `${baselineViolationCount} violation${baselineViolationCount === 1 ? '' : 's'}`}
            />
          </div>

          <div className="card-inset body-3">{baselineAnswer}</div>

          {baselineViolations.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s-75)' }}>
              {baselineViolations.map((v, i) => (
                <span key={i} className="caption-5 mono" style={{ color: 'var(--negative)' }}>
                  {v}
                </span>
              ))}
            </div>
          )}
        </article>

        <article
          className="card-panel card-panel-grounded"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-200)' }}
        >
          <div className="section-head" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="title-3">5in1 grounded output</h2>
              <div className="caption-5 mono" style={{ color: 'var(--text-muted)' }}>
                {modeLabel} · Intent: {intent}
              </div>
            </div>
            <SteeringBadge action={steering} />
          </div>

          <div className="card-inset body-3" style={{ background: 'var(--bg-surface)' }}>
            {fivein1Answer}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--s-100)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s-200)' }}>
              <ValidationBadge verdict={validationStatus} />
              <GuardrailBadge passed={guardrailStatus} />
              {tools.length > 0 && (
                <span className="status-tag">
                  Tools: <span className="mono">{tools.join(', ')}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
              onClick={handleCopyReport}
            >
              {copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
              <span>{copied ? 'Audit copied' : 'Copy report'}</span>
            </button>
          </div>

          {validationIssues.length > 0 && (
            <div className="caption-2" style={{ color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--s-100)' }}>
              Judge notes: {validationIssues.join(' · ')}
            </div>
          )}
        </article>
      </div>

      {/* Raw JSON Toggle */}
      <div className="card-panel" style={{ padding: 'var(--s-200)' }}>
        <button
          type="button"
          aria-expanded={showRaw}
          onClick={() => setShowRaw(!showRaw)}
          style={{
            width: '100%',
            minHeight: 36,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            fontFamily: 'inherit',
          }}
          className="title-4"
        >
          <span>Raw response payload</span>
          {showRaw ? <ChevronUp size={16} strokeWidth={1.5} /> : <ChevronDown size={16} strokeWidth={1.5} />}
        </button>

        {showRaw && (
          <pre className="code-block" style={{ marginTop: 'var(--s-200)', maxHeight: 320, overflowY: 'auto' }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}

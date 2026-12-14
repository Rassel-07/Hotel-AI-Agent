'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { getEvaluationSummary, getCategoryResults } from '@/lib/api';
import {
  EMPIRICAL_EVALUATION_SUMMARY,
  EMPIRICAL_CATEGORY_SUMMARIES,
  EMPIRICAL_EVALUATION_ITEMS,
} from '@/data/empiricalFallback';
import { EvaluationSummary, CategorySummary, EvaluationItem } from '@/types';
import { RefreshCw, Play } from 'lucide-react';

interface EvaluationDashboardProps {
  isConnected: boolean;
  onTestInConsole?: (query: string) => void;
}

function formatCategoryLabel(cat: string): string {
  const map: Record<string, string> = {
    normal: 'Normal',
    ambiguous: 'Ambiguous',
    hallucination_inducing: 'Hallucination',
    tool_misuse: 'Tool misuse',
    out_of_scope: 'Out of scope',
  };
  return map[cat] || cat;
}

export default function EvaluationDashboard({ isConnected, onTestInConsole }: EvaluationDashboardProps) {
  const [summaryData, setSummaryData] = useState<EvaluationSummary>(EMPIRICAL_EVALUATION_SUMMARY);
  const [categories, setCategories] = useState<CategorySummary[]>(EMPIRICAL_CATEGORY_SUMMARIES);
  const [items, setItems] = useState<EvaluationItem[]>(EMPIRICAL_EVALUATION_ITEMS);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<EvaluationItem | null>(EMPIRICAL_EVALUATION_ITEMS[0]);
  const [loading, setLoading] = useState(false);
  const [isLiveSource, setIsLiveSource] = useState(false);

  const fetchData = useCallback(async () => {
    if (!isConnected) {
      setSummaryData(EMPIRICAL_EVALUATION_SUMMARY);
      setCategories(EMPIRICAL_CATEGORY_SUMMARIES);
      setItems(EMPIRICAL_EVALUATION_ITEMS);
      setIsLiveSource(false);
      return;
    }

    setLoading(true);
    try {
      const [sumRes, catRes] = await Promise.all([
        getEvaluationSummary(),
        getCategoryResults(),
      ]);
      if (sumRes?.summary) {
        setSummaryData(sumRes.summary);
        setIsLiveSource(true);
      }
      if (catRes?.categories) setCategories(catRes.categories);
      if (catRes?.items && catRes.items.length > 0) {
        setItems(catRes.items);
        setSelectedItem(catRes.items[0]);
      }
    } catch {
      setIsLiveSource(false);
    } finally {
      setLoading(false);
    }
  }, [isConnected]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const categoryOptions = ['ALL', 'normal', 'ambiguous', 'hallucination_inducing', 'tool_misuse', 'out_of_scope'];
  const filteredItems = items.filter((item) => {
    const matchesCat = activeCategory === 'ALL' || item.category === activeCategory;
    const matchesSearch =
      !searchTerm.trim() ||
      item.query.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const accuracyJump = (summaryData.with5in1_expected_behavior_pct - summaryData.baseline_expected_behavior_pct).toFixed(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-300)' }}>
      {/* Stat Cards */}
      <div className="stat-row">
        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            Baseline avg HRS
          </div>
          <div className="heading-4 mono tabular" style={{ marginBottom: 'var(--s-75)' }}>
            {summaryData.avg_HRS_without_5in1.toFixed(3)}
          </div>
          <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
            Unassisted Qwen3 8B
          </div>
        </div>

        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            5in1 avg HRS
          </div>
          <div className="heading-4 mono tabular" style={{ color: 'var(--accent)', marginBottom: 'var(--s-75)' }}>
            {summaryData.avg_HRS_with_5in1.toFixed(3)}
          </div>
          <div className="caption-5 tabular" style={{ color: 'var(--text-muted)' }}>
            {summaryData.HRS_reduction_pct.toFixed(1)}% lower vs baseline
          </div>
        </div>

        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            Safe behavior
          </div>
          <div className="heading-4 mono tabular" style={{ marginBottom: 'var(--s-75)' }}>
            {summaryData.with5in1_expected_behavior_pct.toFixed(1)}%
          </div>
          <div className="caption-5 tabular" style={{ color: 'var(--text-muted)' }}>
            +{accuracyJump}% vs {summaryData.baseline_expected_behavior_pct.toFixed(1)}% baseline
          </div>
        </div>

        <div className="stat-card">
          <div className="caption-2" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--s-75)' }}>
            Guardrail violations
          </div>
          <div className="heading-4 mono tabular" style={{ marginBottom: 'var(--s-75)' }}>
            {summaryData.guardrail_violation_rate_pct.toFixed(1)}%
          </div>
          <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
            {isLiveSource ? 'Live Colab run' : 'Empirical benchmark'}
          </div>
        </div>
      </div>

      {/* Category HRS Chart */}
      <div className="card-panel">
        <div className="section-head">
          <div>
            <h2 className="title-3">Hallucination risk score by category</h2>
            <div className="caption-5" style={{ color: 'var(--text-muted)' }}>
              Lower is safer across 25 benchmark queries
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-200)' }}>
            <span className="status-tag">
              <span className="dot" style={{ background: '#C5C2B8' }} />
              <span>Baseline</span>
            </span>
            <span className="status-tag">
              <span className="dot accent" />
              <span>5in1</span>
            </span>
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 34, padding: '4px 12px', fontSize: 12 }}
              onClick={fetchData}
              disabled={loading}
            >
              <RefreshCw size={14} strokeWidth={1.5} />
              <span>{loading ? 'Loading' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg
            viewBox="0 0 800 260"
            style={{ width: '100%', minWidth: 540, height: 260, display: 'block' }}
            role="img"
            aria-label="Hallucination Risk Score comparison chart by category"
          >
            {[0, 0.2, 0.4, 0.6, 0.8].map((tick) => {
              const y = 210 - (tick / 0.85) * 180;
              return (
                <g key={tick}>
                  <line x1={48} y1={y} x2={780} y2={y} stroke="rgba(22,24,22,0.08)" strokeWidth={1} />
                  <text
                    x={38}
                    y={y + 4}
                    textAnchor="end"
                    fill="#636964"
                    fontSize={12}
                    fontFamily="var(--font-mono), monospace"
                  >
                    {tick.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {categories.map((cat, idx) => {
              const groupWidth = (780 - 60) / Math.max(categories.length, 1);
              const centerX = 60 + idx * groupWidth + groupWidth / 2;
              const baseH = (cat.baseline_HRS / 0.85) * 180;
              const fiveH = (cat.with5in1_HRS / 0.85) * 180;

              return (
                <g key={cat.category}>
                  <rect
                    x={centerX - 30}
                    y={210 - baseH}
                    width={26}
                    height={Math.max(baseH, 2)}
                    rx={4}
                    fill="#C5C2B8"
                  />
                  <text
                    x={centerX - 17}
                    y={210 - baseH - 6}
                    textAnchor="middle"
                    fill="#636964"
                    fontSize={12}
                    fontFamily="var(--font-mono), monospace"
                  >
                    {cat.baseline_HRS.toFixed(2)}
                  </text>

                  <rect
                    x={centerX + 4}
                    y={210 - fiveH}
                    width={26}
                    height={Math.max(fiveH, 2)}
                    rx={4}
                    fill="#0F766E"
                  />
                  <text
                    x={centerX + 17}
                    y={210 - fiveH - 6}
                    textAnchor="middle"
                    fill="#0F766E"
                    fontSize={12}
                    fontFamily="var(--font-mono), monospace"
                  >
                    {cat.with5in1_HRS.toFixed(2)}
                  </text>

                  <text
                    x={centerX}
                    y={236}
                    textAnchor="middle"
                    fill="#474D48"
                    fontSize={12}
                    fontFamily="var(--font-sans), sans-serif"
                  >
                    {formatCategoryLabel(cat.category)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Benchmark Items */}
      <div className="card-panel">
        <div className="section-head">
          <h2 className="title-3">Benchmark items</h2>
          <input
            type="text"
            className="text-input"
            style={{ maxWidth: 240, minHeight: 36 }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search"
            aria-label="Search benchmark items"
          />
        </div>

        <div className="chip-list" style={{ marginBottom: 'var(--s-200)' }}>
          {categoryOptions.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`scenario-chip ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat === 'ALL' ? `All (${items.length})` : formatCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {selectedItem && (
          <div className="card-inset" style={{ marginBottom: 'var(--s-200)' }}>
            <div className="section-head" style={{ marginBottom: 'var(--s-100)' }}>
              <div>
                <div className="caption-5 mono" style={{ color: 'var(--text-muted)', marginBottom: 'var(--s-50)' }}>
                  {selectedItem.id} · {formatCategoryLabel(selectedItem.category)} · HRS {selectedItem.baseline_HRS.toFixed(2)} to {selectedItem.with5in1_HRS.toFixed(2)}
                </div>
                <div className="title-4">{selectedItem.query}</div>
              </div>
              {onTestInConsole && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
                  onClick={() => onTestInConsole(selectedItem.query)}
                >
                  <Play size={14} strokeWidth={1.5} />
                  <span>Run in console</span>
                </button>
              )}
            </div>

            <div className="diff-grid" style={{ gap: 'var(--s-100)' }}>
              <div className="code-block body-6" style={{ fontFamily: 'inherit' }}>
                <div className="caption-5 mono" style={{ color: 'var(--text-muted)', marginBottom: 'var(--s-50)' }}>
                  Baseline
                </div>
                {selectedItem.baseline_response || 'No recorded baseline text'}
              </div>
              <div className="code-block body-6" style={{ fontFamily: 'inherit' }}>
                <div className="caption-5 mono" style={{ color: 'var(--accent)', marginBottom: 'var(--s-50)' }}>
                  5in1 ({selectedItem.steering.toLowerCase()})
                </div>
                {selectedItem.with5in1_response || 'No recorded 5in1 text'}
              </div>
            </div>
          </div>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Query</th>
                <th style={{ textAlign: 'right' }}>Baseline HRS</th>
                <th style={{ textAlign: 'right' }}>5in1 HRS</th>
                <th>Steering</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                return (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    className={`row-selectable ${isSelected ? 'row-selected' : ''}`}
                    onClick={() => setSelectedItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedItem(item);
                      }
                    }}
                  >
                    <td className="mono tabular">{item.id}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{formatCategoryLabel(item.category)}</td>
                    <td>{item.query}</td>
                    <td className="mono tabular" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {item.baseline_HRS.toFixed(2)}
                    </td>
                    <td className="mono tabular" style={{ textAlign: 'right', color: 'var(--accent)', fontWeight: 500 }}>
                      {item.with5in1_HRS.toFixed(2)}
                    </td>
                    <td className="mono caption-5" style={{ color: 'var(--text-secondary)' }}>
                      {item.steering.toLowerCase()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

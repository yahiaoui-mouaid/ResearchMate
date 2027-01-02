import { useState } from 'react';
import {
  Plus,
  FileText,
  ArrowRight,
  Sparkles,
  Loader2,
  AlertCircle,
  GitCompareArrows,
  CheckCircle2,
  Scale,
} from 'lucide-react';
import { AppRoute, ComparisonSynthesis, Paper, WorkflowStepCompletion } from '../types';
import { WorkflowBar } from '../components/WorkflowBar';
import { apiUrl } from '../config/api';

interface ComparePapersViewProps {
  papers: Paper[];
  selectedCompareIds: string[];
  completedSteps: WorkflowStepCompletion;
  synthesis: ComparisonSynthesis;
  onUpdateSynthesis: (next: ComparisonSynthesis) => void;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ComparePapersView({
  papers,
  selectedCompareIds,
  completedSteps,
  synthesis,
  onUpdateSynthesis,
  onNavigate,
  onNotify,
}: ComparePapersViewProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPapers = papers.filter((p) => selectedCompareIds.includes(p.id));
  const displayPapers = selectedPapers.length >= 2 ? selectedPapers : papers.slice(0, 3);

  const defaultDimensions = [
    {
      label: 'Research Objective',
      values: displayPapers.map((p) => p.comparisonProfile.objective),
    },
    {
      label: 'Methodology',
      values: displayPapers.map((p) => p.comparisonProfile.methodology),
    },
    {
      label: 'Dataset',
      values: displayPapers.map((p) => p.comparisonProfile.dataset),
    },
    {
      label: 'Evaluation Metrics',
      values: displayPapers.map((p) => p.comparisonProfile.metrics),
    },
    {
      label: 'Main Results',
      values: displayPapers.map((p) => p.comparisonProfile.results),
    },
    {
      label: 'Limitations',
      values: displayPapers.map((p) => p.comparisonProfile.limitations),
    },
  ];

  const rows =
    synthesis.dimensions &&
    synthesis.dimensions.length > 0 &&
    synthesis.dimensions[0].values.length === displayPapers.length
      ? synthesis.dimensions
      : defaultDimensions;

  const handleRefreshSynthesis = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/compare-papers'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          papers: displayPapers.map((p) => ({
            id: p.id,
            title: p.title,
            authors: p.authors,
            year: p.year,
            venue: p.venue,
            abstract: p.abstract,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to synthesize comparison.');
      }
      onUpdateSynthesis({
        similarities: data.similarities,
        differences: data.differences,
        synthesisSummary: data.synthesisSummary,
        dimensions: data.dimensions,
        agentComparison: data.agentComparison,
        generatedAt: 'Just now',
      });
      onNotify('AI comparison synthesis updated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate comparison.';
      setError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  if (displayPapers.length < 2) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <WorkflowBar currentStep={3} completedSteps={completedSteps} onNavigate={onNavigate} />
        <div className="surface-ivory rounded-3xl p-12 text-center flex flex-col items-center gap-4">
          <span className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <GitCompareArrows className="w-7 h-7" />
          </span>
          <h1 className="font-headline text-[34px] font-semibold text-primary">
            Select at least two papers to compare
          </h1>
          <p className="font-body text-[15px] text-walnut-desk max-w-lg">
            Discover studies in OpenAlex and check 2 to 5 titles to build a side-by-side synthesis matrix.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
          >
            <span>Open Discovery</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <WorkflowBar currentStep={3} completedSteps={completedSteps} onNavigate={onNavigate} />

      {/* Top Studio Header */}
      <header className="surface-ivory rounded-3xl p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-t-4 border-t-brass-astrolabe">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk">
            Cross-Study Matrix · {displayPapers.length} Papers
          </span>
          <h1 className="font-headline text-[34px] leading-tight font-semibold text-primary mt-0.5">
            Compare Papers
          </h1>
          <p className="font-body text-[14.5px] text-on-surface-variant mt-1">
            Inspect grounded methodological similarities, datasets, and trade-offs side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-outline text-primary font-label text-[12.5px] font-semibold hover:border-primary transition-editorial cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Change Papers</span>
          </button>
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleRefreshSynthesis}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-brass-astrolabe/70 text-primary font-label text-[12.5px] font-semibold hover:bg-brass-astrolabe-soft/60 disabled:opacity-60 transition-editorial cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-brass-astrolabe" />
            )}
            <span>{isGenerating ? 'Synthesizing...' : 'Refresh AI Synthesis'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-brass-astrolabe" />
            <span>Generate Report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Two-Tone Synthesis Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="surface-paper rounded-3xl p-6 border-l-4 border-l-success flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-success" />
              <h2 className="font-headline text-[22px] font-semibold text-primary">
                Key Similarities
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-mono text-[10px] uppercase">
              Consensus
            </span>
          </div>
          <p className="font-body text-[14px] leading-[22px] text-on-surface">
            {synthesis.similarities || 'Click "Refresh AI Synthesis" to analyze shared methods and findings.'}
          </p>
        </article>

        <article className="surface-paper rounded-3xl p-6 border-l-4 border-l-brass-astrolabe flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-walnut-desk" />
              <h2 className="font-headline text-[22px] font-semibold text-primary">
                Key Differences
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-mono text-[10px] uppercase">
              Contrasts
            </span>
          </div>
          <p className="font-body text-[14px] leading-[22px] text-on-surface">
            {synthesis.differences || 'Click "Refresh AI Synthesis" to surface methodological contrasts.'}
          </p>
        </article>
      </section>

      {/* Sticky-Column Zebra Comparison Matrix */}
      <section className="surface-paper rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-primary text-on-primary">
                <th className="sticky left-0 z-10 bg-primary w-44 py-4 px-5 font-mono text-[11px] uppercase tracking-wider text-brass-astrolabe">
                  Dimension
                </th>
                {displayPapers.map((p, idx) => (
                  <th key={p.id} className="py-4 px-5 min-w-[240px] border-l border-white/10">
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-brass-astrolabe text-primary font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-title text-[14px] font-semibold text-on-primary leading-snug">
                          {p.comparisonProfile.shortTitle}
                        </span>
                        <span className="font-mono text-[11px] text-on-primary/70 font-normal">
                          {p.comparisonProfile.shortAuthors}
                        </span>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline font-body text-[13.5px] text-on-surface">
              {rows.map((row, rIdx) => (
                <tr
                  key={row.label}
                  className={rIdx % 2 === 1 ? 'bg-surface-container-low/65' : 'bg-surface-container'}
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-surface-container-low py-4 px-5 font-label text-[12px] font-semibold text-primary align-top border-r border-outline"
                  >
                    {row.label}
                  </th>
                  {row.values.map((val, i) => (
                    <td
                      key={`${row.label}-${i}`}
                      className={`py-4 px-5 align-top leading-[21px] ${
                        row.label.toLowerCase().includes('dataset')
                          ? 'font-mono text-[12px] text-walnut-desk'
                          : ''
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ocean Atlas Executive Summary CTA */}
      <section className="surface-ocean rounded-3xl p-6 sm:p-7 text-on-primary border border-brass-astrolabe/40 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex flex-col gap-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brass-astrolabe" />
            <h2 className="font-headline text-[24px] font-semibold text-on-primary">
              Synthesis Takeaway
            </h2>
          </div>
          <p className="font-body text-[14px] leading-[22px] text-on-primary/85">
            {synthesis.synthesisSummary ||
              'Ready to compile these compared studies into a structured 7-section academic report with verified references.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brass-astrolabe text-primary font-label text-[13.5px] font-semibold hover:bg-brass-astrolabe-soft transition-editorial shrink-0 cursor-pointer whitespace-nowrap"
        >
          <FileText className="w-4 h-4" />
          <span>Compile Full Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {synthesis.agentComparison && synthesis.agentComparison.dimensions.length > 0 && (
        <section className="surface-ivory rounded-3xl p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline">
            <h2 className="font-headline text-[24px] font-semibold text-primary">
              Grounded 8-Dimension Breakdown
            </h2>
            <span className="px-3 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10.5px] uppercase text-walnut-desk">
              {synthesis.agentComparison.status.replace('_', ' ')}
            </span>
          </div>
          <p className="px-4 py-2.5 rounded-2xl bg-warning-container/45 border border-brass-astrolabe/45 font-body text-[12.5px] text-walnut-desk">
            {synthesis.agentComparison.comparability_warning}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {synthesis.agentComparison.dimensions.map((dim) => (
              <article
                key={dim.dimension}
                className="surface-paper rounded-2xl p-5 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-[14px] font-semibold text-primary capitalize">
                    {dim.label || dim.dimension.replace(/_/g, ' ')}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase ${
                      dim.comparison_status === 'comparable'
                        ? 'bg-success-container text-on-success-container'
                        : dim.comparison_status === 'partially_comparable'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-surface-container-low border border-outline text-on-surface-variant'
                    }`}
                  >
                    {dim.comparison_status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="font-body text-[13px] leading-[20px] text-on-surface">
                  {dim.summary}
                </p>
                {dim.comparability_note && (
                  <p className="font-body text-[12px] italic text-walnut-desk">
                    {dim.comparability_note}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

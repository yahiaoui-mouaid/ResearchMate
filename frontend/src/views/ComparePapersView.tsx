import { useState } from 'react';
import {
  Plus,
  FileText,
  ArrowRight,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { AppRoute, ComparisonSynthesis, Paper } from '../types';
import { WorkflowBar } from '../components/WorkflowBar';

interface ComparePapersViewProps {
  papers: Paper[];
  selectedCompareIds: string[];
  synthesis: ComparisonSynthesis;
  onUpdateSynthesis: (next: ComparisonSynthesis) => void;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ComparePapersView({
  papers,
  selectedCompareIds,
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
      const res = await fetch('/api/compare-papers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          papers: displayPapers.map((p) => ({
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

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-8">
      <WorkflowBar currentStep={3} onNavigate={onNavigate} />

      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
            Compare Papers
          </h1>
          <p className="font-body text-[16px] text-walnut-desk">
            Side-by-side synthesis of your selected papers — review the comparison, then generate a comprehensive report.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-surface-container-low border border-outline text-primary font-label text-[13px] font-medium hover:border-primary transition-editorial whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Change Selected Papers</span>
          </button>
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleRefreshSynthesis}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-surface-container-low border border-primary/35 text-primary font-label text-[13px] font-medium hover:border-primary disabled:opacity-60 transition-editorial whitespace-nowrap"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-brass-astrolabe" />
            )}
            <span>{isGenerating ? 'Synthesizing...' : 'Refresh AI Synthesis'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary font-label text-[13px] font-medium hover:bg-ocean-atlas-hover transition-editorial whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Comparison Report</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-[10px] bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Synthesis Callouts */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[22px] font-semibold text-primary">
              Key Similarities
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-medium whitespace-nowrap">
              AI Synthesis
            </span>
          </div>
          <p className="font-body text-[14px] leading-[22px] text-on-surface">
            {synthesis.similarities}
          </p>
        </article>

        <article className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[22px] font-semibold text-primary">
              Key Differences
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-[11px] font-medium whitespace-nowrap">
              Methodological
            </span>
          </div>
          <p className="font-body text-[14px] leading-[22px] text-on-surface">
            {synthesis.differences}
          </p>
        </article>
      </section>

      {/* Comparison Matrix Table */}
      <section className="bg-surface-container border border-outline rounded-[10px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline">
                <th className="w-44 py-4 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                  Dimension
                </th>
                {displayPapers.map((p) => (
                  <th key={p.id} className="py-4 px-4 min-w-[220px]">
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-[15px] font-semibold text-primary">
                        {p.comparisonProfile.shortTitle}
                      </span>
                      <span className="font-mono text-[12px] text-walnut-desk font-normal">
                        {p.comparisonProfile.shortAuthors}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline font-body text-[14px] text-on-surface">
              {rows.map((row) => (
                <tr key={row.label}>
                  <th
                    scope="row"
                    className="py-4 px-4 font-label text-[12px] font-medium text-primary align-top bg-surface-container-low/60"
                  >
                    {row.label}
                  </th>
                  {row.values.map((val, i) => (
                    <td
                      key={`${row.label}-${i}`}
                      className={`py-4 px-4 align-top leading-[22px] ${
                        row.label === 'Dataset' ? 'font-mono text-[12px] text-walnut-desk' : ''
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

      {/* Brass-Keylined Summary CTA */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-[10px] bg-surface-container-low border-2 border-brass-astrolabe/60">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-[18px] h-[18px] text-primary" />
            <h2 className="font-headline text-[22px] font-semibold text-primary">
              AI-Generated Comparison Summary
            </h2>
          </div>
          <p className="font-body text-[14px] leading-[22px] text-walnut-desk">
            {synthesis.synthesisSummary}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover transition-editorial shrink-0 whitespace-nowrap"
        >
          <FileText className="w-[18px] h-[18px]" />
          <span>Generate Comparison Report</span>
          <ArrowRight className="w-[18px] h-[18px]" />
        </button>
      </section>

      {synthesis.agentComparison && synthesis.agentComparison.dimensions.length > 0 && (
        <section className="bg-surface-container border border-outline rounded-[10px] p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline">
            <h2 className="font-headline text-[22px] font-semibold text-primary">
              Grounded 8-Dimension Comparison
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline font-mono text-[11px] uppercase text-walnut-desk">
              {synthesis.agentComparison.status.replace('_', ' ')}
            </span>
          </div>
          <p className="px-3 py-2 rounded-md bg-warning-container/40 border border-brass-astrolabe/40 font-body text-[12px] text-walnut-desk">
            {synthesis.agentComparison.comparability_warning}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {synthesis.agentComparison.dimensions.map((dim) => (
              <article
                key={dim.dimension}
                className="p-4 rounded-[10px] bg-surface-container-low border border-outline flex flex-col gap-2"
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
                          : 'bg-surface-container border border-outline text-on-surface-variant'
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

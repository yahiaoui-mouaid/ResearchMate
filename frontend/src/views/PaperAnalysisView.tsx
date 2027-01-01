import { useState } from 'react';
import {
  Sparkles,
  BookmarkPlus,
  BookmarkCheck,
  Printer,
  GitCompareArrows,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { AppRoute, Paper, PaperAnalysis } from '../types';
import { getDoiUrl } from '../utils/citations';

interface PaperAnalysisViewProps {
  paper: Paper;
  onUpdateAnalysis: (paperId: string, analysis: PaperAnalysis) => void;
  onToggleSave: (paperId: string) => void;
  onComparePaper: (paperId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function PaperAnalysisView({
  paper,
  onUpdateAnalysis,
  onToggleSave,
  onComparePaper,
  onNavigate,
  onNotify,
}: PaperAnalysisViewProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateSummary = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: paper.title,
          authors: paper.authors,
          venue: paper.venue,
          year: paper.year,
          abstract: paper.abstract,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI analysis.');
      }
      onUpdateAnalysis(paper.id, {
        summary: data.summary,
        problem: data.problem,
        methodology: data.methodology,
        dataset: data.dataset,
        mainResults: data.mainResults,
        limitations: data.limitations,
        contributions: Array.isArray(data.contributions) ? data.contributions : [],
        updatedAt: 'Just now',
        analysisBasis: data.analysis_basis,
        agentStatus: data.status,
        caveat: data.caveat,
        missingInformation: Array.isArray(data.missing_information) ? data.missing_information : [],
        fields: {
          research_problem: data.fields?.research_problem ?? data.research_problem,
          methodology:
            data.fields?.methodology ??
            (data.methodology && typeof data.methodology === 'object' ? data.methodology : undefined),
          dataset:
            data.fields?.dataset ??
            (data.dataset && typeof data.dataset === 'object' ? data.dataset : undefined),
          main_results: data.fields?.main_results ?? data.main_results,
          limitations:
            data.fields?.limitations ??
            (data.limitations && typeof data.limitations === 'object' ? data.limitations : undefined),
          key_contributions: data.fields?.key_contributions ?? data.key_contributions,
        },
      });
      onNotify(
        data.status === 'missing_abstract'
          ? 'No abstract available in source; automated extraction skipped.'
          : 'Paper analysis updated with grounded Gemini extraction.',
        data.status === 'missing_abstract' ? 'info' : 'success'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze paper.');
    } finally {
      setIsGenerating(false);
    }
  };

  const renderFieldStatusBadge = (
    field?: { status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null
  ) => {
    if (!field) return null;
    const cls =
      field.status === 'reported'
        ? 'bg-success-container text-on-success-container'
        : field.status === 'unclear'
          ? 'bg-warning-container text-on-warning-container'
          : 'bg-surface-container border border-outline text-on-surface-variant';
    return (
      <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase ${cls}`}>
        {field.status.replace('_', ' ')}
      </span>
    );
  };

  const renderEvidenceQuote = (
    field?: { status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null
  ) => {
    if (!field?.evidence) return null;
    return (
      <blockquote className="pl-2.5 border-l-2 border-brass-astrolabe/60 font-body text-[12px] italic text-walnut-desk">
        “{field.evidence}”
      </blockquote>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-8">
      <header className="flex flex-col gap-4 pb-6 border-b border-brass-astrolabe/40">
        <nav
          aria-label="Breadcrumb"
          className="no-print flex items-center gap-2 font-label text-[12px] text-on-surface-variant"
        >
          <button type="button" onClick={() => onNavigate('library')} className="hover:text-primary">
            My Library
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-primary font-medium">Paper Analysis</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex flex-col gap-2 max-w-3xl">
            <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
              {paper.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-walnut-desk">
              <span>{paper.authors}</span>
              <span aria-hidden="true">·</span>
              <span>
                {paper.venue} ({paper.year})
              </span>
              <span aria-hidden="true">·</span>
              <a
                href={getDoiUrl(paper.doi)}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary inline-flex items-center gap-1"
              >
                <span>DOI: {paper.doi}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateSummary}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-[12px] font-medium hover:bg-ocean-atlas-hover disabled:opacity-60 transition-editorial whitespace-nowrap"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isGenerating ? 'Analyzing...' : 'Generate Summary'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(paper.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-low border border-primary/30 text-primary font-label text-[12px] font-medium hover:border-primary transition-editorial whitespace-nowrap"
            >
              {paper.saved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-success" />
                  <span>Analysis Saved</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4" />
                  <span>Save Analysis</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-low border border-outline text-primary font-label text-[12px] font-medium hover:border-primary transition-editorial whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => onComparePaper(paper.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-low border border-outline text-primary font-label text-[12px] font-medium hover:border-primary transition-editorial whitespace-nowrap"
            >
              <GitCompareArrows className="w-4 h-4" />
              <span>Compare</span>
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="no-print flex items-start gap-2 px-4 py-3 rounded-[10px] bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Dual-Provenance Analysis Layout */}
      <div className="print-document grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Extracted Directly from Paper (White Surface) */}
        <section
          aria-labelledby="source-extracted-heading"
          className="lg:col-span-5 bg-surface-container border border-outline rounded-[10px] p-6 flex flex-col gap-6"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline">
            <h2
              id="source-extracted-heading"
              className="font-headline text-[22px] font-semibold text-primary"
            >
              Extracted from Source
            </h2>
            <span className="px-3 py-0.5 rounded-full bg-surface-container-low border border-outline font-label text-[11px] font-medium text-walnut-desk whitespace-nowrap">
              {paper.analysis.analysisBasis === 'full_text' ? 'Full Text' : 'Verbatim Source'}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-label text-[14px] font-medium text-primary">Abstract</h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {paper.abstract}
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-outline">
            <h3 className="font-label text-[14px] font-medium text-primary">
              Key References ({paper.references.length} of {paper.totalReferencesCount || paper.references.length})
            </h3>
            {paper.references.length === 0 ? (
              <p className="font-body text-[13px] text-on-surface-variant">
                No references extracted yet. Attach a PDF or DOI record to index references.
              </p>
            ) : (
              <ol className="flex flex-col gap-3 font-body text-[13px] leading-[20px] text-on-surface-variant list-decimal pl-4">
                {paper.references.map((ref, idx) => (
                  <li key={idx}>
                    {ref.authors} ({ref.year}). {ref.title}{' '}
                    <span className="font-mono text-[12px] text-walnut-desk">{ref.venue}</span>.
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* Right Column: AI-Generated Synthesis (Ivory Surface + Brass Keyline) */}
        <section
          aria-labelledby="ai-synthesis-heading"
          className="lg:col-span-7 bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-brass-astrolabe/45">
            <h2
              id="ai-synthesis-heading"
              className="font-headline text-[22px] font-semibold text-primary"
            >
              AI-Generated Analysis
            </h2>
            <span className="px-3 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-[11px] font-medium whitespace-nowrap">
              AI Synthesis — Verify Claims
            </span>
          </div>

          {paper.analysis.caveat && (
            <p className="px-3 py-2 rounded-md bg-surface-container border border-brass-astrolabe/40 font-body text-[12px] text-walnut-desk">
              {paper.analysis.caveat}
            </p>
          )}

          <div className="p-4 rounded-[10px] bg-surface-container border border-brass-astrolabe/60 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-[18px] h-[18px] text-primary" />
              <h3 className="font-title text-[16px] font-semibold text-primary">
                AI-Generated Summary
              </h3>
            </div>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {paper.analysis.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-outline">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-[15px] font-semibold text-primary">Research Problem</h3>
                {renderFieldStatusBadge(paper.analysis.fields?.research_problem)}
              </div>
              <p className="font-body text-[14px] leading-[22px] text-on-surface">
                {paper.analysis.problem}
              </p>
              {renderEvidenceQuote(paper.analysis.fields?.research_problem)}
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-[15px] font-semibold text-primary">
                  Proposed Methodology
                </h3>
                {renderFieldStatusBadge(paper.analysis.fields?.methodology)}
              </div>
              <p className="font-body text-[14px] leading-[22px] text-on-surface">
                {paper.analysis.methodology}
              </p>
              {renderEvidenceQuote(paper.analysis.fields?.methodology)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-outline">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-[15px] font-semibold text-primary">Dataset Used</h3>
                {renderFieldStatusBadge(paper.analysis.fields?.dataset)}
              </div>
              <p className="font-body text-[14px] leading-[22px] text-on-surface">
                {paper.analysis.dataset}
              </p>
              {renderEvidenceQuote(paper.analysis.fields?.dataset)}
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-[15px] font-semibold text-primary">Main Results</h3>
                {renderFieldStatusBadge(paper.analysis.fields?.main_results)}
              </div>
              <p className="font-body text-[14px] leading-[22px] text-on-surface tabular-nums">
                {paper.analysis.mainResults}
              </p>
              {renderEvidenceQuote(paper.analysis.fields?.main_results)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-outline">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-[15px] font-semibold text-primary">Limitations</h3>
                {renderFieldStatusBadge(paper.analysis.fields?.limitations)}
              </div>
              <p className="font-body text-[14px] leading-[22px] text-on-surface">
                {paper.analysis.limitations}
              </p>
              {renderEvidenceQuote(paper.analysis.fields?.limitations)}
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-[15px] font-semibold text-primary">
                  Key Contributions
                </h3>
                {renderFieldStatusBadge(paper.analysis.fields?.key_contributions)}
              </div>
              <ul className="flex flex-col gap-1.5 font-body text-[14px] leading-[21px] text-on-surface list-disc pl-4">
                {paper.analysis.contributions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              {renderEvidenceQuote(paper.analysis.fields?.key_contributions)}
            </div>
          </div>

          {paper.analysis.missingInformation && paper.analysis.missingInformation.length > 0 && (
            <div className="pt-4 border-t border-outline flex flex-col gap-2">
              <h3 className="font-label text-[12px] font-medium text-walnut-desk uppercase tracking-wide">
                Information Missing from Retrieved Source
              </h3>
              <ul className="list-disc pl-4 space-y-1 font-body text-[13px] text-on-surface-variant">
                {paper.analysis.missingInformation.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

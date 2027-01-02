import { useState } from 'react';
import { apiUrl } from '../config/api';
import {
  Sparkles,
  BookmarkPlus,
  BookmarkCheck,
  Printer,
  GitCompareArrows,
  Loader2,
  AlertCircle,
  ExternalLink,
  ArrowLeft,
  Target,
  FlaskConical,
  Database,
  BarChart3,
  AlertTriangle,
  Award,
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
      const res = await fetch(apiUrl('/api/analyze-paper'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: paper.id,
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
        missingInformation: Array.isArray(data.missing_information)
          ? data.missing_information
          : [],
        fields: {
          research_problem: data.fields?.research_problem ?? data.research_problem,
          methodology:
            data.fields?.methodology ??
            (data.methodology && typeof data.methodology === 'object'
              ? data.methodology
              : undefined),
          dataset:
            data.fields?.dataset ??
            (data.dataset && typeof data.dataset === 'object' ? data.dataset : undefined),
          main_results: data.fields?.main_results ?? data.main_results,
          limitations:
            data.fields?.limitations ??
            (data.limitations && typeof data.limitations === 'object'
              ? data.limitations
              : undefined),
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
          : 'bg-surface-container-low border border-outline text-on-surface-variant';
    return (
      <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase shrink-0 ${cls}`}>
        {field.status.replace('_', ' ')}
      </span>
    );
  };

  const renderEvidenceQuote = (
    field?: { status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null
  ) => {
    if (!field?.evidence) return null;
    return (
      <blockquote className="mt-2 pl-3 py-1 border-l-2 border-brass-astrolabe bg-surface-container-low/70 rounded-r-lg font-body text-[12px] italic text-walnut-desk">
        “{field.evidence}”
      </blockquote>
    );
  };

  const insightCards = [
    {
      title: 'Research Problem',
      icon: Target,
      value: paper.analysis.problem,
      field: paper.analysis.fields?.research_problem,
    },
    {
      title: 'Proposed Methodology',
      icon: FlaskConical,
      value: paper.analysis.methodology,
      field: paper.analysis.fields?.methodology,
    },
    {
      title: 'Dataset Used',
      icon: Database,
      value: paper.analysis.dataset,
      field: paper.analysis.fields?.dataset,
    },
    {
      title: 'Main Results',
      icon: BarChart3,
      value: paper.analysis.mainResults,
      field: paper.analysis.fields?.main_results,
    },
    {
      title: 'Limitations',
      icon: AlertTriangle,
      value: paper.analysis.limitations,
      field: paper.analysis.fields?.limitations,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Top Action & Bibliographic Folio Header */}
      <header className="surface-ivory rounded-3xl p-6 sm:p-7 flex flex-col gap-5 border-t-4 border-t-primary">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container border border-outline font-label text-[12px] font-semibold text-primary hover:border-primary transition-editorial cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Discovery</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateSummary}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:bg-ocean-atlas-hover disabled:opacity-60 transition-editorial cursor-pointer"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 text-brass-astrolabe" />
              )}
              <span>{isGenerating ? 'Analyzing...' : 'Generate Summary'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(paper.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border font-label text-[12.5px] font-semibold transition-editorial cursor-pointer ${
                paper.saved
                  ? 'bg-success-container text-on-success-container border-success/30'
                  : 'bg-surface-container border-outline text-primary hover:border-primary'
              }`}
            >
              {paper.saved ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <BookmarkPlus className="w-4 h-4" />
              )}
              <span>{paper.saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => onComparePaper(paper.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container border border-outline font-label text-[12.5px] font-semibold text-primary hover:border-primary transition-editorial cursor-pointer"
            >
              <GitCompareArrows className="w-4 h-4" />
              <span>Compare</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container border border-outline font-label text-[12.5px] font-semibold text-primary hover:border-primary transition-editorial cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <h1 className="font-headline text-[30px] sm:text-[38px] leading-[1.12] font-semibold text-primary">
            {paper.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-walnut-desk">
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline">
              {paper.authors}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline">
              {paper.venue} ({paper.year})
            </span>
            {paper.doi && (
              <a
                href={getDoiUrl(paper.doi)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container hover:underline"
              >
                <span>DOI: {paper.doi}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </header>

      {error && (
        <div className="no-print flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Dual-Sheet Provenance Studio */}
      <div className="print-document grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Verbatim Original Source Sheet (5 cols) */}
        <section className="lg:col-span-5 lg:sticky lg:top-24 surface-paper rounded-3xl p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline">
            <h2 className="font-headline text-[22px] font-semibold text-primary">
              Verbatim Source
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline font-mono text-[10.5px] uppercase text-walnut-desk">
              {paper.analysis.analysisBasis === 'full_text' ? 'Full Text' : 'Abstract'}
            </span>
          </div>

          <p className="font-body text-[14.5px] leading-[24px] text-on-surface">
            {paper.abstract}
          </p>

          <div className="pt-4 border-t border-outline flex flex-col gap-2.5">
            <h3 className="font-label text-[12px] font-semibold uppercase tracking-wider text-walnut-desk">
              Key References ({paper.references.length} of{' '}
              {paper.totalReferencesCount || paper.references.length})
            </h3>
            {paper.references.length === 0 ? (
              <p className="font-body text-[13px] text-on-surface-variant">
                No references extracted yet. Use the DOI link above to inspect the complete bibliography.
              </p>
            ) : (
              <ol className="flex flex-col gap-2.5 font-body text-[12.5px] leading-[19px] text-on-surface-variant list-decimal pl-4">
                {paper.references.map((ref, idx) => (
                  <li key={idx}>
                    {ref.authors} ({ref.year}). {ref.title}{' '}
                    <span className="font-mono text-[11px] text-walnut-desk">{ref.venue}</span>.
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* Right: Grounded AI Bento Breakdown (7 cols) */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* Executive Summary Spotlight */}
          <article className="surface-ivory rounded-3xl p-6 border-2 border-brass-astrolabe/60 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-primary text-brass-astrolabe flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h2 className="font-headline text-[24px] font-semibold text-primary">
                  Grounded Synthesis
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-mono text-[10.5px] uppercase">
                Verify Claims
              </span>
            </div>
            <p className="font-body text-[14.5px] leading-[23px] text-on-surface">
              {paper.analysis.summary}
            </p>
            {paper.analysis.caveat && (
              <p className="px-3.5 py-2 rounded-xl bg-surface-container border border-outline font-mono text-[11px] text-walnut-desk">
                {paper.analysis.caveat}
              </p>
            )}
          </article>

          {/* 2-Column Structured Bento Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insightCards.map(({ title, icon: Icon, value, field }) => (
              <article key={title} className="surface-paper rounded-2xl p-5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 text-primary shrink-0" />
                    <h3 className="font-title text-[14px] font-semibold text-primary truncate">
                      {title}
                    </h3>
                  </div>
                  {renderFieldStatusBadge(field)}
                </div>
                <p className="font-body text-[13.5px] leading-[21px] text-on-surface">{value}</p>
                {renderEvidenceQuote(field)}
              </article>
            ))}

            {/* Key Contributions Card */}
            <article className="surface-paper rounded-2xl p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-brass-astrolabe shrink-0" />
                  <h3 className="font-title text-[14px] font-semibold text-primary">
                    Key Contributions
                  </h3>
                </div>
                {renderFieldStatusBadge(paper.analysis.fields?.key_contributions)}
              </div>
              <ul className="list-disc pl-4 space-y-1 font-body text-[13.5px] leading-[20px] text-on-surface">
                {paper.analysis.contributions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              {renderEvidenceQuote(paper.analysis.fields?.key_contributions)}
            </article>
          </div>

          {paper.analysis.missingInformation && paper.analysis.missingInformation.length > 0 && (
            <div className="surface-ivory rounded-2xl p-5 border border-brass-astrolabe/45 flex flex-col gap-2">
              <h3 className="font-mono text-[11px] font-semibold text-walnut-desk uppercase tracking-wider">
                Missing from Retrieved Source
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

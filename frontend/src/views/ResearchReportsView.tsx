import { useState } from 'react';
import { apiUrl } from '../config/api';
import {
  Copy,
  Check,
  BookmarkPlus,
  BookmarkCheck,
  Printer,
  ExternalLink,
  Sparkles,
  Loader2,
  Plus,
  X,
  AlertCircle,
  Download,
  BookMarked,
} from 'lucide-react';
import { AppRoute, Paper, ResearchProject, ResearchReport, WorkflowStepCompletion } from '../types';
import { WorkflowBar } from '../components/WorkflowBar';
import { getDoiUrl } from '../utils/citations';

interface ResearchReportsViewProps {
  activeProject: ResearchProject;
  papers: Paper[];
  selectedCompareIds: string[];
  completedSteps: WorkflowStepCompletion;
  reports: ResearchReport[];
  onSaveReport: (report: ResearchReport) => void;
  onNavigate: (route: AppRoute) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

const OUTLINE_SECTIONS = [
  { id: 'sec-intro', label: '1. Introduction' },
  { id: 'sec-overview', label: '2. Overview of Papers' },
  { id: 'sec-methods', label: '3. Methodology Comparison' },
  { id: 'sec-findings', label: '4. Key Findings' },
  { id: 'sec-challenges', label: '5. Challenges & Limitations' },
  { id: 'sec-directions', label: '6. Future Directions' },
  { id: 'sec-refs', label: '7. References' },
];

export function ResearchReportsView({
  activeProject,
  papers,
  selectedCompareIds,
  completedSteps,
  reports,
  onSaveReport,
  onNavigate,
  onNotify,
}: ResearchReportsViewProps) {
  const [activeReport, setActiveReport] = useState<ResearchReport>(
    reports[0] || {
      id: `draft-${Date.now()}`,
      topic: activeProject.title || 'Literature Synthesis',
      title: `${activeProject.title || 'ResearchMate'}: Comparative Literature Synthesis`,
      paperIds: selectedCompareIds,
      introduction:
        'Click "Regenerate with AI" above to compose a grounded 7-section literature overview from your selected papers.',
      overview: '',
      methodologyComparison: '',
      keyFindings: '',
      challenges: '',
      futureDirections: '',
      savedAt: 'Draft',
    }
  );
  const [activeSectionId, setActiveSectionId] = useState('sec-intro');
  const [copied, setCopied] = useState(false);
  const [savedJustNow, setSavedJustNow] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCiteModal, setShowCiteModal] = useState(false);

  const referencedPapers = papers.filter((p) => activeReport.paperIds.includes(p.id));
  const unreferencedPapers = papers.filter((p) => !activeReport.paperIds.includes(p.id));

  const handleCopyReport = () => {
    const text = [
      activeReport.title,
      `Research Topic: ${activeReport.topic}`,
      '',
      '1. Introduction',
      activeReport.introduction,
      '',
      '2. Overview of Selected Papers',
      activeReport.overview,
      '',
      '3. Methodology Comparison',
      activeReport.methodologyComparison,
      '',
      '4. Key Findings',
      activeReport.keyFindings,
      '',
      '5. Research Challenges & Limitations',
      activeReport.challenges,
      '',
      '6. Potential Research Directions',
      activeReport.futureDirections,
      '',
      '7. References',
      ...referencedPapers.map(
        (p) => `- ${p.authors} (${p.year}). ${p.title}. ${p.venue}. DOI: ${p.doi}`
      ),
    ].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    onNotify('Report copied to clipboard.', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    const updated: ResearchReport = {
      ...activeReport,
      id: activeReport.id.startsWith('draft-') ? `report-${Date.now()}` : activeReport.id,
      savedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    setActiveReport(updated);
    onSaveReport(updated);
    setSavedJustNow(true);
    onNotify('Report saved to workspace.', 'success');
    setTimeout(() => setSavedJustNow(false), 2500);
  };

  const handleGenerateWithAI = async () => {
    const sourcePapers =
      referencedPapers.length > 0
        ? referencedPapers
        : papers.filter((p) => selectedCompareIds.includes(p.id));
    if (sourcePapers.length === 0) {
      onNotify('Select at least one paper in Discovery first.', 'error');
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/generate-report'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeProject.title || activeReport.topic || 'Academic Research Overview',
          papers: sourcePapers.map((p) => ({
            id: p.id,
            title: p.title,
            authors: p.authors,
            year: p.year,
            venue: p.venue,
            doi: p.doi,
            abstract: p.abstract,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI report.');
      }

      const nextReport: ResearchReport = {
        ...activeReport,
        id: `report-${Date.now()}`,
        topic: activeProject.title || activeReport.topic,
        title: data.title,
        paperIds: sourcePapers.map((p) => p.id),
        introduction: data.introduction,
        overview: data.overview,
        methodologyComparison: data.methodologyComparison,
        keyFindings: data.keyFindings,
        challenges: data.challenges,
        futureDirections: data.futureDirections,
        overviewItems: data.overviewItems,
        referencesList: data.referencesList,
        caveats: data.caveats,
        markdown: data.markdown,
        savedAt: 'Just now',
      };
      setActiveReport(nextReport);
      onSaveReport(nextReport);
      onNotify('Structured research report compiled.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate report.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInsertCitation = (paperId: string) => {
    if (!activeReport.paperIds.includes(paperId)) {
      setActiveReport({
        ...activeReport,
        paperIds: [...activeReport.paperIds, paperId],
      });
    }
    setShowCiteModal(false);
    onNotify('Citation inserted into References.', 'success');
  };

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadMarkdown = () => {
    const md =
      activeReport.markdown ||
      `# ${activeReport.title}\n\n## 1. Introduction\n\n${activeReport.introduction}\n\n## 2. Overview\n\n${activeReport.overview}\n\n## 3. Methodology Comparison\n\n${activeReport.methodologyComparison}\n\n## 4. Key Findings\n\n${activeReport.keyFindings}\n\n## 5. Challenges\n\n${activeReport.challenges}\n\n## 6. Future Directions\n\n${activeReport.futureDirections}\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeReport.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'researchmate-report'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Markdown report downloaded.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <WorkflowBar currentStep={4} completedSteps={completedSteps} onNavigate={onNavigate} />

      {/* Compact Publishing Studio Toolbar */}
      <header className="no-print surface-ivory rounded-3xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-t-4 border-t-brass-astrolabe">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk">
              Publishing Studio · {referencedPapers.length} Cited Studies
            </span>
            <h1 className="font-headline text-[30px] leading-tight font-semibold text-primary">
              Research Reports
            </h1>
          </div>
          {reports.length > 1 && (
            <select
              aria-label="Switch saved report"
              value={activeReport.id}
              onChange={(e) => {
                const match = reports.find((r) => r.id === e.target.value);
                if (match) setActiveReport(match);
              }}
              className="px-3.5 py-2 rounded-full bg-surface-container border border-outline font-label text-[12px] font-medium text-primary max-w-[240px]"
            >
              {reports.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  {rep.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerateWithAI}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container border border-brass-astrolabe/70 font-label text-[12px] font-semibold text-primary hover:bg-brass-astrolabe-soft/60 disabled:opacity-60 transition-editorial cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-brass-astrolabe" />
            )}
            <span>{isGenerating ? 'Generating...' : 'Regenerate with AI'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container border border-outline font-label text-[12px] font-semibold text-primary hover:border-primary transition-editorial cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container border border-outline font-label text-[12px] font-semibold text-primary hover:border-primary transition-editorial cursor-pointer"
          >
            {savedJustNow ? (
              <BookmarkCheck className="w-3.5 h-3.5 text-success" />
            ) : (
              <BookmarkPlus className="w-3.5 h-3.5" />
            )}
            <span>{savedJustNow ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container border border-outline font-label text-[12px] font-semibold text-primary hover:border-primary transition-editorial cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.md</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-brass-astrolabe" />
            <span>Export PDF</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="no-print flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* 3-Pane Editorial Publishing Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Minimal Floating Outline (2 cols) */}
        <aside className="no-print lg:col-span-2 lg:sticky lg:top-24 flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk px-2">
            Contents
          </span>
          <nav className="flex flex-col gap-1">
            {OUTLINE_SECTIONS.map((sec) => {
              const label =
                sec.id === 'sec-refs'
                  ? `7. References (${referencedPapers.length})`
                  : sec.label;
              const isActive = activeSectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`flex items-center gap-2 text-left px-3 py-2 rounded-xl font-label text-[12px] font-medium transition-editorial cursor-pointer ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-brass-astrolabe' : 'bg-outline'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Center: Authentic Academic Manuscript Sheet (7 cols) */}
        <article className="print-document lg:col-span-7 surface-paper rounded-3xl px-7 sm:px-12 py-9 sm:py-12 flex flex-col gap-8">
          <header className="flex flex-col gap-3 pb-6 border-b border-brass-astrolabe/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-widest text-walnut-desk">
                Exploratory Literature Overview
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[10px] uppercase">
                {activeReport.savedAt || 'Draft'}
              </span>
            </div>
            <h2 className="font-headline text-[32px] sm:text-[38px] leading-[1.12] font-semibold text-primary">
              {activeReport.title}
            </h2>
            <p className="font-mono text-[11.5px] text-on-surface-variant">
              Topic: {activeReport.topic} · Synthesized from {referencedPapers.length} peer-reviewed sources
            </p>
          </header>

          {[
            { id: 'sec-intro', title: '1. Introduction', body: activeReport.introduction },
            { id: 'sec-overview', title: '2. Overview of Selected Papers', body: activeReport.overview },
            {
              id: 'sec-methods',
              title: '3. Methodology Comparison',
              body: activeReport.methodologyComparison,
            },
            { id: 'sec-findings', title: '4. Key Findings', body: activeReport.keyFindings },
            {
              id: 'sec-challenges',
              title: '5. Research Challenges & Limitations',
              body: activeReport.challenges,
            },
            {
              id: 'sec-directions',
              title: '6. Potential Research Directions',
              body: activeReport.futureDirections,
            },
          ].map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              className="flex flex-col gap-2.5 scroll-mt-24"
            >
              <h3 className="font-headline text-[23px] font-semibold text-primary">{sec.title}</h3>
              <p className="font-body text-[14.5px] leading-[25px] text-on-surface whitespace-pre-line">
                {sec.body || '—'}
              </p>
            </section>
          ))}

          {activeReport.caveats && activeReport.caveats.length > 0 && (
            <section className="rounded-2xl bg-surface-container-low border border-brass-astrolabe/45 p-5 flex flex-col gap-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-walnut-desk">
                Methodological Caveats
              </h3>
              <ul className="list-disc pl-4 space-y-1 font-body text-[12.5px] text-walnut-desk">
                {activeReport.caveats.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Print-only references */}
          <section className="hidden print:flex flex-col gap-2 pt-4 border-t border-outline">
            <h3 className="font-headline text-[22px] font-semibold text-primary">7. References</h3>
            <ol className="list-decimal pl-5 text-[13px] flex flex-col gap-1">
              {activeReport.referencesList && activeReport.referencesList.length > 0
                ? activeReport.referencesList.map((ref) => (
                    <li key={ref.paper_id}>{ref.formatted_citation}</li>
                  ))
                : referencedPapers.map((p) => (
                    <li key={p.id}>
                      {p.authors} ({p.year}). {p.title}. <em>{p.venue}</em>. DOI: {p.doi}
                    </li>
                  ))}
            </ol>
          </section>
        </article>

        {/* Right: Verified Citations Rail (3 cols) */}
        <aside
          id="sec-refs"
          className="no-print lg:col-span-3 lg:sticky lg:top-24 surface-ivory rounded-3xl p-5 flex flex-col gap-4 scroll-mt-24"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-walnut-desk">
              <BookMarked className="w-3.5 h-3.5 text-brass-astrolabe" />
              Verified Citations
            </span>
            <span className="font-mono text-[11px] text-primary font-semibold">
              {activeReport.referencesList?.length || referencedPapers.length}
            </span>
          </div>

          <div className="flex flex-col gap-2.5 max-h-[60vh] overflow-y-auto pr-0.5">
            {activeReport.referencesList && activeReport.referencesList.length > 0
              ? activeReport.referencesList.map((ref) => {
                  const candidate =
                    ref.open_access_url ||
                    ref.paper_url ||
                    (ref.doi ? getDoiUrl(ref.doi) : '');
                  const href = /^https?:\/\//i.test(candidate) ? candidate : '#';
                  return (
                    <a
                      key={ref.paper_id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-2xl bg-surface-container border border-outline hover:border-primary transition-editorial flex flex-col gap-1"
                    >
                      <span className="font-title text-[12.5px] font-semibold text-primary leading-snug">
                        [{ref.reference_number}] {ref.title}
                      </span>
                      <span className="font-mono text-[10.5px] text-walnut-desk inline-flex items-center gap-1">
                        <span className="truncate">{ref.doi || ref.paper_id}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </span>
                    </a>
                  );
                })
              : referencedPapers.map((p, idx) => (
                  <a
                    key={p.id}
                    href={getDoiUrl(p.doi)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-2xl bg-surface-container border border-outline hover:border-primary transition-editorial flex flex-col gap-1"
                  >
                    <span className="font-title text-[12.5px] font-semibold text-primary leading-snug">
                      [{idx + 1}] {p.comparisonProfile.shortAuthors}
                    </span>
                    <span className="font-mono text-[10.5px] text-walnut-desk inline-flex items-center gap-1">
                      <span className="truncate">{p.venue}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </span>
                  </a>
                ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCiteModal(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container border border-primary/30 font-label text-[12px] font-semibold text-primary hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Insert Citation</span>
          </button>
        </aside>
      </div>

      {/* Frosted Insert Citation Modal */}
      {showCiteModal && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#0D2C54]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="surface-ivory rounded-3xl max-w-lg w-full p-6 flex flex-col gap-4 animate-editorial-in border-t-4 border-t-brass-astrolabe">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <h3 className="font-headline text-[24px] font-semibold text-primary">
                Insert Citation from Library
              </h3>
              <button
                type="button"
                onClick={() => setShowCiteModal(false)}
                aria-label="Close citation picker"
                className="p-1.5 rounded-full text-on-surface-variant hover:text-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {unreferencedPapers.length === 0 ? (
              <p className="text-[13.5px] text-on-surface-variant py-6 text-center">
                All papers from your workspace are already cited in this report.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                {unreferencedPapers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleInsertCitation(p.id)}
                    className="text-left p-3.5 rounded-2xl bg-surface-container border border-outline hover:border-primary transition-editorial flex flex-col gap-0.5 cursor-pointer"
                  >
                    <span className="font-title text-[13.5px] font-semibold text-primary">
                      {p.title}
                    </span>
                    <span className="font-mono text-[11px] text-walnut-desk">
                      {p.authors} · {p.venue} ({p.year})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

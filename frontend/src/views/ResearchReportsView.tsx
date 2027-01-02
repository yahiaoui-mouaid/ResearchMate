import { useState } from 'react';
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
} from 'lucide-react';
import { AppRoute, Paper, ResearchProject, ResearchReport } from '../types';
import { WorkflowBar } from '../components/WorkflowBar';
import { getDoiUrl } from '../utils/citations';

interface ResearchReportsViewProps {
  activeProject: ResearchProject;
  papers: Paper[];
  selectedCompareIds: string[];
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
  reports,
  onSaveReport,
  onNavigate,
  onNotify,
}: ResearchReportsViewProps) {
  const [activeReport, setActiveReport] = useState<ResearchReport>(
    reports[0] || {
      id: `report-${Date.now()}`,
      topic: activeProject.title,
      title: `${activeProject.title}: A Comparative Literature Report`,
      paperIds: selectedCompareIds,
      introduction: 'Click "Generate with AI" to compose a synthesis from your selected papers.',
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
      const res = await fetch('/api/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeProject.title,
          papers: sourcePapers.map((p) => ({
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
        throw new Error(data.error || 'Failed to generate report.');
      }
      const next: ResearchReport = {
        id: `report-${Date.now()}`,
        topic: activeProject.title,
        title: data.title,
        paperIds: sourcePapers.map((p) => p.id),
        introduction: data.introduction,
        overview: data.overview,
        methodologyComparison: data.methodologyComparison,
        keyFindings: data.keyFindings,
        challenges: data.challenges,
        futureDirections: data.futureDirections,
        savedAt: 'Unsaved Draft',
        overviewItems: data.overviewItems,
        referencesList: data.referencesList,
        caveats: data.caveats,
        markdown: data.markdown,
      };
      setActiveReport(next);
      onNotify('Comprehensive report synthesized with AI.', 'success');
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

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-6">
      <WorkflowBar currentStep={4} onNavigate={onNavigate} />

      <header className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
              Research Reports
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-medium whitespace-nowrap">
              Synthesized from {referencedPapers.length} papers
            </span>
          </div>
          <p className="font-body text-[16px] text-walnut-desk">
            Compose structured literature syntheses with verified citations and clean academic formatting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerateWithAI}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-surface-container-low border border-brass-astrolabe/60 font-label text-[12px] font-medium text-primary hover:border-primary disabled:opacity-60 whitespace-nowrap"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-brass-astrolabe" />
            )}
            <span>{isGenerating ? 'Generating...' : 'Regenerate with AI'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-surface-container-low border border-outline font-label text-[12px] font-medium text-primary hover:border-primary whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Report'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-surface-container-low border border-primary/30 font-label text-[12px] font-medium text-primary hover:border-primary whitespace-nowrap"
          >
            {savedJustNow ? (
              <BookmarkCheck className="w-4 h-4 text-success" />
            ) : (
              <BookmarkPlus className="w-4 h-4" />
            )}
            <span>{savedJustNow ? 'Report Saved' : 'Save Report'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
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
            }}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-surface-container-low border border-outline font-label text-[12px] font-medium text-primary hover:border-primary whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download .md</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-[12px] font-medium hover:bg-ocean-atlas-hover whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Export as PDF</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="no-print flex items-start gap-2 px-4 py-3 rounded-[10px] bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Three-Pane Report Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Report Sections Outline */}
        <aside className="no-print lg:col-span-3 lg:sticky lg:top-6 bg-surface-container-low border border-outline rounded-[10px] p-4 flex flex-col gap-3">
          <span className="font-label text-[12px] font-medium text-on-surface-variant tracking-wide px-1">
            Report Sections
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
                  className={`text-left px-3 py-2 rounded-md font-label text-[13px] font-medium transition-editorial ${
                    isActive
                      ? 'bg-primary/10 text-primary border border-primary/25'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {reports.length > 1 && (
            <div className="pt-3 border-t border-outline flex flex-col gap-2">
              <span className="font-label text-[11px] font-medium text-on-surface-variant px-1">
                Saved Reports
              </span>
              {reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className={`text-left px-2.5 py-1.5 rounded-md text-[12px] truncate ${
                    rep.id === activeReport.id
                      ? 'bg-primary text-on-primary'
                      : 'text-primary hover:bg-surface-container'
                  }`}
                >
                  {rep.title}
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* Center: Scholarly White Page */}
        <article className="print-document lg:col-span-6 bg-surface-container border border-outline rounded-[10px] p-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-outline">
            <span className="font-mono text-[11px] text-walnut-desk uppercase tracking-wide">
              Research Topic · {activeReport.topic}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-label text-[11px] font-medium whitespace-nowrap">
              AI Synthesis
            </span>
          </div>

          <h2 className="font-headline text-[26px] leading-[32px] font-semibold text-primary">
            {activeReport.title}
          </h2>

          <section id="sec-intro" className="flex flex-col gap-2 scroll-mt-6">
            <h3 className="font-title text-[16px] font-semibold text-primary">1. Introduction</h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {activeReport.introduction}
            </p>
          </section>

          <section id="sec-overview" className="flex flex-col gap-2 pt-4 border-t border-outline scroll-mt-6">
            <h3 className="font-title text-[16px] font-semibold text-primary">
              2. Overview of Selected Papers
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {activeReport.overview}
            </p>
          </section>

          <section id="sec-methods" className="flex flex-col gap-2 pt-4 border-t border-outline scroll-mt-6">
            <h3 className="font-title text-[16px] font-semibold text-primary">
              3. Methodology Comparison
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {activeReport.methodologyComparison}
            </p>
          </section>

          <section id="sec-findings" className="flex flex-col gap-2 pt-4 border-t border-outline scroll-mt-6">
            <h3 className="font-title text-[16px] font-semibold text-primary">4. Key Findings</h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {activeReport.keyFindings}
            </p>
          </section>

          <section id="sec-challenges" className="flex flex-col gap-2 pt-4 border-t border-outline scroll-mt-6">
            <h3 className="font-title text-[16px] font-semibold text-primary">
              5. Research Challenges & Limitations
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {activeReport.challenges}
            </p>
          </section>

          <section id="sec-directions" className="flex flex-col gap-2 pt-4 border-t border-outline scroll-mt-6">
            <h3 className="font-title text-[16px] font-semibold text-primary">
              6. Potential Research Directions
            </h3>
            <p className="font-body text-[14px] leading-[22px] text-on-surface">
              {activeReport.futureDirections}
            </p>
          </section>

          {activeReport.caveats && activeReport.caveats.length > 0 && (
            <section className="flex flex-col gap-2 pt-4 border-t border-brass-astrolabe/40">
              <h3 className="font-title text-[14px] font-semibold text-walnut-desk">
                Important Caveats
              </h3>
              <ul className="list-disc pl-4 space-y-1 font-body text-[12px] text-walnut-desk">
                {activeReport.caveats.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Print-only references list */}
          <section className="hidden print:flex flex-col gap-2 pt-4 border-t border-outline">
            <h3 className="font-title text-[16px] font-semibold text-primary">7. References</h3>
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

        {/* Right: References & Sources */}
        <aside
          id="sec-refs"
          className="no-print lg:col-span-3 lg:sticky lg:top-6 bg-surface-container-low border border-outline rounded-[10px] p-4 flex flex-col gap-4 scroll-mt-6"
        >
          <span className="font-label text-[12px] font-medium text-on-surface-variant tracking-wide">
            References & Sources
          </span>
          <div className="flex flex-col gap-3">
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
                      className="p-3 rounded-md bg-surface-container border border-outline hover:border-primary transition-editorial flex flex-col gap-1"
                    >
                      <span className="font-title text-[13px] font-semibold text-primary leading-snug">
                        [{ref.reference_number}] {ref.title}
                      </span>
                      <span className="font-mono text-[11px] text-walnut-desk underline inline-flex items-center gap-1">
                        <span className="truncate">{ref.doi || ref.paper_id}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </span>
                    </a>
                  );
                })
              : referencedPapers.map((p) => (
                  <a
                    key={p.id}
                    href={getDoiUrl(p.doi)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-md bg-surface-container border border-outline hover:border-primary transition-editorial flex flex-col gap-1"
                  >
                    <span className="font-title text-[13px] font-semibold text-primary leading-snug">
                      {p.comparisonProfile.shortAuthors}
                    </span>
                    <span className="font-mono text-[11px] text-walnut-desk underline inline-flex items-center gap-1">
                      <span className="truncate">{p.venue}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </span>
                  </a>
                ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCiteModal(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-surface-container border border-primary/30 font-label text-[12px] font-medium text-primary hover:border-primary transition-editorial"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Insert Citation from Library</span>
          </button>
        </aside>
      </div>

      {/* Insert Citation Modal */}
      {showCiteModal && (
        <div
          className="no-print fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface-container-low border border-outline rounded-[12px] max-w-lg w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <h3 className="font-headline text-[22px] font-semibold text-primary">
                Insert Citation from Library
              </h3>
              <button
                type="button"
                onClick={() => setShowCiteModal(false)}
                aria-label="Close citation picker"
                className="p-1 text-on-surface-variant hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {unreferencedPapers.length === 0 ? (
              <p className="text-[14px] text-on-surface-variant py-4 text-center">
                All papers from your workspace are already cited in this report.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                {unreferencedPapers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleInsertCitation(p.id)}
                    className="text-left p-3 rounded-md bg-surface-container border border-outline hover:border-primary transition-editorial flex flex-col gap-0.5"
                  >
                    <span className="font-title text-[14px] font-semibold text-primary">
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

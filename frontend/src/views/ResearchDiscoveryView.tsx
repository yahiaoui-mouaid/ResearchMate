import { useMemo, useState } from 'react';
import {
  Search,
  GitCompareArrows,
  ArrowRight,
  BookmarkPlus,
  BookmarkCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { AppRoute, Paper, ResearchProject, WorkflowStepRecordUI } from '../types';
import { WorkflowBar } from '../components/WorkflowBar';

interface ResearchDiscoveryViewProps {
  activeProject: ResearchProject;
  projects: ResearchProject[];
  papers: Paper[];
  selectedCompareIds: string[];
  agentTrace?: WorkflowStepRecordUI[];
  agentWarnings?: string[];
  onToggleCompare: (paperId: string) => void;
  onToggleSave: (paperId: string) => void;
  onOpenPaper: (paperId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onAddDiscoveredPapers: (newPapers: Paper[]) => void;
  onUpdateActiveTopic: (topic: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ResearchDiscoveryView({
  activeProject,
  projects,
  papers,
  selectedCompareIds,
  agentTrace = [],
  agentWarnings = [],
  onToggleCompare,
  onToggleSave,
  onOpenPaper,
  onNavigate,
  onAddDiscoveredPapers,
  onUpdateActiveTopic,
  onNotify,
}: ResearchDiscoveryViewProps) {
  const [searchInput, setSearchInput] = useState(activeProject.title);
  const [yearFilter, setYearFilter] = useState('2021-2026');
  const [fieldFilter, setFieldFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [limitCount, setLimitCount] = useState(10);
  const [previewPaperId, setPreviewPaperId] = useState<string>(papers[0]?.id || '');
  const [targetProjectId, setTargetProjectId] = useState<string>(activeProject.id);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const filteredPapers = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const list = papers.filter((paper) => {
      if (yearFilter === 'last3' && paper.year < 2024) return false;
      if (yearFilter === '2025-2026' && paper.year < 2025) return false;
      if (fieldFilter !== 'ALL' && !paper.field.toLowerCase().includes(fieldFilter.toLowerCase())) {
        return false;
      }
      if (typeFilter !== 'ALL' && paper.paperType !== typeFilter) return false;
      if (q && q !== activeProject.title.toLowerCase()) {
        const hay = `${paper.title} ${paper.authors} ${paper.abstract} ${paper.venue} ${paper.field}`.toLowerCase();
        const words = q.split(/\s+/).filter((w) => w.length > 2);
        if (words.length > 0 && !words.some((w) => hay.includes(w))) return false;
      }
      return true;
    });
    return list.slice(0, limitCount);
  }, [papers, searchInput, yearFilter, fieldFilter, typeFilter, limitCount, activeProject.title]);

  const previewPaper =
    filteredPapers.find((p) => p.id === previewPaperId) ||
    papers.find((p) => p.id === previewPaperId) ||
    filteredPapers[0];

  const handleOpenAlexSearch = async () => {
    const topic = searchInput.trim();
    if (!topic) return;
    onUpdateActiveTopic(topic);
    setIsSearching(true);
    setSearchError(null);
    const effectiveYearFrom =
      yearFilter === '2025-2026'
        ? 2025
        : yearFilter === 'last3'
          ? 2024
          : activeProject.yearFrom;
    const effectiveYearTo = activeProject.yearTo;

    try {
      const res = await fetch('/api/discover-papers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          keywords: activeProject.keywords,
          yearFrom: effectiveYearFrom,
          yearTo: effectiveYearTo,
          field: fieldFilter === 'ALL' ? '' : fieldFilter,
          paperType: typeFilter === 'ALL' ? '' : typeFilter,
          count: Math.min(limitCount, 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to search OpenAlex.');
      }
      if (Array.isArray(data.papers) && data.papers.length > 0) {
        const mapped: Paper[] = data.papers.map(
          (
            p: {
              openAlexId?: string;
              title: string;
              authors: string;
              year: number;
              venue: string;
              doi: string;
              field: string;
              paperType: string;
              citedByCount?: number;
              referencesCount?: number;
              shortSummary: string;
              abstract: string;
            },
            idx: number
          ) => ({
            id: p.openAlexId
              ? `oa-${p.openAlexId.split('/').pop()}`
              : `disc-${Date.now()}-${idx}`,
            title: p.title,
            authors: p.authors,
            year: Number(p.year) || 2025,
            venue: p.venue,
            doi: p.doi,
            field: p.field || 'Interdisciplinary Research',
            paperType:
              p.paperType === 'Journal Article' || p.paperType === 'Conference Paper'
                ? p.paperType
                : 'Preprint',
            collection: 'Clinical Transformers',
            tags: ['openalex'],
            citedByCount: typeof p.citedByCount === 'number' ? p.citedByCount : 0,
            sourceProvider: 'openalex',
            shortSummary: p.shortSummary,
            abstract: p.abstract,
            references: [],
            totalReferencesCount: typeof p.referencesCount === 'number' ? p.referencesCount : 0,
            analysisStatus: 'Needs Review',
            readingStatus: 'To Read',
            saved: false,
            analysis: {
              summary: 'Run "Generate Summary" to synthesize this OpenAlex paper with Gemini.',
              problem: 'Pending AI analysis.',
              methodology: 'Pending AI analysis.',
              dataset: 'Pending AI analysis.',
              mainResults: 'Pending AI analysis.',
              limitations: 'Pending AI analysis.',
              contributions: ['Indexed directly from OpenAlex.'],
            },
            comparisonProfile: {
              shortTitle: p.title.slice(0, 32),
              shortAuthors: `${p.authors.split(',')[0]} (${p.year})`,
              objective: p.shortSummary,
              methodology: 'Pending full analysis',
              dataset: 'See abstract',
              metrics: 'See abstract',
              results: 'Pending full analysis',
              limitations: 'Verify with source paper',
            },
          })
        );
        const existingIds = new Set(papers.map((item) => item.id));
        const uniqueNew = mapped.filter((item) => !existingIds.has(item.id));
        if (uniqueNew.length > 0) {
          onAddDiscoveredPapers(uniqueNew);
          setPreviewPaperId(uniqueNew[0].id);
          onNotify(`Fetched ${uniqueNew.length} real papers from OpenAlex.`, 'success');
        } else {
          setPreviewPaperId(mapped[0].id);
          onNotify('Matching OpenAlex papers are already in your list.', 'info');
        }
      } else {
        onNotify('No OpenAlex papers matched that query and filter set.', 'info');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach OpenAlex.';
      setSearchError(message);
    } finally {
      setIsSearching(false);
    }
  };

  const canCompare = selectedCompareIds.length >= 2;

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-6">
      <WorkflowBar currentStep={2} onNavigate={onNavigate} />

      <header className="flex flex-col gap-3 pb-6 border-b border-brass-astrolabe/40">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-label text-[12px] text-on-surface-variant">
          <button type="button" onClick={() => onNavigate('new-research')} className="hover:text-primary">
            New Research
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-primary font-medium">Discovery Results</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
              {activeProject.title}
            </h1>
            <p className="font-body text-[14px] text-walnut-desk">
              Select the papers whose titles best fit your research, then compare them side-by-side.
            </p>
          </div>
          <span className="font-mono text-[12px] text-walnut-desk tabular-nums shrink-0 whitespace-nowrap">
            {filteredPapers.length} shown · {activeProject.yearFrom}–{activeProject.yearTo}
          </span>
        </div>
      </header>

      {(agentTrace.length > 0 || agentWarnings.length > 0) && (
        <section className="bg-surface-container-low border border-brass-astrolabe/50 rounded-[10px] p-4 flex flex-col gap-3">
          {agentTrace.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {agentTrace.map((item) => (
                <span
                  key={item.step}
                  title={item.detail}
                  className={`px-2.5 py-1 rounded-md font-mono text-[11px] ${
                    item.status === 'completed'
                      ? 'bg-success-container text-on-success-container'
                      : item.status === 'warning'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-surface-container border border-outline text-on-surface-variant'
                  }`}
                >
                  {item.step.replace(/_/g, ' ')}: {item.status}
                </span>
              ))}
            </div>
          )}
          {agentWarnings.length > 0 && (
            <ul className="list-disc pl-4 space-y-0.5 text-[12px] text-walnut-desk">
              {agentWarnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Search & Filters */}
      <div className="bg-surface-container-low border border-outline rounded-[10px] p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-md bg-surface-container border border-outline focus-within:border-primary">
            <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleOpenAlexSearch();
                }
              }}
              aria-label="Search research topic or question"
              className="w-full border-0 bg-transparent p-0 text-[14px] text-on-surface focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleOpenAlexSearch}
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 px-6 py-2 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover disabled:opacity-60 transition-editorial shrink-0 whitespace-nowrap"
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>{isSearching ? 'Searching...' : 'Search OpenAlex'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Publication Year"
            className="px-3 py-2 rounded-md bg-surface-container border border-outline font-label text-[12px] font-medium text-primary"
          >
            <option value="2021-2026">Year: 2021 – 2026</option>
            <option value="last3">Year: Last 3 Years</option>
            <option value="2025-2026">Year: 2025 – 2026</option>
          </select>
          <select
            value={fieldFilter}
            onChange={(e) => setFieldFilter(e.target.value)}
            aria-label="Research Field"
            className="px-3 py-2 rounded-md bg-surface-container border border-outline font-label text-[12px] font-medium text-primary"
          >
            <option value="ALL">Field: All Fields</option>
            <option value="Clinical">Field: Clinical NLP & AI</option>
            <option value="Medical">Field: Medical Informatics</option>
            <option value="Humanities">Field: Digital Humanities</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Paper Type"
            className="px-3 py-2 rounded-md bg-surface-container border border-outline font-label text-[12px] font-medium text-primary"
          >
            <option value="ALL">Type: All Paper Types</option>
            <option value="Journal Article">Type: Journal Article</option>
            <option value="Conference Paper">Type: Conference Paper</option>
            <option value="Preprint">Type: Preprint</option>
          </select>
          <select
            value={limitCount}
            onChange={(e) => setLimitCount(Number(e.target.value))}
            aria-label="Number of Results"
            className="px-3 py-2 rounded-md bg-surface-container border border-outline font-label text-[12px] font-medium text-primary"
          >
            <option value={10}>Results: Top 10</option>
            <option value={25}>Results: Top 25</option>
            <option value={50}>Results: Top 50</option>
          </select>
        </div>

        {searchError && (
          <div className="flex items-start gap-2 px-3 py-2 rounded-md bg-error-container text-on-error-container text-[13px]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      {/* Selection & Compare Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[10px] bg-surface-container-low border-2 border-brass-astrolabe/60">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary font-mono text-[12px] tabular-nums shrink-0">
            {selectedCompareIds.length}
          </span>
          <div className="flex flex-col">
            <span className="font-label text-[14px] font-medium text-primary">
              {selectedCompareIds.length === 1
                ? '1 paper selected — select at least 1 more to compare'
                : `${selectedCompareIds.length} papers selected for comparison`}
            </span>
            <span className="font-body text-[13px] text-walnut-desk">
              Check 2 to 5 relevant paper titles below to run a side-by-side comparison.
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={!canCompare}
          onClick={() => onNavigate('compare')}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover disabled:opacity-50 transition-editorial shrink-0 whitespace-nowrap"
        >
          <GitCompareArrows className="w-[18px] h-[18px]" />
          <span>Compare Selected Papers</span>
          <ArrowRight className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Split Results + Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          {filteredPapers.map((paper) => {
            const isSelected = selectedCompareIds.includes(paper.id);
            const isPreviewed = previewPaper?.id === paper.id;
            return (
              <article
                key={paper.id}
                onClick={() => setPreviewPaperId(paper.id)}
                className={`cursor-pointer rounded-[10px] p-6 flex flex-col gap-3 transition-editorial ${
                  isSelected
                    ? 'bg-surface-container border-2 border-primary'
                    : isPreviewed
                      ? 'bg-surface-container-low border border-primary/50'
                      : 'bg-surface-container-low border border-outline hover:border-primary/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-2 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleCompare(paper.id)}
                      className="w-4 h-4 rounded accent-primary"
                    />
                    <span
                      className={`font-label text-[12px] font-medium ${
                        isSelected ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      Select for comparison
                    </span>
                  </label>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                      {paper.year} · {paper.venue}
                      {typeof paper.citedByCount === 'number'
                        ? ` · ${paper.citedByCount.toLocaleString()} citations`
                        : ''}
                    </span>
                    {paper.sourceProvider === 'openalex' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-label text-[11px] font-medium whitespace-nowrap">
                        OpenAlex
                      </span>
                    ) : paper.matchPercent ? (
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-medium whitespace-nowrap ${
                          paper.matchPercent >= 90
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-faded-velvet-soft text-primary'
                        }`}
                      >
                        {paper.matchPercent}% Match
                      </span>
                    ) : null}
                  </div>
                </div>

                <h2 className="font-title text-[18px] leading-[24px] font-semibold text-primary">
                  {paper.title}
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant">
                  {paper.authors} — {paper.field} · DOI: {paper.doi}
                </p>
                <p className="font-body text-[14px] leading-[22px] text-on-surface">
                  {paper.shortSummary}
                </p>

                {paper.selectionDecision && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-walnut-desk">
                    <span className="px-2 py-0.5 rounded-full bg-surface-container border border-outline">
                      Score: {paper.selectionDecision.relevance_score.toFixed(2)}
                    </span>
                    {!paper.selectionDecision.has_abstract && (
                      <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container">
                        No abstract
                      </span>
                    )}
                    <span className="font-body text-[12px] text-on-surface-variant">
                      {paper.selectionDecision.reason}
                    </span>
                  </div>
                )}

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleSave(paper.id)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border font-label text-[12px] font-medium transition-editorial ${
                      paper.saved
                        ? 'bg-success-container/60 border-success/30 text-on-success-container'
                        : 'bg-surface-container-low border-primary/30 text-primary hover:border-primary'
                    }`}
                  >
                    {paper.saved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" />
                        <span>Saved to Library</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-4 h-4" />
                        <span>Save Paper</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPaper(paper.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-surface-container-low border border-primary/30 font-label text-[12px] font-medium text-primary hover:border-primary transition-editorial"
                  >
                    <span>Analyze Paper</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Right: Sticky Abstract Preview */}
        {previewPaper && (
          <aside className="lg:col-span-5 lg:sticky lg:top-6 bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline">
              <span className="font-label text-[12px] font-medium text-walnut-desk tracking-wide">
                Paper Details
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant truncate">
                DOI: {previewPaper.doi}
              </span>
            </div>

            <h3 className="font-headline text-[22px] leading-[28px] font-semibold text-primary">
              {previewPaper.title}
            </h3>

            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-medium text-primary">
                Abstract Preview
              </span>
              <p className="font-body text-[14px] leading-[22px] text-on-surface">
                {previewPaper.abstract}
              </p>
            </div>

            <div className="pt-4 border-t border-outline flex flex-col gap-3">
              <label htmlFor="target-project" className="font-label text-[12px] font-medium text-primary">
                Target Research Project
              </label>
              <select
                id="target-project"
                value={targetProjectId}
                onChange={(e) => setTargetProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
                <option value="general">General Reading List</option>
              </select>
              <button
                type="button"
                onClick={() => onOpenPaper(previewPaper.id)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover transition-editorial"
              >
                <span>Run Full Paper Analysis</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

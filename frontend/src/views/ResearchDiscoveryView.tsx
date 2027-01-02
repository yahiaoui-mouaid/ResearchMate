import { useMemo, useState } from 'react';
import { apiUrl } from '../config/api';
import {
  Search,
  GitCompareArrows,
  ArrowRight,
  BookmarkPlus,
  BookmarkCheck,
  Loader2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  CheckSquare,
  Square,
  BookOpen,
} from 'lucide-react';
import {
  AppRoute,
  Paper,
  ResearchProject,
  WorkflowStepCompletion,
  WorkflowStepRecordUI,
} from '../types';
import { WorkflowBar } from '../components/WorkflowBar';
import { getDoiUrl } from '../utils/citations';

interface ResearchDiscoveryViewProps {
  activeProject: ResearchProject;
  projects: ResearchProject[];
  papers: Paper[];
  selectedCompareIds: string[];
  completedSteps: WorkflowStepCompletion;
  agentTrace: WorkflowStepRecordUI[];
  agentWarnings: string[];
  onToggleCompare: (paperId: string) => void;
  onToggleSave: (paperId: string) => void;
  onOpenPaper: (paperId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onAddDiscoveredPapers: (papers: Paper[]) => void;
  onUpdateActiveTopic: (topic: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ResearchDiscoveryView({
  activeProject,
  projects,
  papers,
  selectedCompareIds,
  completedSteps,
  agentTrace,
  agentWarnings,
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
    return papers
      .filter((p) => {
        if (yearFilter === '2025-2026' && p.year < 2025) return false;
        if (yearFilter === 'last3' && p.year < 2024) return false;
        if (fieldFilter !== 'ALL' && !p.field.toLowerCase().includes(fieldFilter.toLowerCase())) {
          return false;
        }
        if (typeFilter !== 'ALL' && p.paperType !== typeFilter) return false;
        return true;
      })
      .slice(0, limitCount);
  }, [papers, yearFilter, fieldFilter, typeFilter, limitCount]);

  const previewPaper =
    filteredPapers.find((p) => p.id === previewPaperId) || filteredPapers[0] || papers[0];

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
      const res = await fetch(apiUrl('/api/discover-papers'), {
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
              openAccessUrl?: string | null;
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
            collection: 'General Reading List',
            tags: ['openalex'],
            citedByCount: typeof p.citedByCount === 'number' ? p.citedByCount : 0,
            sourceProvider: 'openalex',
            openAccessUrl: p.openAccessUrl ?? null,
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 flex flex-col gap-6">
      <WorkflowBar currentStep={2} completedSteps={completedSteps} onNavigate={onNavigate} />

      {/* Unified Command Search & Facet Studio */}
      <section className="surface-paper rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk">
              OpenAlex Scholarly Index
            </span>
            <h1 className="font-headline text-[30px] sm:text-[34px] leading-tight font-semibold text-primary">
              {activeProject.title || 'Literature Discovery'}
            </h1>
          </div>
          <span className="px-3 py-1 rounded-full bg-surface-container-low border border-outline font-mono text-[11px] text-walnut-desk tabular-nums self-start sm:self-auto">
            {filteredPapers.length} papers · {activeProject.yearFrom}–{activeProject.yearTo}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-1.5 rounded-2xl bg-surface-container-low border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/30 transition-editorial">
          <div className="flex-1 flex items-center gap-2.5 px-3 py-1.5">
            <Search className="w-4 h-4 text-primary/70 shrink-0" />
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
              placeholder="Search OpenAlex for peer-reviewed papers, methods, or topics..."
              aria-label="Search research topic or question"
              className="w-full bg-transparent text-[14.5px] text-on-surface focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleOpenAlexSearch}
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-ocean-atlas-hover disabled:opacity-60 transition-editorial cursor-pointer shrink-0 whitespace-nowrap"
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>{isSearching ? 'Searching...' : 'Search OpenAlex'}</span>
          </button>
        </div>

        {/* Pill Facet Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Publication Year"
            className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline font-label text-[12px] font-medium text-primary cursor-pointer focus:border-primary focus:outline-none"
          >
            <option value="2021-2026">Year: 2021 – 2026</option>
            <option value="last3">Year: Last 3 Years</option>
            <option value="2025-2026">Year: 2025 – 2026</option>
          </select>
          <select
            value={fieldFilter}
            onChange={(e) => setFieldFilter(e.target.value)}
            aria-label="Research Field"
            className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline font-label text-[12px] font-medium text-primary cursor-pointer focus:border-primary focus:outline-none"
          >
            <option value="ALL">Field: All Fields</option>
            <option value="Machine Learning">Field: Machine Learning</option>
            <option value="Medical">Field: Medical Informatics</option>
            <option value="Computer">Field: Computer Science</option>
            <option value="Humanities">Field: Digital Humanities</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Paper Type"
            className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline font-label text-[12px] font-medium text-primary cursor-pointer focus:border-primary focus:outline-none"
          >
            <option value="ALL">Type: All Types</option>
            <option value="Journal Article">Journal Article</option>
            <option value="Conference Paper">Conference Paper</option>
            <option value="Preprint">Preprint</option>
          </select>
          <select
            value={limitCount}
            onChange={(e) => setLimitCount(Number(e.target.value))}
            aria-label="Number of Results"
            className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline font-label text-[12px] font-medium text-primary cursor-pointer focus:border-primary focus:outline-none"
          >
            <option value={10}>Top 10</option>
            <option value={25}>Top 25</option>
            <option value={50}>Top 50</option>
          </select>
        </div>

        {searchError && (
          <div className="flex items-start gap-2 px-4 py-3 rounded-2xl bg-error-container text-on-error-container text-[13px]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}
      </section>

      {(agentTrace.length > 0 || agentWarnings.length > 0) && (
        <section className="surface-ivory rounded-2xl p-4 border border-brass-astrolabe/50 flex flex-col gap-2.5">
          {agentTrace.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-walnut-desk mr-1">
                <Sparkles className="w-3 h-3 text-brass-astrolabe" />
                Agent Trace
              </span>
              {agentTrace.map((item) => (
                <span
                  key={item.step}
                  title={item.detail}
                  className={`px-2.5 py-0.5 rounded-full font-mono text-[10.5px] ${
                    item.status === 'completed'
                      ? 'bg-success-container text-on-success-container'
                      : item.status === 'warning'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-surface-container border border-outline text-on-surface-variant'
                  }`}
                >
                  {item.step.replace(/_/g, ' ')}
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

      {/* Split Master-Detail Workbench */}
      {filteredPapers.length === 0 ? (
        <div className="surface-ivory rounded-3xl p-12 text-center flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </span>
          <h2 className="font-headline text-[26px] font-semibold text-primary">
            Ready to search OpenAlex
          </h2>
          <p className="font-body text-[14px] text-on-surface-variant max-w-md">
            Enter a research topic above and click <strong>Search OpenAlex</strong> to retrieve peer-reviewed papers with abstracts and DOIs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Paper Cards Stream (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            {filteredPapers.map((paper) => {
              const isSelected = selectedCompareIds.includes(paper.id);
              const isPreviewed = previewPaper?.id === paper.id;
              return (
                <article
                  key={paper.id}
                  onClick={() => setPreviewPaperId(paper.id)}
                  className={`cursor-pointer rounded-2xl p-5 flex flex-col gap-3 transition-editorial ${
                    isSelected
                      ? 'bg-surface-container border-2 border-primary border-l-[6px] shadow-md'
                      : isPreviewed
                        ? 'surface-paper border-brass-astrolabe shadow-md'
                        : 'surface-ivory hover:bg-surface-container hover:border-primary/45'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCompare(paper.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-[11.5px] font-semibold transition-editorial cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container border border-outline text-on-surface-variant hover:border-primary hover:text-primary'
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-brass-astrolabe" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                      <span>{isSelected ? 'Selected' : 'Compare'}</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[11px] text-walnut-desk tabular-nums">
                        {paper.year} · {paper.citedByCount ?? 0} cites
                      </span>
                      {paper.sourceProvider === 'openalex' && (
                        <span className="px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[10.5px] font-semibold">
                          OpenAlex
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-title text-[17px] leading-snug font-semibold text-primary">
                      {paper.title}
                    </h2>
                    <p className="font-mono text-[11.5px] text-on-surface-variant mt-1">
                      {paper.authors} · {paper.venue}
                    </p>
                  </div>

                  <p className="font-body text-[13.5px] leading-[21px] text-on-surface line-clamp-3">
                    {paper.shortSummary}
                  </p>

                  {paper.selectionDecision && (
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low border border-outline text-[11.5px]">
                      <span className="font-mono font-semibold text-primary">
                        Score {paper.selectionDecision.relevance_score.toFixed(2)}
                      </span>
                      <span className="text-on-surface-variant">
                        {paper.selectionDecision.reason}
                      </span>
                    </div>
                  )}

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="pt-3 border-t border-outline/80 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleSave(paper.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-label text-[12px] font-semibold transition-editorial cursor-pointer ${
                        paper.saved
                          ? 'bg-success-container text-on-success-container border-success/30'
                          : 'bg-surface-container border-outline text-primary hover:border-primary'
                      }`}
                    >
                      {paper.saved ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenPaper(paper.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary/8 text-primary font-label text-[12px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                    >
                      <span>Analyze Paper</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right: Sticky Scholarly Dossier Inspector (5 cols) */}
          {previewPaper && (
            <aside className="lg:col-span-5 lg:sticky lg:top-24 surface-paper rounded-3xl overflow-hidden border-t-4 border-t-primary">
              <div className="p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk">
                    Paper Dossier
                  </span>
                  {previewPaper.doi && (
                    <a
                      href={getDoiUrl(previewPaper.doi)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-primary hover:underline truncate max-w-[220px]"
                    >
                      <span className="truncate">{previewPaper.doi}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                <h3 className="font-headline text-[24px] leading-snug font-semibold text-primary">
                  {previewPaper.title}
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-surface-container-low border border-outline p-2.5 text-center">
                    <p className="font-mono text-[10px] uppercase text-on-surface-variant">Year</p>
                    <p className="font-mono text-[14px] font-semibold text-primary tabular-nums mt-0.5">
                      {previewPaper.year}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-container-low border border-outline p-2.5 text-center">
                    <p className="font-mono text-[10px] uppercase text-on-surface-variant">Citations</p>
                    <p className="font-mono text-[14px] font-semibold text-primary tabular-nums mt-0.5">
                      {previewPaper.citedByCount ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-container-low border border-outline p-2.5 text-center">
                    <p className="font-mono text-[10px] uppercase text-on-surface-variant">Type</p>
                    <p className="font-label text-[11px] font-semibold text-primary truncate mt-1">
                      {previewPaper.paperType.split(' ')[0]}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Abstract
                  </span>
                  <div className="max-h-56 overflow-y-auto pr-1 font-body text-[13.5px] leading-[22px] text-on-surface">
                    {previewPaper.abstract}
                  </div>
                </div>

                <div className="pt-4 border-t border-outline flex flex-col gap-3">
                  <label htmlFor="target-project" className="font-label text-[12px] font-semibold text-primary">
                    Assign to Research Project
                  </label>
                  <select
                    id="target-project"
                    value={targetProjectId}
                    onChange={(e) => setTargetProjectId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline text-[13px] text-on-surface"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title || 'Untitled Project'}
                      </option>
                    ))}
                    <option value="general">General Reading List</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onOpenPaper(previewPaper.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-brass-astrolabe" />
                    <span>Run Full Paper Analysis</span>
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Floating Bottom Compare Dock */}
      {selectedCompareIds.length > 0 && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl animate-editorial-in">
          <div className="surface-ocean rounded-full px-4 sm:px-6 py-3 border border-brass-astrolabe/50 text-on-primary flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-full bg-brass-astrolabe text-primary font-mono text-[13px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                {selectedCompareIds.length}
              </span>
              <div className="min-w-0">
                <p className="font-label text-[13px] font-semibold truncate">
                  {selectedCompareIds.length === 1
                    ? 'Select 1 more paper to compare'
                    : `${selectedCompareIds.length} papers ready for side-by-side matrix`}
                </p>
                <p className="hidden sm:block font-mono text-[10.5px] text-on-primary/70">
                  Compare 2–5 studies with grounded Gemini extraction
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!canCompare}
              onClick={() => onNavigate('compare')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brass-astrolabe text-primary font-label text-[12.5px] font-semibold hover:bg-brass-astrolabe-soft disabled:opacity-45 transition-editorial cursor-pointer shrink-0 whitespace-nowrap"
            >
              <GitCompareArrows className="w-4 h-4" />
              <span>Compare</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

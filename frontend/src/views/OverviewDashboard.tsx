import { useState } from 'react';
import {
  Plus,
  BookOpen,
  FolderOpen,
  FileText,
  ArrowRight,
  Archive,
  RotateCcw,
  Sparkles,
  GitCompareArrows,
  Search,
  Bookmark,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Scale,
  Compass,
} from 'lucide-react';
import { AppRoute, Paper, ProjectSnapshot, ResearchProject, ResearchReport } from '../types';

interface OverviewDashboardProps {
  projects: ResearchProject[];
  activeProjectId: string;
  projectSnapshots: Record<string, ProjectSnapshot>;
  papers: Paper[];
  reports: ResearchReport[];
  onNavigate: (route: AppRoute) => void;
  onStartNewResearch: () => void;
  onOpenProject: (project: ResearchProject, targetRoute?: AppRoute) => void;
  onOpenPaper: (paperId: string) => void;
  onToggleArchiveProject: (projectId: string) => void;
}

export function OverviewDashboard({
  projects,
  activeProjectId,
  projectSnapshots,
  papers,
  reports,
  onNavigate,
  onStartNewResearch,
  onOpenProject,
  onOpenPaper,
  onToggleArchiveProject,
}: OverviewDashboardProps) {
  const [filter, setFilter] = useState<'active' | 'archived'>('active');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (projects[0]) initial[projects[0].id] = true;
    return initial;
  });

  const activeProjects = projects.filter((p) => !p.archived);
  const archivedProjects = projects.filter((p) => p.archived);
  const visibleProjects = filter === 'active' ? activeProjects : archivedProjects;

  const analyzedTotal = papers.filter((p) => p.analysisStatus === 'Analyzed').length;
  const savedTotal = papers.filter((p) => p.saved).length;

  // Count all reports across every saved research project
  const allReportsCount = (() => {
    const ids = new Set<string>();
    reports.forEach((r) => ids.add(r.id));
    Object.values(projectSnapshots).forEach((s) => s.reports.forEach((r) => ids.add(r.id)));
    return ids.size;
  })();

  const recentPapers = papers.slice(0, 6);

  const toggleExpand = (projectId: string) => {
    setExpandedIds((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const getProjectStatusClass = (status: ResearchProject['status']) => {
    if (status === 'Active Synthesis') {
      return 'bg-success-container text-on-success-container';
    }
    if (status === 'Report Drafted') {
      return 'bg-warning-container text-on-warning-container';
    }
    return 'bg-faded-velvet-soft text-primary';
  };

  const getPaperStatusClass = (status: Paper['analysisStatus']) => {
    if (status === 'Analyzed') {
      return 'bg-success-container text-on-success-container';
    }
    if (status === 'In Progress') {
      return 'bg-warning-container text-on-warning-container';
    }
    return 'bg-faded-velvet-soft text-primary';
  };

  const quickActions: Array<{
    label: string;
    caption: string;
    route: AppRoute;
    icon: typeof Search;
  }> = [
    { label: 'Discover', caption: 'Search OpenAlex', route: 'discovery', icon: Search },
    { label: 'Compare', caption: 'Side-by-side matrix', route: 'compare', icon: GitCompareArrows },
    { label: 'Reports', caption: 'Synthesis studio', route: 'reports', icon: FileText },
    { label: 'Library', caption: `${savedTotal} saved`, route: 'library', icon: Bookmark },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* Hero Ocean Atlas Command Banner */}
      <section className="relative overflow-hidden surface-ocean rounded-3xl p-7 sm:p-10 text-on-primary border border-brass-astrolabe/35">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full border border-brass-astrolabe/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-24 w-64 h-64 rounded-full bg-brass-astrolabe/10 blur-2xl"
        />

        <div className="relative z-10 flex flex-col gap-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-white/10 border border-brass-astrolabe/35 font-mono text-[11px] uppercase tracking-wider text-brass-astrolabe">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Scholarly Workspace</span>
              </span>
              <h1 className="font-headline text-[36px] sm:text-[44px] leading-[1.08] font-semibold text-on-primary">
                Welcome back, Researcher
              </h1>
              <p className="font-body text-[15px] text-on-primary/80">
                Inspect every previous inquiry with its papers, plan, comparison, and report — or launch a fresh investigation.
              </p>
            </div>

            <button
              type="button"
              onClick={onStartNewResearch}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-brass-astrolabe text-primary font-label text-[14px] font-semibold hover:bg-brass-astrolabe-soft shadow-md transition-editorial shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Start New Research</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Integrated Glass KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-6 border-t border-white/12">
            {[
              { label: 'Analyzed Papers', value: analyzedTotal, sub: `${papers.length} total`, icon: BookOpen },
              { label: 'Research Projects', value: projects.length, sub: `${activeProjects.length} active`, icon: FolderOpen },
              { label: 'Saved in Library', value: savedTotal, sub: 'Across all projects', icon: Bookmark },
              { label: 'Reports Authored', value: allReportsCount, sub: reports[0]?.savedAt || 'Ready to publish', icon: FileText },
            ].map(({ label, value, sub, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl bg-white/8 border border-white/12 px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-on-primary/65">
                    {label}
                  </p>
                  <p className="font-headline text-[30px] leading-none font-semibold text-on-primary tabular-nums mt-1">
                    {value}
                  </p>
                  <p className="font-mono text-[11px] text-brass-astrolabe/90 mt-1">{sub}</p>
                </div>
                <span className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-brass-astrolabe" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main 12-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: All Previous Researches with Full Inspectable Details (8 cols) */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[28px] leading-tight font-semibold text-primary">
                Previous Researches
              </h2>
              <p className="font-body text-[13px] text-on-surface-variant">
                Expand any research to inspect its plan, papers, synthesis, and generated report — or reopen it.
              </p>
            </div>
            <div className="inline-flex p-1 rounded-full bg-surface-container-low border border-outline">
              <button
                type="button"
                onClick={() => setFilter('active')}
                className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold transition-editorial cursor-pointer ${
                  filter === 'active'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Active ({activeProjects.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('archived')}
                className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold transition-editorial cursor-pointer ${
                  filter === 'archived'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Archived ({archivedProjects.length})
              </button>
            </div>
          </div>

          {visibleProjects.length === 0 ? (
            <div className="surface-ivory rounded-3xl p-10 text-center flex flex-col items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <FolderOpen className="w-6 h-6" />
              </span>
              <h3 className="font-headline text-[24px] font-semibold text-primary">
                {filter === 'active' ? 'No researches recorded yet' : 'No archived researches'}
              </h3>
              <p className="font-body text-[14px] text-on-surface-variant max-w-md">
                {filter === 'active'
                  ? 'Start a new research inquiry to generate an AI plan, discover OpenAlex papers, and compile a comparative report.'
                  : 'Archived researches will appear here with all their saved details.'}
              </p>
              {filter === 'active' && (
                <button
                  type="button"
                  onClick={onStartNewResearch}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-brass-astrolabe" />
                  <span>Start New Research</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {visibleProjects.map((proj) => {
                const snap = projectSnapshots[proj.id];
                const projPapers = snap?.papers || [];
                const projReports = snap?.reports || [];
                const projPlan = snap?.researchPlan || null;
                const projComp = snap?.comparisonSynthesis;
                const hasComparison = Boolean(
                  projComp?.similarities?.trim() ||
                    (projComp?.agentComparison?.dimensions?.length ?? 0) > 0
                );
                const isExpanded = Boolean(expandedIds[proj.id]);
                const isCurrentActive = proj.id === activeProjectId;

                return (
                  <article
                    key={proj.id}
                    className={`surface-paper rounded-3xl overflow-hidden transition-editorial ${
                      isCurrentActive
                        ? 'border-2 border-primary/50 border-t-4 border-t-brass-astrolabe'
                        : 'hover:border-primary/40'
                    }`}
                  >
                    {/* Summary Header */}
                    <div className="p-6 flex flex-col gap-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex flex-col gap-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold ${getProjectStatusClass(
                                proj.status
                              )}`}
                            >
                              {proj.status}
                            </span>
                            {isCurrentActive && (
                              <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-mono text-[10px] uppercase">
                                Currently Open
                              </span>
                            )}
                            <span className="font-mono text-[11px] text-on-surface-variant">
                              {proj.dateLabel} · {proj.yearFrom}–{proj.yearTo}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleExpand(proj.id)}
                            className="text-left font-headline text-[25px] leading-snug font-semibold text-primary hover:text-ocean-atlas-active transition-editorial cursor-pointer"
                          >
                            {proj.title || 'Untitled Research Project'}
                          </button>

                          {proj.questions && (
                            <p className="font-body text-[13.5px] text-walnut-desk line-clamp-2">
                              {proj.questions}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleArchiveProject(proj.id)}
                            title={proj.archived ? 'Restore research' : 'Archive research'}
                            className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-parchment/70 transition-editorial cursor-pointer"
                          >
                            {proj.archived ? (
                              <RotateCcw className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleExpand(proj.id)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline text-primary font-label text-[12px] font-semibold hover:border-primary transition-editorial cursor-pointer"
                          >
                            <span>{isExpanded ? 'Hide Details' : 'Full Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Quick Metadata & Stage Pills */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-walnut-desk">
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline">
                            {projPapers.length || proj.paperCount} papers
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline">
                            {projPapers.filter((p) => p.analysisStatus === 'Analyzed').length} analyzed
                          </span>
                          {hasComparison && (
                            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container">
                              Comparison ready
                            </span>
                          )}
                          {projReports.length > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container">
                              {projReports.length} report{projReports.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>

                        {/* Direct Jump Buttons */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj, 'new-research')}
                            className="px-3 py-1 rounded-full bg-surface-container-low border border-outline text-primary font-label text-[11.5px] font-semibold hover:border-primary cursor-pointer"
                          >
                            Formulate
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj, 'discovery')}
                            className="px-3 py-1 rounded-full bg-surface-container-low border border-outline text-primary font-label text-[11.5px] font-semibold hover:border-primary cursor-pointer"
                          >
                            Papers
                          </button>
                          {projPapers.length >= 2 && (
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj, 'compare')}
                              className="px-3 py-1 rounded-full bg-surface-container-low border border-outline text-primary font-label text-[11.5px] font-semibold hover:border-primary cursor-pointer"
                            >
                              Compare
                            </button>
                          )}
                          {projReports.length > 0 && (
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj, 'reports')}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-on-primary font-label text-[11.5px] font-semibold hover:bg-ocean-atlas-hover cursor-pointer"
                            >
                              <span>Report</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Full Research Dossier */}
                    {isExpanded && (
                      <div className="bg-surface-container-low/85 border-t border-outline p-6 flex flex-col gap-5 animate-editorial-in">
                        {/* Scope: Keywords, Disciplines, Access */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
                          <div className="flex flex-col gap-1.5">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-walnut-desk">
                              Keywords
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {proj.keywords.length > 0 ? (
                                proj.keywords.map((kw) => (
                                  <span
                                    key={kw}
                                    className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[11px] text-primary"
                                  >
                                    {kw}
                                  </span>
                                ))
                              ) : (
                                <span className="text-on-surface-variant">None specified</span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-walnut-desk">
                              Disciplines & Access
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline font-label text-[11px] text-walnut-desk">
                                {proj.accessFilter}
                              </span>
                              {proj.disciplines.map((d) => (
                                <span
                                  key={d}
                                  className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-label text-[11px] font-medium"
                                >
                                  {d}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* AI Research Plan */}
                        {projPlan && (
                          <div className="rounded-2xl bg-surface-container border border-outline p-4 flex flex-col gap-2">
                            <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-primary">
                              <Compass className="w-3.5 h-3.5 text-brass-astrolabe" />
                              <span>AI Research Plan</span>
                            </div>
                            <p className="font-body text-[13px] text-on-surface">
                              {projPlan.interpreted_research_question}
                            </p>
                            {projPlan.suggested_search_queries.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {projPlan.suggested_search_queries.map((q) => (
                                  <span
                                    key={q}
                                    className="px-2 py-0.5 rounded-lg bg-surface-container-low border border-outline font-mono text-[10.5px] text-walnut-desk"
                                  >
                                    {q}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Retrieved Papers List */}
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10.5px] uppercase tracking-wider text-walnut-desk">
                              Retrieved Papers ({projPapers.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj, 'discovery')}
                              className="font-label text-[11.5px] font-semibold text-primary hover:underline cursor-pointer"
                            >
                              Open in Discovery →
                            </button>
                          </div>

                          {projPapers.length === 0 ? (
                            <p className="font-body text-[12.5px] text-on-surface-variant">
                              No papers saved under this inquiry yet.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 gap-2">
                              {projPapers.map((paper) => (
                                <button
                                  key={paper.id}
                                  type="button"
                                  onClick={() => onOpenPaper(paper.id)}
                                  className="w-full text-left p-3 rounded-xl bg-surface-container border border-outline hover:border-primary transition-editorial flex items-start justify-between gap-3 cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <p className="font-title text-[13px] font-semibold text-primary leading-snug">
                                      {paper.title}
                                    </p>
                                    <p className="font-mono text-[11px] text-on-surface-variant truncate mt-0.5">
                                      {paper.authors} · {paper.venue} ({paper.year})
                                      {typeof paper.citedByCount === 'number'
                                        ? ` · ${paper.citedByCount} citations`
                                        : ''}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-label text-[10px] font-semibold shrink-0 ${getPaperStatusClass(
                                      paper.analysisStatus
                                    )}`}
                                  >
                                    {paper.analysisStatus}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Comparison Synthesis Preview */}
                        {hasComparison && projComp && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-surface-container border border-outline p-4 flex flex-col gap-1">
                              <span className="inline-flex items-center gap-1 font-label text-[11.5px] font-semibold text-success">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Key Similarities
                              </span>
                              <p className="font-body text-[12.5px] leading-relaxed text-on-surface line-clamp-3">
                                {projComp.similarities}
                              </p>
                            </div>
                            <div className="rounded-2xl bg-surface-container border border-outline p-4 flex flex-col gap-1">
                              <span className="inline-flex items-center gap-1 font-label text-[11.5px] font-semibold text-walnut-desk">
                                <Scale className="w-3.5 h-3.5" />
                                Key Differences
                              </span>
                              <p className="font-body text-[12.5px] leading-relaxed text-on-surface line-clamp-3">
                                {projComp.differences}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Generated Reports Preview */}
                        {projReports.length > 0 && (
                          <div className="rounded-2xl bg-surface-container border border-brass-astrolabe/55 p-4 flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-primary">
                                <FileText className="w-3.5 h-3.5 text-brass-astrolabe" />
                                Generated Report
                              </span>
                              <button
                                type="button"
                                onClick={() => onOpenProject(proj, 'reports')}
                                className="font-label text-[11.5px] font-semibold text-primary hover:underline cursor-pointer"
                              >
                                Read Full Report →
                              </button>
                            </div>
                            <p className="font-headline text-[19px] font-semibold text-primary">
                              {projReports[0].title}
                            </p>
                            <p className="font-body text-[12.5px] leading-relaxed text-on-surface-variant line-clamp-3">
                              {projReports[0].introduction}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Quick Launch & All Workspace Literature (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map(({ label, caption, route, icon: Icon }) => (
              <button
                key={route}
                type="button"
                onClick={() => onNavigate(route)}
                className="surface-ivory rounded-2xl p-4 text-left flex flex-col gap-2 hover:border-primary/50 hover:-translate-y-0.5 transition-editorial cursor-pointer group"
              >
                <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-on-primary flex items-center justify-center transition-editorial">
                  <Icon className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-title text-[14px] font-semibold text-primary">{label}</p>
                  <p className="font-mono text-[11px] text-on-surface-variant">{caption}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="surface-paper rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[22px] font-semibold text-primary">
                Recent Literature
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="font-label text-[12px] font-semibold text-walnut-desk hover:text-primary cursor-pointer"
              >
                View all →
              </button>
            </div>

            {recentPapers.length === 0 ? (
              <p className="font-body text-[13px] text-on-surface-variant py-6 text-center">
                No papers retrieved yet. Click Start New Research above.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {recentPapers.map((paper) => (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => onOpenPaper(paper.id)}
                    className="w-full text-left p-3.5 rounded-2xl bg-surface-container-low border border-outline/80 hover:border-primary/50 transition-editorial flex items-start justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-title text-[13px] font-semibold text-primary group-hover:underline line-clamp-2">
                        {paper.title}
                      </p>
                      <p className="font-mono text-[11px] text-on-surface-variant truncate mt-1">
                        {paper.authors} · {paper.year}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-label text-[10px] font-semibold shrink-0 ${getPaperStatusClass(
                        paper.analysisStatus
                      )}`}
                    >
                      {paper.analysisStatus}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

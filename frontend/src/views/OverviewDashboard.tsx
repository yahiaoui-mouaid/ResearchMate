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
} from 'lucide-react';
import { AppRoute, Paper, ResearchProject, ResearchReport } from '../types';

interface OverviewDashboardProps {
  projects: ResearchProject[];
  papers: Paper[];
  reports: ResearchReport[];
  onNavigate: (route: AppRoute) => void;
  onOpenProject: (project: ResearchProject) => void;
  onOpenPaper: (paperId: string) => void;
  onToggleArchiveProject: (projectId: string) => void;
}

export function OverviewDashboard({
  projects,
  papers,
  reports,
  onNavigate,
  onOpenProject,
  onOpenPaper,
  onToggleArchiveProject,
}: OverviewDashboardProps) {
  const [filter, setFilter] = useState<'active' | 'archived'>('active');

  const activeProjects = projects.filter((p) => !p.archived);
  const archivedProjects = projects.filter((p) => p.archived);
  const visibleProjects = filter === 'active' ? activeProjects : archivedProjects;

  const analyzedTotal = papers.filter((p) => p.analysisStatus === 'Analyzed').length;
  const savedTotal = papers.filter((p) => p.saved).length;
  const recentPapers = papers.slice(0, 5);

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
                From research papers to grounded, citation-verified insights.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('new-research')}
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
              { label: 'Analyzed Papers', value: analyzedTotal, sub: `${papers.length} retrieved`, icon: BookOpen },
              { label: 'Research Projects', value: projects.length, sub: `${activeProjects.length} active`, icon: FolderOpen },
              { label: 'Saved in Library', value: savedTotal, sub: 'Ready to cite', icon: Bookmark },
              { label: 'Reports Authored', value: reports.length, sub: reports[0]?.savedAt || 'No drafts yet', icon: FileText },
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
        {/* Left: Projects Studio (7 cols) */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[28px] leading-tight font-semibold text-primary">
                Research Projects
              </h2>
              <p className="font-body text-[13px] text-on-surface-variant">
                Resume an active literature review or archive completed inquiries.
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
                {filter === 'active' ? 'No active inquiries yet' : 'No archived projects'}
              </h3>
              <p className="font-body text-[14px] text-on-surface-variant max-w-md">
                {filter === 'active'
                  ? 'Launch a new research topic to generate an AI plan, discover OpenAlex papers, and build a comparative report.'
                  : 'Archived research projects will appear here.'}
              </p>
              {filter === 'active' && (
                <button
                  type="button"
                  onClick={() => onNavigate('new-research')}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-brass-astrolabe" />
                  <span>Create First Inquiry</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleProjects.map((proj) => (
                <article
                  key={proj.id}
                  className="surface-paper rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-primary/45 hover:-translate-y-0.5 transition-editorial"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold ${getProjectStatusClass(
                          proj.status
                        )}`}
                      >
                        {proj.status}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {proj.dateLabel}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="text-left font-headline text-[21px] leading-snug font-semibold text-primary hover:text-ocean-atlas-active transition-editorial cursor-pointer"
                    >
                      {proj.title || 'Untitled Research Project'}
                    </button>

                    {proj.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {proj.keywords.slice(0, 3).map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline font-mono text-[10px] text-walnut-desk"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-outline flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-walnut-desk tabular-nums">
                      {proj.paperCount} papers · {proj.yearFrom}–{proj.yearTo}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleArchiveProject(proj.id)}
                        title={proj.archived ? 'Restore project' : 'Archive project'}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-parchment/60 transition-editorial cursor-pointer"
                      >
                        {proj.archived ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/8 text-primary font-label text-[12px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right: Quick Launch & Recent Literature Feed (5 cols) */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          {/* Quick Launch 2x2 Tile Grid */}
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

          {/* Recent Literature Feed */}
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
                No papers retrieved yet. Start a search in New Research.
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
                      <p className="font-title text-[13.5px] font-semibold text-primary group-hover:underline line-clamp-2">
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

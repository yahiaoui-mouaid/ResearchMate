import { useState } from 'react';
import {
  Plus,
  BookOpen,
  FolderOpen,
  FileText,
  ArrowRight,
  Archive,
  RotateCcw,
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

  const analyzedTotal = 141 + papers.filter((p) => p.analysisStatus === 'Analyzed').length;
  const recentTablePapers = papers.slice(-4).reverse();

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

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-8">
      {/* Welcome Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] tracking-[-0.25px] font-semibold text-primary">
            Welcome back, Researcher!
          </h1>
          <p className="font-body text-[16px] leading-6 text-walnut-desk">
            From Research Papers to Research Insights.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('new-research')}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium transition-editorial hover:bg-ocean-atlas-hover active:bg-ocean-atlas-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe focus-visible:ring-offset-2 focus-visible:ring-offset-surface shrink-0 whitespace-nowrap"
        >
          <Plus className="w-[18px] h-[18px]" />
          <span>Start New Research</span>
        </button>
      </header>

      {/* Research Statistics */}
      <section aria-labelledby="stats-heading" className="flex flex-col gap-4">
        <h2 id="stats-heading" className="sr-only">
          Research Statistics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="h-full bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-label text-[14px] font-medium text-on-surface-variant">
                Total Papers Analyzed
              </h3>
              <BookOpen className="w-5 h-5 text-primary shrink-0" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="font-headline text-[36px] leading-none font-semibold text-primary tabular-nums">
                {analyzedTotal}
              </p>
              <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                +12 this month
              </span>
            </div>
          </article>

          <article className="h-full bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-label text-[14px] font-medium text-on-surface-variant">
                Research Projects
              </h3>
              <FolderOpen className="w-5 h-5 text-primary shrink-0" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="font-headline text-[36px] leading-none font-semibold text-primary tabular-nums">
                {projects.length + 1}
              </p>
              <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                {activeProjects.filter((p) => p.status === 'Active Synthesis').length + 1} in synthesis
              </span>
            </div>
          </article>

          <article className="h-full bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-label text-[14px] font-medium text-on-surface-variant">
                Reports Generated
              </h3>
              <FileText className="w-5 h-5 text-primary shrink-0" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="font-headline text-[36px] leading-none font-semibold text-primary tabular-nums">
                {18 + reports.length}
              </p>
              <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                Last: {reports[0]?.savedAt || '2 days ago'}
              </span>
            </div>
          </article>
        </div>
      </section>

      {/* Recent Research Projects */}
      <section aria-labelledby="recent-research-heading" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2
            id="recent-research-heading"
            className="font-headline text-[26px] leading-[32px] font-semibold text-primary"
          >
            Recent Research
          </h2>
          <div
            className="inline-flex items-center gap-1 bg-surface-container-low border border-outline rounded-md p-1 self-start sm:self-auto"
            role="tablist"
            aria-label="Filter projects"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'active'}
              onClick={() => setFilter('active')}
              className={`px-3 py-1 rounded-sm font-label text-[12px] font-medium transition-editorial whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe ${
                filter === 'active'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              Active ({activeProjects.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'archived'}
              onClick={() => setFilter('archived')}
              className={`px-3 py-1 rounded-sm font-label text-[12px] font-medium transition-editorial whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe ${
                filter === 'archived'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              Archived ({archivedProjects.length})
            </button>
          </div>
        </div>

        {visibleProjects.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {visibleProjects.map((project) => (
              <article
                key={project.id}
                className="group h-full bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col justify-between gap-4 transition-editorial hover:bg-surface-container hover:border-primary/40"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {project.dateLabel}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-[11px] font-medium whitespace-nowrap ${getProjectStatusClass(
                        project.status
                      )}`}
                    >
                      {project.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenProject(project)}
                    className="text-left font-title text-[16px] leading-[22px] font-semibold text-primary group-hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe rounded-sm"
                  >
                    {project.title}
                  </button>
                </div>

                <div className="pt-3 border-t border-outline flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                    {project.paperCount} papers
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleArchiveProject(project.id)}
                      title={project.archived ? 'Restore project' : 'Archive project'}
                      aria-label={project.archived ? 'Restore project' : 'Archive project'}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-parchment/60 transition-editorial"
                    >
                      {project.archived ? (
                        <RotateCcw className="w-4 h-4" />
                      ) : (
                        <Archive className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenProject(project)}
                      aria-label={`Open ${project.title}`}
                      className="p-1.5 rounded-md text-primary hover:bg-parchment/60 transition-editorial"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-surface-container-low border border-outline rounded-[10px] p-8 flex flex-col items-center text-center gap-3">
            <Archive className="w-7 h-7 text-walnut-desk" />
            <h3 className="font-headline text-[22px] font-semibold text-primary">
              No archived projects yet
            </h3>
            <p className="font-body text-[14px] text-on-surface-variant max-w-md">
              Completed research workspaces and finalized synthesis reports will be preserved here for future citation.
            </p>
          </div>
        )}
      </section>

      {/* Recently Analyzed Papers Table */}
      <section aria-labelledby="recent-papers-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="recent-papers-heading"
            className="font-headline text-[26px] leading-[32px] font-semibold text-primary"
          >
            Recently Analyzed Papers
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-surface-container-low text-primary border border-primary/30 font-label text-[14px] font-medium transition-editorial hover:bg-surface-container hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe shrink-0 whitespace-nowrap"
          >
            View All
          </button>
        </div>

        <div className="bg-surface-container border border-outline rounded-[10px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline">
                  <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                    Paper title
                  </th>
                  <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                    Authors
                  </th>
                  <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                    Year
                  </th>
                  <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                    Journal / Conference
                  </th>
                  <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {recentTablePapers.map((paper) => (
                  <tr
                    key={paper.id}
                    onClick={() => onOpenPaper(paper.id)}
                    className="cursor-pointer transition-editorial hover:bg-surface-container-low"
                  >
                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-title text-[15px] font-semibold text-primary">
                          {paper.title}
                        </span>
                        <span className="font-mono text-[12px] text-on-surface-variant">
                          DOI: {paper.doi}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-body text-[14px] text-on-surface whitespace-nowrap">
                        {paper.authors}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                        {paper.year}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-body text-[14px] text-on-surface-variant whitespace-nowrap">
                        {paper.venue}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-3 py-0.5 rounded-full font-label text-[12px] font-medium whitespace-nowrap ${getPaperStatusClass(
                          paper.analysisStatus
                        )}`}
                      >
                        {paper.analysisStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="font-body text-[12px] text-on-surface-variant">
          AI-generated analysis statuses — verify key methodological claims against the original source papers.
        </p>
      </section>
    </div>
  );
}

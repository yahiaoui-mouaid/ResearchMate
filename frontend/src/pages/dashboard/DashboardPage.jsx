export function DashboardPage({
  inquiry,
  savedPapers = [],
  selectedPaperIds = [],
  report,
  onNavigate,
  onAnalyzePaper,
}) {
  const stats = [
    {
      label: 'Saved Papers',
      value: savedPapers.length,
      icon: 'menu_book',
      action: () => onNavigate('library'),
    },
    {
      label: 'Selected to Compare',
      value: selectedPaperIds.length,
      icon: 'compare_arrows',
      action: () => onNavigate('compare'),
    },
    {
      label: 'Active Report Sections',
      value: report?.sections?.length ?? 0,
      icon: 'description',
      action: () => onNavigate('reports'),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-4 pb-space-6 border-b border-brass-astrolabe/40">
        <div>
          <span className="font-mono text-mono-sm uppercase tracking-wider text-walnut-desk">
            Scholarly Workbench
          </span>
          <h1 className="font-headline text-headline-lg text-primary mt-space-1">
            Research Overview
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-space-1">
            Track your active inquiry, saved bibliography, comparisons, and draft synthesis.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('new-research')}
          className="inline-flex items-center gap-space-2 px-space-4 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            edit_document
          </span>
          <span>New Research</span>
        </button>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-space-4">
        {stats.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="text-left p-space-6 rounded-card bg-surface-container border border-outline shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-primary transition-all duration-150 cursor-pointer flex items-start justify-between gap-space-4"
          >
            <div>
              <p className="font-label text-label-md text-on-surface-variant">{item.label}</p>
              <p className="font-headline text-display-lg text-primary mt-space-2 tabular-nums">
                {item.value}
              </p>
            </div>
            <span
              className="material-symbols-outlined text-[24px] text-brass-astrolabe"
              aria-hidden="true"
            >
              {item.icon}
            </span>
          </button>
        ))}
      </section>

      <section className="p-space-6 rounded-card bg-surface-container-low border border-outline border-t-2 border-t-brass-astrolabe/60 shadow-sm flex flex-col gap-space-3">
        <div className="flex items-center justify-between gap-space-4">
          <span className="font-mono text-mono-sm uppercase tracking-wider text-walnut-desk">
            Active Inquiry
          </span>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="font-label text-label-md text-primary hover:underline cursor-pointer"
          >
            View Discovery →
          </button>
        </div>
        <h2 className="font-headline text-headline-md text-primary">
          {inquiry?.topic || 'No active research topic yet'}
        </h2>
        {inquiry?.keywords?.length > 0 && (
          <div className="flex flex-wrap gap-space-2">
            {inquiry.keywords.map((kw) => (
              <span
                key={kw}
                className="px-space-3 py-space-1 rounded-sm bg-surface-container border border-outline font-mono text-mono-sm text-walnut-desk"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-space-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-primary">Saved Papers</h2>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="font-label text-label-md text-primary hover:underline cursor-pointer"
          >
            Open My Library →
          </button>
        </div>

        {savedPapers.length === 0 ? (
          <div className="p-space-6 rounded-card bg-surface-container border border-outline text-on-surface-variant font-body text-body-md">
            No papers saved yet. Run a literature search in New Research to start building your library.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-space-3">
            {savedPapers.slice(0, 5).map((paper) => (
              <article
                key={paper.id}
                className="p-space-5 rounded-card bg-surface-container border border-outline shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-space-4"
              >
                <div className="min-w-0">
                  <h3 className="font-title text-title-md text-primary">{paper.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant mt-space-1">
                    {paper.authors} · {paper.venue} ({paper.year})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAnalyzePaper(paper)}
                  className="px-space-3 py-space-2 rounded-control border border-outline bg-surface-container-low font-label text-label-md text-primary hover:border-primary cursor-pointer shrink-0"
                >
                  Analyze Paper
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

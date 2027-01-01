import { useMemo, useState } from 'react';

export function LibraryPage({
  papers = [],
  selectedPaperIds = [],
  onToggleSelect,
  onRemovePaper,
  onAnalyzePaper,
  onNavigate,
  onCompareSelected,
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return papers;
    return papers.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        (p.venue || '').toLowerCase().includes(q) ||
        (p.collection || '').toLowerCase().includes(q),
    );
  }, [papers, query]);

  const canCompare = selectedPaperIds.length >= 2;

  return (
    <div className="max-w-6xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-4 pb-space-6 border-b border-brass-astrolabe/40">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">My Library</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-space-1">
            Manage your saved references and select papers for side-by-side comparison.
          </p>
        </div>
        <div className="flex items-center gap-space-3 shrink-0">
          <button
            type="button"
            disabled={!canCompare}
            onClick={onCompareSelected}
            className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md hover:bg-ocean-atlas-hover disabled:opacity-50 cursor-pointer"
          >
            Compare Selected ({selectedPaperIds.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="px-space-4 py-space-2 rounded-control border border-outline bg-surface-container-low font-label text-label-md text-primary hover:border-primary cursor-pointer"
          >
            Discover More
          </button>
        </div>
      </header>

      <div className="flex items-center gap-space-2 px-space-3 py-space-2 rounded-control bg-surface-container border border-outline shadow-2xs focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/30 transition-all">
        <span
          className="material-symbols-outlined text-[20px] text-on-surface-variant"
          aria-hidden="true"
        >
          search
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search saved library by title, author, venue, or collection..."
          className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="p-space-8 rounded-card bg-surface-container border border-outline text-center font-body text-body-md text-on-surface-variant">
          {papers.length === 0
            ? 'Your library is empty. Save papers from Discovery to collect them here.'
            : 'No saved papers match your filter.'}
        </div>
      ) : (
        <div className="flex flex-col gap-space-3">
          {filtered.map((paper) => {
            const isSelected = selectedPaperIds.includes(paper.id);
            return (
              <article
                key={paper.id}
                className="p-space-5 rounded-card bg-surface-container border border-outline shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-150 flex flex-col gap-space-3"
              >
                <div className="flex items-start justify-between gap-space-4">
                  <div className="flex items-start gap-space-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(paper.id)}
                      aria-label={`Select ${paper.title} for comparison`}
                      className="mt-1 w-4 h-4 accent-primary cursor-pointer"
                    />
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md text-primary">{paper.title}</h2>
                      <p className="font-body text-body-md text-on-surface-variant mt-space-1">
                        {paper.authors} · {paper.venue} ({paper.year})
                      </p>
                      {paper.collection && (
                        <span className="inline-block mt-space-2 px-space-2 py-space-1 rounded-sm bg-surface-container-low border border-outline font-mono text-mono-sm text-walnut-desk">
                          {paper.collection}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-space-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAnalyzePaper(paper)}
                      className="px-space-3 py-space-2 rounded-control border border-outline bg-surface-container-low font-label text-label-md text-primary hover:border-primary cursor-pointer"
                    >
                      Analyze
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePaper(paper.id)}
                      className="px-space-3 py-space-2 rounded-control border border-outline text-error hover:bg-error-container font-label text-label-md cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                {paper.summary && (
                  <p className="font-body text-body-md text-on-surface pl-space-6">{paper.summary}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

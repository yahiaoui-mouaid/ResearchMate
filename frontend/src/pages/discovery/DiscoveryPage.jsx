import { useMemo, useState } from 'react';
import { DEFAULT_COLLECTIONS } from '../../constants';
import { WorkflowBar } from '../../components/layout/WorkflowBar';

export function DiscoveryPage({
  inquiry,
  papers,
  totalEstimated,
  selectedPaperIds,
  savedPaperIds,
  activePaperId,
  groundedSources,
  onToggleSelect,
  onSavePaper,
  onSelectActivePaper,
  onAnalyzePaper,
  onNavigate,
  onCompareSelected,
}) {
  const [filterQuery, setFilterQuery] = useState('');
  const [sortMode, setSortMode] = useState('relevance');
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [targetCollection, setTargetCollection] = useState(DEFAULT_COLLECTIONS[0]);

  const filteredPapers = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    const list = papers.filter((p) => {
      if (openAccessOnly && p.accessLabel !== 'Open Access') return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        p.venue.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'citations') return b.citations - a.citations;
      if (sortMode === 'year') return b.year - a.year;
      return (b.matchScore ?? 0) - (a.matchScore ?? 0);
    });
  }, [papers, filterQuery, sortMode, openAccessOnly]);

  const activePaper =
    papers.find((p) => p.id === activePaperId) ?? filteredPapers[0] ?? papers[0] ?? null;

  const selectedCount = selectedPaperIds.length;
  const canCompare = selectedCount >= 2;

  return (
    <div className="max-w-6xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-6">
      <WorkflowBar currentStep={2} onNavigate={onNavigate} />

      <header className="flex flex-col gap-space-3 pb-space-6 border-b border-brass-astrolabe/40">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-space-2 font-label text-label-md text-on-surface-variant"
        >
          <button
            type="button"
            onClick={() => onNavigate('new-research')}
            className="hover:text-primary cursor-pointer"
          >
            New Research
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-primary">Discovery Results</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-4">
          <div className="flex flex-col gap-space-1">
            <h1 className="font-headline text-headline-lg text-primary">
              {inquiry.topic || 'Literature Discovery'}
            </h1>
            <p className="font-body text-body-md text-walnut-desk">
              Select the papers whose titles best fit your research, then compare them side-by-side.
            </p>
          </div>
          <span className="font-mono text-mono-md text-walnut-desk tabular-nums shrink-0 whitespace-nowrap">
            {totalEstimated} papers · {inquiry.yearFrom}–{inquiry.yearTo}
          </span>
        </div>
      </header>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-space-3">
        <div className="flex-1 flex items-center gap-space-2 px-space-3 py-space-2 rounded-control bg-surface-container border border-outline shadow-2xs focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/30 transition-all">
          <span
            className="material-symbols-outlined text-[20px] text-on-surface-variant"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter discovered papers by title, author, or venue..."
            aria-label="Filter discovered papers"
            className="w-full border-0 bg-transparent p-0 text-body-md text-on-surface focus:outline-none focus:ring-0"
          />
        </div>
        <div className="flex items-center gap-space-3 shrink-0">
          <select
            aria-label="Sort papers by"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value)}
            className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline font-label text-label-md text-primary focus:outline-none focus:border-primary"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="citations">Sort: Citation Count</option>
            <option value="year">Sort: Publication Year</option>
          </select>
          <button
            type="button"
            onClick={() => setOpenAccessOnly((v) => !v)}
            className={`inline-flex items-center gap-space-2 px-space-3 py-space-2 rounded-control border font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
              openAccessOnly
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low border-outline text-primary hover:border-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              tune
            </span>
            <span>Open Access Only</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-4 p-space-4 rounded-card bg-gradient-to-r from-surface-container-low to-ivory border-2 border-brass-astrolabe/60 shadow-sm">
        <div className="flex items-center gap-space-3">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary font-mono text-mono-md tabular-nums shrink-0">
            {selectedCount}
          </span>
          <div className="flex flex-col">
            <span className="font-label text-label-lg text-primary">
              {selectedCount === 1
                ? '1 paper selected — select at least 1 more to compare'
                : `${selectedCount} papers selected for comparison`}
            </span>
            <span className="font-body text-body-md text-walnut-desk">
              Check at least 2 relevant paper titles below to run a side-by-side comparison.
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={!canCompare}
          onClick={onCompareSelected}
          className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 ease-out shrink-0 whitespace-nowrap cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            compare_arrows
          </span>
          <span>Compare Selected Papers</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-space-4">
          {papers.length === 0 ? (
            <div className="bg-surface-container-low border border-outline rounded-card p-space-8 text-center flex flex-col items-center gap-space-3">
              <p className="font-title text-title-md text-primary">No papers discovered yet</p>
              <p className="font-body text-body-md text-on-surface-variant">
                Start a search from New Research to retrieve academic literature.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('new-research')}
                className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md cursor-pointer"
              >
                Go to New Research
              </button>
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className="bg-surface-container-low border border-outline rounded-card p-space-8 text-center flex flex-col items-center gap-space-3">
              <p className="font-title text-title-md text-primary">No papers match your filters</p>
              <p className="font-body text-body-md text-on-surface-variant">
                Clear the search phrase or turn off Open Access filtering to view all results.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterQuery('');
                  setOpenAccessOnly(false);
                }}
                className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredPapers.map((paper) => {
              const isSelected = selectedPaperIds.includes(paper.id);
              const isSaved = savedPaperIds.includes(paper.id);
              const isActive = activePaper?.id === paper.id;

              return (
                <article
                  key={paper.id}
                  onClick={() => onSelectActivePaper(paper.id)}
                  className={`rounded-card p-space-6 flex flex-col gap-space-3 transition-all duration-150 ease-out cursor-pointer ${
                    isSelected
                      ? 'bg-surface-container border-2 border-primary shadow-sm ring-1 ring-primary/10'
                      : isActive
                        ? 'bg-surface-container border border-brass-astrolabe shadow-sm'
                        : 'bg-surface-container-low border border-outline shadow-2xs hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-space-2">
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-space-2 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(paper.id)}
                        className="w-4 h-4 rounded border-primary text-primary accent-primary focus:ring-brass-astrolabe cursor-pointer"
                      />
                      <span
                        className={`font-label text-label-md ${
                          isSelected ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        Select for comparison
                      </span>
                    </label>
                    <div className="flex flex-wrap items-center gap-space-2 font-mono text-mono-sm text-walnut-desk tabular-nums">
                      <span>
                        {paper.year} · {paper.venue} · {paper.citations} citations
                      </span>
                      <span className="text-on-surface-variant" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`font-label text-label-sm whitespace-nowrap shrink-0 ${
                          paper.accessLabel === 'Open Access' ? 'text-success' : 'text-primary'
                        }`}
                      >
                        {paper.accessLabel}
                      </span>
                    </div>
                  </div>

                  <h2 className="font-title text-title-lg text-primary">{paper.title}</h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {paper.authors}
                    {paper.affiliations ? ` — ${paper.affiliations}` : ''}
                  </p>
                  <p className="font-body text-body-md text-on-surface text-pretty">
                    {paper.summary}
                  </p>

                  <div className="pt-space-3 border-t border-outline flex flex-wrap items-center justify-between gap-space-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSavePaper(paper.id, targetCollection);
                      }}
                      className="inline-flex items-center gap-space-2 px-space-3 py-space-2 rounded-control bg-surface-container-low border border-primary/30 font-label text-label-md text-primary hover:border-primary whitespace-nowrap cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {isSaved ? 'bookmark_added' : 'bookmark_add'}
                      </span>
                      <span>{isSaved ? 'Saved to Library' : 'Save to Library'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAnalyzePaper(paper);
                      }}
                      className="inline-flex items-center gap-space-2 px-space-4 py-space-2 rounded-control bg-surface-container-low border border-primary/30 font-label text-label-md text-primary hover:border-primary whitespace-nowrap cursor-pointer"
                    >
                      <span>Analyze Paper</span>
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </article>
              );
            })
          )}

          {groundedSources.length > 0 && (
            <section className="bg-surface-container-low border border-outline rounded-card p-space-4 flex flex-col gap-space-2">
              <span className="font-label text-label-md text-walnut-desk">
                Search Grounding Sources
              </span>
              <ul className="flex flex-col gap-space-1">
                {groundedSources.map((src) => (
                  <li key={src.url} className="truncate">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-mono-sm text-primary hover:underline"
                    >
                      {src.title || src.url}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {activePaper && (
          <aside className="lg:col-span-5 lg:sticky lg:top-space-6 bg-surface-container-low border border-outline border-t-2 border-t-brass-astrolabe/60 rounded-card shadow-sm p-space-6 flex flex-col gap-space-4">
            <div className="flex flex-wrap items-center justify-between gap-space-2 pb-space-3 border-b border-outline">
              <span className="font-label text-label-md text-walnut-desk">Paper Details</span>
              <span className="font-mono text-mono-sm text-on-surface-variant truncate">
                {activePaper.doi
                  ? `DOI: ${activePaper.doi}`
                  : `${activePaper.year} · ${activePaper.venue}`}
              </span>
            </div>

            <h3 className="font-headline text-headline-sm text-primary">{activePaper.title}</h3>

            <div className="flex flex-col gap-space-2">
              <span className="font-label text-label-md text-primary">Abstract Preview</span>
              <p className="font-body text-body-md text-on-surface text-pretty">
                {activePaper.abstract}
              </p>
            </div>

            {activePaper.url && (
              <a
                href={activePaper.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-space-1 font-label text-label-md text-primary hover:underline"
              >
                <span>Open Source Publication</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
              </a>
            )}

            <div className="pt-space-4 border-t border-outline flex flex-col gap-space-3">
              <label
                htmlFor="target-collection"
                className="font-label text-label-md text-primary"
              >
                Target Collection
              </label>
              <select
                id="target-collection"
                value={targetCollection}
                onChange={(e) => setTargetCollection(e.target.value)}
                className="w-full px-space-3 py-space-2 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
              >
                {DEFAULT_COLLECTIONS.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onAnalyzePaper(activePaper)}
                className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover cursor-pointer transition-colors"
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

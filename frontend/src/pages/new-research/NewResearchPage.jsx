import { useState } from 'react';
import { ALL_DISCIPLINES } from '../../constants';
import { WorkflowBar } from '../../components/layout/WorkflowBar';
import { AlertBanner } from '../../components/ui/AlertBanner';

export function NewResearchPage({
  inquiry,
  onUpdateInquiry,
  previewPapers,
  totalEstimated,
  searching,
  searchError,
  onSearchLiterature,
  onNavigate,
  onInspectPaper,
}) {
  const [keywordInput, setKeywordInput] = useState('');

  const addKeyword = () => {
    const trimmed = keywordInput.trim();
    if (!trimmed) return;
    if (!inquiry.keywords.some((k) => k.toLowerCase() === trimmed.toLowerCase())) {
      onUpdateInquiry({ ...inquiry, keywords: [...inquiry.keywords, trimmed] });
    }
    setKeywordInput('');
  };

  const handleKeywordKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword();
    }
  };

  const removeKeyword = (kw) => {
    onUpdateInquiry({
      ...inquiry,
      keywords: inquiry.keywords.filter((k) => k !== kw),
    });
  };

  const toggleDiscipline = (discipline) => {
    const exists = inquiry.disciplines.includes(discipline);
    onUpdateInquiry({
      ...inquiry,
      disciplines: exists
        ? inquiry.disciplines.filter((d) => d !== discipline)
        : [...inquiry.disciplines, discipline],
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-8">
      <WorkflowBar currentStep={1} onNavigate={onNavigate} />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-4 pb-space-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-space-2">
          <h1 className="font-headline text-headline-lg text-primary">New Research</h1>
          <p className="font-body text-body-lg text-walnut-desk">
            Define your inquiry, scope academic disciplines, and discover peer-reviewed literature.
          </p>
        </div>
        <button
          type="button"
          onClick={onSearchLiterature}
          disabled={searching}
          className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover shadow-sm hover:shadow-md active:scale-[0.99] disabled:opacity-60 transition-all duration-150 ease-out shrink-0 whitespace-nowrap cursor-pointer"
        >
          <span
            className={`material-symbols-outlined text-[18px] ${searching ? 'animate-spin' : ''}`}
            aria-hidden="true"
          >
            {searching ? 'progress_activity' : 'search'}
          </span>
          <span>{searching ? 'Searching Literature…' : 'Search Academic Literature'}</span>
        </button>
      </header>

      <AlertBanner variant="error" message={searchError} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-8 items-start">
        <section className="lg:col-span-7 bg-surface-container-low border border-outline border-t-2 border-t-brass-astrolabe/60 rounded-card shadow-sm p-space-6 flex flex-col gap-space-6">
          <div className="flex flex-col gap-space-2">
            <label htmlFor="research-topic" className="font-label text-label-lg text-primary">
              Research Topic
            </label>
            <input
              id="research-topic"
              type="text"
              value={inquiry.topic}
              onChange={(e) => onUpdateInquiry({ ...inquiry, topic: e.target.value })}
              placeholder="e.g., Epistemic Uncertainty in Clinical Language Models"
              className="w-full px-space-4 py-space-3 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-brass-astrolabe"
            />
          </div>

          <div className="flex flex-col gap-space-2">
            <label htmlFor="research-questions" className="font-label text-label-lg text-primary">
              Core Research Questions
            </label>
            <textarea
              id="research-questions"
              rows={3}
              value={inquiry.questions}
              onChange={(e) => onUpdateInquiry({ ...inquiry, questions: e.target.value })}
              placeholder="List the core questions guiding this review..."
              className="w-full px-space-4 py-space-3 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-brass-astrolabe resize-y"
            />
          </div>

          <div className="flex flex-col gap-space-2">
            <label htmlFor="keywords-input" className="font-label text-label-lg text-primary">
              Keywords
            </label>
            <div className="flex flex-wrap items-center gap-space-2 p-space-3 rounded-control bg-surface-container border border-outline focus-within:border-primary focus-within:ring-1 focus-within:ring-brass-astrolabe">
              {inquiry.keywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => removeKeyword(kw)}
                  title={`Remove "${kw}"`}
                  className="inline-flex items-center gap-space-1 px-space-3 py-space-1 rounded-full bg-surface-container-low border border-outline font-mono text-mono-sm text-primary hover:border-primary cursor-pointer"
                >
                  <span>{kw}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
              <input
                id="keywords-input"
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={handleKeywordKeyDown}
                onBlur={addKeyword}
                placeholder="Add keyword..."
                className="flex-1 min-w-[120px] border-0 bg-transparent p-0 text-body-md text-on-surface focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
            <div className="flex flex-col gap-space-2">
              <label
                htmlFor="year-from"
                className="font-label text-label-md text-on-surface-variant"
              >
                Publication Year Range
              </label>
              <div className="flex items-center gap-space-2">
                <input
                  id="year-from"
                  type="number"
                  min={1950}
                  max={2030}
                  value={inquiry.yearFrom}
                  onChange={(e) =>
                    onUpdateInquiry({
                      ...inquiry,
                      yearFrom: Number(e.target.value) || 2020,
                    })
                  }
                  className="w-full px-space-3 py-space-2 rounded-control bg-surface-container border border-outline font-mono text-mono-md tabular-nums focus:outline-none focus:border-primary"
                />
                <span className="text-on-surface-variant">–</span>
                <input
                  id="year-to"
                  type="number"
                  min={1950}
                  max={2030}
                  aria-label="Publication year end"
                  value={inquiry.yearTo}
                  onChange={(e) =>
                    onUpdateInquiry({
                      ...inquiry,
                      yearTo: Number(e.target.value) || 2026,
                    })
                  }
                  className="w-full px-space-3 py-space-2 rounded-control bg-surface-container border border-outline font-mono text-mono-md tabular-nums focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-2">
              <label
                htmlFor="source-filter"
                className="font-label text-label-md text-on-surface-variant"
              >
                Peer Review &amp; Access
              </label>
              <select
                id="source-filter"
                value={inquiry.accessFilter}
                onChange={(e) => onUpdateInquiry({ ...inquiry, accessFilter: e.target.value })}
                className="w-full px-space-3 py-space-2 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
              >
                <option>Peer-reviewed &amp; Preprints</option>
                <option>Peer-reviewed Journals Only</option>
                <option>Open Access Only</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-space-2">
            <span className="font-label text-label-lg text-primary">Academic Disciplines</span>
            <div className="flex flex-wrap gap-space-2">
              {ALL_DISCIPLINES.map((discipline) => {
                const active = inquiry.disciplines.includes(discipline);
                return (
                  <button
                    key={discipline}
                    type="button"
                    onClick={() => toggleDiscipline(discipline)}
                    className={`px-space-3 py-space-2 rounded-full font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container border border-outline text-on-surface-variant hover:border-primary'
                    }`}
                  >
                    {discipline}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col gap-space-4">
          <div className="flex items-center justify-between gap-space-2">
            <h2 className="font-headline text-headline-md text-primary">Matching Literature</h2>
            <span className="font-mono text-mono-md text-walnut-desk tabular-nums">
              {totalEstimated} papers found
            </span>
          </div>

          <div className="flex flex-col gap-space-4">
            {previewPapers.length === 0 ? (
              <div className="bg-surface-container border border-outline rounded-card p-space-6 text-center flex flex-col gap-space-2">
                <p className="font-title text-title-md text-primary">No literature loaded yet</p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Enter a research topic and click &ldquo;Search Academic Literature&rdquo; to
                  retrieve matching papers.
                </p>
              </div>
            ) : (
              previewPapers.slice(0, 2).map((paper) => (
                <article
                  key={paper.id}
                  onClick={() => {
                    onInspectPaper(paper.id);
                    onNavigate('discovery');
                  }}
                  className="bg-surface-container border border-outline hover:border-primary/50 rounded-card shadow-xs hover:shadow-md hover:-translate-y-0.5 p-space-4 flex flex-col gap-space-2 cursor-pointer transition-all duration-150"
                >
                  <div className="flex items-center justify-between gap-space-2">
                    <span className="font-mono text-mono-sm text-walnut-desk tabular-nums">
                      {paper.year} · {paper.venue}
                    </span>
                    {paper.matchScore != null && (
                      <span className="font-label text-label-sm text-success tabular-nums whitespace-nowrap shrink-0">
                        {paper.matchScore}% Match
                      </span>
                    )}
                  </div>
                  <h3 className="font-title text-title-md text-primary">{paper.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">{paper.authors}</p>
                </article>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-surface-container-low border border-primary/30 text-primary font-label text-label-lg hover:border-primary hover:bg-surface-container shadow-xs hover:shadow-sm transition-all duration-150 ease-out cursor-pointer"
          >
            <span>Open Full Discovery Results</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </section>
      </div>
    </div>
  );
}

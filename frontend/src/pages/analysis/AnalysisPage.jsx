import { AlertBanner } from '../../components/ui/AlertBanner';

export function AnalysisPage({
  paper,
  analysis,
  loading,
  error,
  onRetry,
  onBack,
  onSelectForComparison,
  isSelected,
}) {
  if (!paper) {
    return (
      <div className="max-w-5xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-6">
        <h1 className="font-headline text-headline-lg text-primary">Paper Analysis</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Select a paper from Discovery or My Library to generate a structured critical reading breakdown.
        </p>
        <div>
          <button
            type="button"
            onClick={onBack}
            className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-lg cursor-pointer"
          >
            Back to Discovery
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-6">
      <div className="flex items-center justify-between gap-space-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-space-2 font-label text-label-md text-primary hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Discovery</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectForComparison(paper.id)}
          className={`px-space-4 py-space-2 rounded-control border font-label text-label-md cursor-pointer transition-colors ${
            isSelected
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface-container-low border-outline text-primary hover:border-primary'
          }`}
        >
          {isSelected ? 'Selected for Comparison' : 'Add to Comparison'}
        </button>
      </div>

      <header className="pb-space-6 border-b border-brass-astrolabe/40 flex flex-col gap-space-2">
        <span className="font-mono text-mono-sm text-walnut-desk">
          {paper.venue} · {paper.year} · {paper.citations} citations
        </span>
        <h1 className="font-headline text-headline-lg text-primary">{paper.title}</h1>
        <p className="font-body text-body-md text-on-surface-variant">{paper.authors}</p>
      </header>

      <section className="p-space-6 rounded-card bg-surface-container-low border border-outline border-t-2 border-t-brass-astrolabe/60 shadow-sm flex flex-col gap-space-2">
        <h2 className="font-title text-title-md text-primary">Abstract</h2>
        <p className="font-body text-body-md text-on-surface">
          {paper.abstract || paper.summary || 'No abstract available for this paper.'}
        </p>
      </section>

      {error && (
        <div className="flex flex-col gap-space-3">
          <AlertBanner variant="error" message={error} />
          <div>
            <button
              type="button"
              onClick={onRetry}
              className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md cursor-pointer"
            >
              Retry Analysis
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="p-space-8 rounded-card bg-surface-container border border-outline text-center text-on-surface-variant font-body text-body-md">
          Synthesizing critical reading breakdown...
        </div>
      )}

      {!loading && analysis && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-4">
          <div className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm md:col-span-2">
            <h2 className="font-title text-title-md text-primary">Research Question</h2>
            <p className="font-body text-body-md text-on-surface mt-space-2">
              {analysis.researchQuestion}
            </p>
          </div>

          <div className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm md:col-span-2">
            <h2 className="font-title text-title-md text-primary">Methodology</h2>
            <p className="font-body text-body-md text-on-surface mt-space-2">
              {analysis.methodology}
            </p>
          </div>

          {[
            { title: 'Key Findings', items: analysis.keyFindings },
            { title: 'Strengths', items: analysis.strengths },
            { title: 'Limitations', items: analysis.limitations },
            { title: 'Follow-Up Questions', items: analysis.followUpQuestions },
          ].map((block) => (
            <div
              key={block.title}
              className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm"
            >
              <h3 className="font-title text-title-md text-primary">{block.title}</h3>
              <ul className="mt-space-3 list-disc pl-space-6 flex flex-col gap-space-2 font-body text-body-md text-on-surface">
                {(block.items || []).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

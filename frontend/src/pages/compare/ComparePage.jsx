import { WorkflowBar } from '../../components/layout/WorkflowBar';
import { AlertBanner } from '../../components/ui/AlertBanner';

export function ComparePage({
  papers,
  comparison,
  comparing,
  compareError,
  onRegenerateComparison,
  onGenerateReport,
  generatingReport,
  onNavigate,
}) {
  const shortAuthorLabel = (paper) => {
    const first = paper.authors.split(',')[0]?.trim() || paper.authors;
    const more = paper.authors.includes(',');
    return `${first}${more ? ' et al.' : ''} (${paper.year})`;
  };

  if (papers.length < 2) {
    return (
      <div className="max-w-6xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-8">
        <WorkflowBar currentStep={3} onNavigate={onNavigate} />
        <div className="bg-surface-container-low border border-outline rounded-card p-space-12 text-center flex flex-col items-center gap-space-4">
          <h1 className="font-headline text-headline-lg text-primary">Compare Papers</h1>
          <p className="font-body text-body-lg text-walnut-desk max-w-xl">
            Select at least two papers from Discovery Results or your Library to construct a
            side-by-side synthesis matrix.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center gap-space-2 px-space-6 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover cursor-pointer"
          >
            <span>Select Papers</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-8">
      <WorkflowBar currentStep={3} onNavigate={onNavigate} />

      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-4 pb-space-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-space-2">
          <h1 className="font-headline text-headline-lg text-primary">Compare Papers</h1>
          <p className="font-body text-body-lg text-walnut-desk">
            Side-by-side synthesis of your selected papers — review the comparison, then generate a
            comprehensive report.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-space-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-surface-container-low border border-outline text-primary font-label text-label-lg hover:border-primary transition-colors duration-150 ease-out whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Change Selected Papers</span>
          </button>
          <button
            type="button"
            onClick={onRegenerateComparison}
            disabled={comparing}
            className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-surface-container-low border border-primary/30 text-primary font-label text-label-lg hover:border-primary disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${comparing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              {comparing ? 'progress_activity' : 'refresh'}
            </span>
            <span>{comparing ? 'Synthesizing…' : 'Refresh Synthesis'}</span>
          </button>
          <button
            type="button"
            onClick={onGenerateReport}
            disabled={generatingReport}
            className="inline-flex items-center justify-center gap-space-2 px-space-4 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover disabled:opacity-60 transition-colors duration-150 ease-out whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              description
            </span>
            <span>
              {generatingReport ? 'Generating Report…' : 'Generate Comprehensive Report'}
            </span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </header>

      <AlertBanner variant="error" message={compareError} />

      <section className="grid grid-cols-1 md:grid-cols-2 gap-space-6">
        <article className="bg-surface-container-low border border-outline rounded-card shadow-sm hover:shadow-md transition-shadow p-space-6 flex flex-col gap-space-2">
          <div className="flex items-center justify-between gap-space-2">
            <h2 className="font-headline text-headline-sm text-primary">Key Similarities</h2>
            <span className="font-label text-label-sm text-success">Synthesis</span>
          </div>
          <p className="font-body text-body-md text-on-surface text-pretty">
            {comparing
              ? 'Analyzing shared objectives, calibration methods, and benchmark findings across the selected papers…'
              : comparison?.keySimilarities ||
                'Click "Refresh Synthesis" to generate a comparative synthesis of the currently selected papers.'}
          </p>
        </article>

        <article className="bg-surface-container-low border border-outline rounded-card shadow-sm hover:shadow-md transition-shadow p-space-6 flex flex-col gap-space-2">
          <div className="flex items-center justify-between gap-space-2">
            <h2 className="font-headline text-headline-sm text-primary">Key Differences</h2>
            <span className="font-label text-label-sm text-warning">Methodological</span>
          </div>
          <p className="font-body text-body-md text-on-surface text-pretty">
            {comparing
              ? 'Identifying methodological contrasts, dataset coverage differences, and trade-offs…'
              : comparison?.keyDifferences ||
                'Click "Refresh Synthesis" to compare methodological approaches side-by-side.'}
          </p>
        </article>
      </section>

      <section className="bg-surface-container border border-outline rounded-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline">
                <th
                  scope="col"
                  className="w-44 py-space-4 px-space-4 font-label text-label-md text-on-surface-variant"
                >
                  Dimension
                </th>
                {papers.map((paper) => (
                  <th key={paper.id} scope="col" className="py-space-4 px-space-4 min-w-[240px]">
                    <div className="flex flex-col gap-space-1">
                      <span className="font-title text-title-md text-primary">{paper.title}</span>
                      <span className="font-mono text-mono-sm text-walnut-desk tabular-nums">
                        {shortAuthorLabel(paper)}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline font-body text-body-md text-on-surface">
              {(comparison?.rows ?? []).map((row) => (
                <tr key={row.dimension} className="hover:bg-surface-container-low/50 transition-colors">
                  <th
                    scope="row"
                    className="py-space-4 px-space-4 font-label text-label-md text-primary align-top bg-surface-container-low/50"
                  >
                    {row.dimension}
                  </th>
                  {papers.map((paper, colIdx) => {
                    const isMono = row.dimension.toLowerCase() === 'datasets';
                    return (
                      <td
                        key={`${row.dimension}-${paper.id}`}
                        className={`py-space-4 px-space-4 align-top ${
                          isMono ? 'font-mono text-mono-md text-walnut-desk tabular-nums' : ''
                        }`}
                      >
                        {row.values[colIdx] || '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-4 p-space-6 rounded-card bg-gradient-to-r from-surface-container-low to-ivory border-2 border-brass-astrolabe/60 shadow-sm">
        <div className="flex flex-col gap-space-1">
          <h2 className="font-headline text-headline-sm text-primary">
            Ready for Comprehensive Synthesis
          </h2>
          <p className="font-body text-body-md text-walnut-desk">
            Generate a structured scholarly report covering all {papers.length} compared papers,
            their methodologies, datasets, and limitations.
          </p>
        </div>
        <button
          type="button"
          onClick={onGenerateReport}
          disabled={generatingReport}
          className="inline-flex items-center justify-center gap-space-2 px-space-6 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover disabled:opacity-60 transition-colors duration-150 ease-out shrink-0 whitespace-nowrap cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            description
          </span>
          <span>
            {generatingReport ? 'Generating Report…' : 'Generate Comprehensive Report'}
          </span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </section>
    </div>
  );
}

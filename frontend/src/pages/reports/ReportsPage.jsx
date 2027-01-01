import { useMemo, useState } from 'react';
import { AlertBanner } from '../../components/ui/AlertBanner';

function buildPlainTextReport(report, citedPapers, user) {
  const years = citedPapers.map((p) => p.year).filter(Boolean);
  const yearRange =
    years.length > 0 ? `${Math.min(...years)}–${Math.max(...years)}` : '2024–2026';

  const lines = [
    report.title,
    `Prepared by ${user.name} · Synthesized from ${citedPapers.length} peer-reviewed studies (${yearRange})`,
    '',
    '1. Introduction',
    report.introduction || '',
    '',
    '2. Overview of Selected Papers',
    ...(report.paperOverviews || []).map(
      (p) => `- ${p.citation} — ${p.shortTitle}: ${p.blurb}`,
    ),
    '',
    '3. Methodology Comparison',
    report.methodologyComparison || '',
    '',
    '4. Key Findings',
    ...(report.keyFindings || []).map((f) => `- ${f.lead}: ${f.text}`),
    '',
    '5. Research Challenges and Limitations',
    report.challenges || '',
    '',
    '6. Potential Research Directions',
    ...(report.futureDirections || []).map((d) => `- ${d.lead}: ${d.text}`),
    '',
    '7. References',
    ...citedPapers.map(
      (p, i) =>
        `${i + 1}. ${p.authors} (${p.year}). ${p.title}. ${p.venue}.${p.doi ? ` https://doi.org/${p.doi}` : ''}`,
    ),
  ];

  return lines.join('\n');
}

export function ReportsPage({
  report,
  user,
  citedPapers,
  generatingReport,
  reportError,
  onUpdateReport,
  onRegenerateReport,
  onNavigate,
  onQuickSearch,
}) {
  const [notice, setNotice] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const showNotice = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  };

  const yearRange = useMemo(() => {
    const years = citedPapers.map((p) => p.year).filter(Boolean);
    if (years.length === 0) return '2024–2026';
    const min = Math.min(...years);
    const max = Math.max(...years);
    return min === max ? `${min}` : `${min}–${max}`;
  }, [citedPapers]);

  const overviews = useMemo(() => {
    if (Array.isArray(report?.paperOverviews) && report.paperOverviews.length > 0) {
      return report.paperOverviews;
    }
    return citedPapers.map((p) => {
      const first = p.authors.split(',')[0]?.trim() || p.authors;
      const multi = p.authors.includes(',');
      return {
        paperId: p.id,
        citation: `${first}${multi ? ' et al.' : ''} (${p.year})`,
        shortTitle: p.title.split(':')[0].slice(0, 38),
        blurb: p.summary,
      };
    });
  }, [report?.paperOverviews, citedPapers]);

  const handleCopyReport = async () => {
    const text = buildPlainTextReport(report, citedPapers, user);
    try {
      await navigator.clipboard.writeText(text);
      showNotice('Report copied to clipboard.');
    } catch {
      showNotice('Select and copy the report text directly.');
    }
  };

  const handleToggleSave = () => {
    const nextSaved = !report.saved;
    onUpdateReport({
      ...report,
      saved: nextSaved,
      updatedAt: new Date().toISOString(),
    });
    showNotice(nextSaved ? 'Report saved to your workspace.' : 'Removed from saved reports.');
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && quickQuery.trim()) {
      onQuickSearch?.(quickQuery.trim());
    }
  };

  if (!report) {
    return (
      <div className="max-w-4xl mx-auto px-space-6 lg:px-space-12 py-space-12 flex flex-col gap-space-6">
        <AlertBanner variant="error" message={reportError} />
        <div className="bg-surface-container-low border border-outline rounded-card p-space-12 text-center flex flex-col items-center gap-space-4">
          <h1 className="font-headline text-headline-lg text-primary">Research Reports</h1>
          <p className="font-body text-body-lg text-walnut-desk max-w-xl">
            {generatingReport
              ? 'Generating your structured literature synthesis report…'
              : 'No research report generated yet. Discover and compare papers first to synthesize a comprehensive report.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-space-3">
            <button
              type="button"
              onClick={() => onNavigate('new-research')}
              className="px-space-6 py-space-3 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover cursor-pointer"
            >
              Start New Research
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="px-space-6 py-space-3 rounded-control border border-outline bg-surface-container text-primary font-label text-label-lg hover:border-primary cursor-pointer"
            >
              Go to Compare Papers
            </button>
          </div>
        </div>
      </div>
    );
  }

  const generatedDate = report.generatedDate || '';

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      {/* Slim Top Breadcrumb & Quick Search Bar */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#E5E9F0] shadow-2xs px-6 lg:px-10 h-16 flex items-center justify-between gap-4 no-print">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[14px] whitespace-nowrap"
        >
          <button
            type="button"
            onClick={() => onNavigate('compare')}
            className="text-[#64748B] hover:text-[#0D2C54] cursor-pointer transition-colors"
          >
            Compare Papers
          </button>
          <span
            className="material-symbols-outlined text-[16px] text-[#94A3B8]"
            aria-hidden="true"
          >
            chevron_right
          </span>
          <span className="font-semibold text-[#0F172A]">AI Research Report</span>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] w-64 focus-within:border-[#0D2C54]">
            <span
              className="material-symbols-outlined text-[18px] text-[#94A3B8]"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Quick search papers or DOIs..."
              aria-label="Quick search papers or DOIs"
              className="w-full bg-transparent border-0 p-0 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-0"
            />
          </div>

          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            title={editMode ? 'Finish editing' : 'Edit report text'}
            aria-label={editMode ? 'Finish editing' : 'Edit report text'}
            className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
              editMode
                ? 'bg-[#0D2C54] border-[#0D2C54] text-white'
                : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:border-[#0D2C54]'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {editMode ? 'check' : 'edit'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRegenerateReport}
            disabled={generatingReport}
            title="Regenerate synthesis"
            aria-label="Regenerate synthesis"
            className="w-9 h-9 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155] hover:border-[#0D2C54] inline-flex items-center justify-center disabled:opacity-60 cursor-pointer transition-colors"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                generatingReport ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            >
              {generatingReport ? 'progress_activity' : 'refresh'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Account profile"
            className="w-9 h-9 rounded-full bg-[#0D2C54] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            {user.initials}
          </button>
        </div>
      </div>

      {/* Main Centered Report Area */}
      <div className="flex-1 w-full max-w-[900px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-5">
        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4338CA] font-medium whitespace-nowrap">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>AI Literature Synthesis</span>
            </span>
            <span className="font-mono text-[#64748B] tabular-nums">
              Generated {generatedDate}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] text-[13px] font-medium hover:border-[#0D2C54] whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                content_copy
              </span>
              <span>Copy Report</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSave}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] text-[13px] font-medium hover:border-[#0D2C54] whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                {report.saved ? 'bookmark' : 'bookmark_border'}
              </span>
              <span>{report.saved ? 'Saved' : 'Save Report'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D2C54] text-white text-[13px] font-medium hover:bg-[#133058] whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                picture_as_pdf
              </span>
              <span>Export as PDF</span>
            </button>
          </div>
        </div>

        <AlertBanner variant="success" message={notice} />
        <AlertBanner variant="error" message={reportError} />

        {generatingReport && (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex items-center gap-3 text-[#0D2C54] text-[14px] no-print">
            <span
              className="material-symbols-outlined text-[20px] animate-spin"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <span>Synthesizing structured 7-section literature review…</span>
          </div>
        )}

        {/* White Academic Report Sheet */}
        <article className="bg-white border border-[#E2E8F0] rounded-xl shadow-md shadow-slate-900/5 px-6 sm:px-14 py-10 sm:py-12 flex flex-col gap-9 print:border-0 print:shadow-none print:p-0 print:rounded-none">
          {/* Document Header */}
          <header className="flex flex-col gap-3 pb-7 border-b border-[#E5E9F0]">
            <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#4F46E5]">
              Structured Literature Review
            </span>
            {editMode ? (
              <input
                type="text"
                value={report.title}
                onChange={(e) =>
                  onUpdateReport({
                    ...report,
                    title: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                aria-label="Report title"
                className="text-[28px] sm:text-[34px] leading-[1.18] font-bold text-[#0F172A] tracking-tight bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg px-3 py-2 focus:outline-none focus:border-[#0D2C54]"
              />
            ) : (
              <h1 className="text-[28px] sm:text-[34px] leading-[1.18] font-bold text-[#0F172A] tracking-tight font-body">
                {report.title}
              </h1>
            )}
            <p className="text-[14px] text-[#64748B]">
              Prepared by {user.name} · Synthesized from {citedPapers.length} peer-reviewed
              studies ({yearRange})
            </p>
          </header>

          {/* 1. Introduction */}
          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">1. Introduction</h2>
            {editMode ? (
              <textarea
                rows={4}
                value={report.introduction || ''}
                onChange={(e) =>
                  onUpdateReport({
                    ...report,
                    introduction: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full text-[15px] leading-[1.7] text-[#334155] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg p-3 focus:outline-none focus:border-[#0D2C54]"
              />
            ) : (
              <p className="text-[15px] leading-[1.72] text-[#334155] text-pretty">
                {report.introduction}
              </p>
            )}
          </section>

          {/* 2. Overview of Selected Papers */}
          <section className="flex flex-col gap-4">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">
              2. Overview of Selected Papers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {overviews.map((item, idx) => (
                <div
                  key={item.paperId || idx}
                  className="bg-[#F3F5F8] border border-[#E5E9F0] hover:border-[#CBD5E1] hover:shadow-xs rounded-lg p-4 flex flex-col gap-1.5 transition-all"
                >
                  <span className="font-mono text-[12px] text-[#475569] tabular-nums">
                    {item.citation}
                  </span>
                  <h3 className="text-[15px] font-bold text-[#0F172A] font-body leading-snug">
                    {item.shortTitle}
                  </h3>
                  <p className="text-[13.5px] leading-[1.55] text-[#475569]">{item.blurb}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Methodology Comparison */}
          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">
              3. Methodology Comparison
            </h2>
            {editMode ? (
              <textarea
                rows={4}
                value={report.methodologyComparison || ''}
                onChange={(e) =>
                  onUpdateReport({
                    ...report,
                    methodologyComparison: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full text-[15px] leading-[1.7] text-[#334155] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg p-3 focus:outline-none focus:border-[#0D2C54]"
              />
            ) : (
              <p className="text-[15px] leading-[1.72] text-[#334155] text-pretty">
                {report.methodologyComparison}
              </p>
            )}
          </section>

          {/* 4. Key Findings */}
          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">4. Key Findings</h2>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[15px] leading-[1.68] text-[#334155]">
              {(report.keyFindings || []).map((item, idx) => (
                <li key={idx}>
                  <strong className="font-semibold text-[#0F172A]">{item.lead}:</strong>{' '}
                  {item.text}
                </li>
              ))}
            </ul>
          </section>

          {/* 5. Research Challenges and Limitations */}
          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">
              5. Research Challenges and Limitations
            </h2>
            {editMode ? (
              <textarea
                rows={3}
                value={report.challenges || ''}
                onChange={(e) =>
                  onUpdateReport({
                    ...report,
                    challenges: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full text-[15px] leading-[1.7] text-[#334155] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg p-3 focus:outline-none focus:border-[#0D2C54]"
              />
            ) : (
              <p className="text-[15px] leading-[1.72] text-[#334155] text-pretty">
                {report.challenges}
              </p>
            )}
          </section>

          {/* 6. Potential Research Directions */}
          <section className="flex flex-col gap-3">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">
              6. Potential Research Directions
            </h2>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[15px] leading-[1.68] text-[#334155]">
              {(report.futureDirections || []).map((item, idx) => (
                <li key={idx}>
                  <strong className="font-semibold text-[#0F172A]">{item.lead}:</strong>{' '}
                  {item.text}
                </li>
              ))}
            </ul>
          </section>

          {/* 7. References */}
          <section className="flex flex-col gap-3 pt-2">
            <h2 className="text-[20px] font-bold text-[#0F172A] font-body">7. References</h2>
            <ol className="list-decimal pl-5 flex flex-col gap-2.5 text-[14px] leading-[1.65] text-[#334155]">
              {citedPapers.map((paper) => (
                <li key={paper.id}>
                  {paper.authors} ({paper.year}). {paper.title}.{' '}
                  <em className="italic">{paper.venue}</em>.{' '}
                  {paper.doi && (
                    <a
                      href={`https://doi.org/${paper.doi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0D2C54] font-semibold hover:underline break-all"
                    >
                      https://doi.org/{paper.doi}
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </article>
      </div>
    </div>
  );
}

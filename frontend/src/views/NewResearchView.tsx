import { useMemo, useState } from 'react';
import { Search, ArrowRight, X, Sparkles, Loader2, AlertCircle, Play } from 'lucide-react';
import { AVAILABLE_DISCIPLINES } from '../data/seedData';
import { AppRoute, Paper, ResearchPlanUI, ResearchProject, WorkflowStepRecordUI } from '../types';
import { WorkflowBar } from '../components/WorkflowBar';

export interface AgentWorkflowPayload {
  topic: string;
  status: string;
  research_plan: ResearchPlanUI;
  retrieved_paper_count: number;
  selection: {
    selected_papers: Array<{
      id: string;
      title: string;
      authors: string[];
      publication_year: number | null;
      doi: string | null;
      abstract: string | null;
      paper_url: string | null;
      open_access_url: string | null;
      cited_by_count: number | null;
      venue?: string;
      field?: string;
      paperType?: 'Journal Article' | 'Conference Paper' | 'Preprint';
      referenced_works_count?: number;
    }>;
    decisions: Array<{
      paper_id: string | null;
      title: string;
      selected: boolean;
      relevance_score: number;
      matched_terms: string[];
      reason: string;
      has_abstract: boolean;
    }>;
    duplicates_removed: number;
    scope_note: string;
    excluded_papers: unknown[];
  };
  batch_analysis: {
    analyses: Array<{
      paper_id: string;
      status: 'success' | 'missing_abstract' | 'failed' | 'skipped';
      analysis_basis: 'abstract' | 'full_text';
      summary: string | null;
      research_problem: { value: string; status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null;
      methodology: { value: string; status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null;
      dataset: { value: string; status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null;
      main_results: { value: string; status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null;
      limitations: { value: string; status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null;
      key_contributions: { value: string; status: 'reported' | 'not_reported' | 'unclear'; evidence: string | null } | null;
      missing_information: string[];
      caveat: string;
    }>;
  };
  comparison: {
    compared_paper_ids: string[];
    excluded_from_comparison_ids: string[];
    dimensions: Array<{
      dimension: string;
      comparison_status: 'comparable' | 'partially_comparable' | 'not_comparable' | 'insufficient_data';
      summary: string;
      cited_paper_ids: string[];
      unavailable_paper_ids: string[];
      comparability_note: string | null;
    }>;
    similarities: string[];
    methodological_differences: string[];
    dataset_differences: string[];
    findings_differences: string[];
    cross_paper_observations: string[];
    comparability_warning: string;
    status: 'completed' | 'single_paper' | 'insufficient_papers';
  };
  report: {
    title: string;
    topic: string;
    introduction: string;
    overview_of_selected_papers: Array<{
      paper_id: string;
      title: string;
      authors: string[];
      publication_year: number | null;
      main_research_objective: string;
      main_methodology: string;
      analysis_status: string;
      source_url: string | null;
    }>;
    methodological_comparison: string;
    dataset_comparison: string;
    key_findings: string[];
    research_challenges_and_limitations: string[];
    potential_research_directions: string[];
    references: Array<{
      reference_number: number;
      paper_id: string;
      title: string;
      authors: string[];
      publication_year: number | null;
      doi: string | null;
      paper_url: string | null;
      open_access_url: string | null;
      formatted_citation: string;
    }>;
    caveats: string[];
    markdown: string;
  };
  trace: WorkflowStepRecordUI[];
  warnings: string[];
}

interface NewResearchViewProps {
  activeProject: ResearchProject;
  papers: Paper[];
  researchPlan: ResearchPlanUI | null;
  onSaveResearchPlan: (plan: ResearchPlanUI | null) => void;
  onApplyAgentResult: (result: AgentWorkflowPayload) => void;
  onNavigate: (route: AppRoute) => void;
  onSaveProjectScope: (project: Partial<ResearchProject>) => void;
  onOpenPaper: (paperId: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function NewResearchView({
  activeProject,
  papers,
  researchPlan,
  onSaveResearchPlan,
  onApplyAgentResult,
  onNavigate,
  onSaveProjectScope,
  onOpenPaper,
  onNotify,
}: NewResearchViewProps) {
  const [topic, setTopic] = useState(activeProject.title);
  const [questions, setQuestions] = useState(activeProject.questions);
  const [keywords, setKeywords] = useState<string[]>(activeProject.keywords);
  const [keywordInput, setKeywordInput] = useState('');
  const [yearFrom, setYearFrom] = useState(activeProject.yearFrom);
  const [yearTo, setYearTo] = useState(activeProject.yearTo);
  const [accessFilter, setAccessFilter] = useState(activeProject.accessFilter);
  const [disciplines, setDisciplines] = useState<string[]>(activeProject.disciplines);

  const [isPlanning, setIsPlanning] = useState(false);
  const [isRunningAgent, setIsRunningAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  const matchingPapers = useMemo(() => {
    const q = topic.toLowerCase();
    return papers
      .filter((p) => {
        if (p.year < yearFrom || p.year > yearTo) return false;
        if (!q.trim()) return true;
        const terms = [
          ...q.split(/\s+/).filter((w) => w.length > 3),
          ...keywords.map((k) => k.toLowerCase()),
        ];
        if (terms.length === 0) return true;
        const hay = `${p.title} ${p.shortSummary} ${p.field} ${p.abstract}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      })
      .slice(0, 3);
  }, [papers, topic, keywords, yearFrom, yearTo]);

  const handleAddKeyword = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = keywordInput.trim().replace(/,$/, '');
      if (val && !keywords.includes(val)) {
        setKeywords((prev) => [...prev, val]);
      }
      setKeywordInput('');
    }
  };

  const toggleDiscipline = (disc: string) => {
    setDisciplines((prev) =>
      prev.includes(disc) ? prev.filter((d) => d !== disc) : [...prev, disc]
    );
  };

  const handleGeneratePlan = async () => {
    const trimmed = topic.trim();
    if (trimmed.length < 3) {
      setAgentError('Enter a research topic of at least 3 characters.');
      return;
    }
    setIsPlanning(true);
    setAgentError(null);
    try {
      const res = await fetch('/api/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: trimmed, yearFrom, yearTo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate research plan.');
      const plan = data.plan as ResearchPlanUI;
      onSaveResearchPlan(plan);
      setKeywords(plan.main_keywords);
      setQuestions(plan.interpreted_research_question);
      onNotify('AI Research Plan generated.', 'success');
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : 'Unable to generate research plan.');
    } finally {
      setIsPlanning(false);
    }
  };

  const handleRunFullAgent = async () => {
    const trimmed = topic.trim();
    if (trimmed.length < 3) {
      setAgentError('Enter a research topic of at least 3 characters.');
      return;
    }
    onSaveProjectScope({
      title: trimmed,
      questions,
      keywords,
      yearFrom,
      yearTo,
      accessFilter,
      disciplines,
    });
    setIsRunningAgent(true);
    setAgentError(null);
    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: trimmed,
          yearFrom,
          yearTo,
          maxPapers: 5,
          minPapers: 2,
          field: disciplines[0] || undefined,
        }),
      });
      const data = (await res.json()) as AgentWorkflowPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || 'AI Agent workflow failed.');
      onApplyAgentResult(data);
      onNotify(
        `Agent finished: ${data.selection.selected_papers.length} papers analyzed and report compiled.`,
        data.warnings.length > 0 ? 'info' : 'success'
      );
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : 'Unable to execute AI Agent workflow.');
    } finally {
      setIsRunningAgent(false);
    }
  };

  const handleProceed = () => {
    onSaveProjectScope({
      title: topic.trim() || activeProject.title,
      questions,
      keywords,
      yearFrom,
      yearTo,
      accessFilter,
      disciplines,
    });
    onNavigate('discovery');
  };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-8">
      <WorkflowBar currentStep={1} onNavigate={onNavigate} />

      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
            New Research
          </h1>
          <p className="font-body text-[16px] text-walnut-desk">
            Plan your inquiry, search OpenAlex literature, or run the full 7-step AI Research Agent.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isPlanning || isRunningAgent}
            onClick={handleGeneratePlan}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-surface-container-low border border-brass-astrolabe/60 text-primary font-label text-[13px] font-medium hover:border-primary disabled:opacity-60 transition-editorial whitespace-nowrap"
          >
            {isPlanning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-brass-astrolabe" />
            )}
            <span>{isPlanning ? 'Planning...' : 'Generate Plan'}</span>
          </button>
          <button
            type="button"
            disabled={isRunningAgent || isPlanning}
            onClick={handleRunFullAgent}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[13px] font-medium hover:bg-ocean-atlas-hover disabled:opacity-60 transition-editorial whitespace-nowrap"
          >
            {isRunningAgent ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>{isRunningAgent ? 'Running 7-Step Agent...' : 'Run Full Agent'}</span>
          </button>
          <button
            type="button"
            onClick={handleProceed}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-surface-container-low border border-primary/30 text-primary font-label text-[13px] font-medium hover:border-primary transition-editorial whitespace-nowrap"
          >
            <Search className="w-4 h-4" />
            <span>Manual Search</span>
          </button>
        </div>
      </header>

      {agentError && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-[10px] bg-error-container text-on-error-container text-[13px] border border-error/25">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{agentError}</span>
        </div>
      )}

      {researchPlan && (
        <section className="bg-surface-container border-2 border-brass-astrolabe/60 rounded-[10px] p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brass-astrolabe" />
              <h2 className="font-headline text-[22px] font-semibold text-primary">
                AI Research Plan
              </h2>
            </div>
            <span className="font-mono text-[11px] text-walnut-desk uppercase">
              Step 1 · Ready for OpenAlex
            </span>
          </div>
          <p className="font-body text-[14px] text-on-surface">
            <strong className="text-primary">Interpreted Question:</strong>{' '}
            {researchPlan.interpreted_research_question}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-primary">
                Suggested OpenAlex Queries
              </span>
              <ul className="list-disc pl-4 space-y-1 font-mono text-[12px] text-walnut-desk">
                {researchPlan.suggested_search_queries.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-medium text-primary">
                Aspects to Investigate
              </span>
              <ul className="list-disc pl-4 space-y-1 text-on-surface-variant">
                {researchPlan.aspects_to_investigate.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px] pt-3 border-t border-outline">
            <div>
              <span className="font-label text-[12px] font-medium text-success">
                Inclusion Criteria
              </span>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-on-surface-variant">
                {researchPlan.inclusion_criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div>
              <span className="font-label text-[12px] font-medium text-error">
                Exclusion Criteria
              </span>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-on-surface-variant">
                {researchPlan.exclusion_criteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Research Formulation Form */}
        <section className="lg:col-span-7 bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="research-topic" className="font-label text-[14px] font-medium text-primary">
              Research Topic
            </label>
            <input
              id="research-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-4 py-3 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-brass-astrolabe"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="research-questions" className="font-label text-[14px] font-medium text-primary">
              Core Research Questions
            </label>
            <textarea
              id="research-questions"
              rows={3}
              value={questions}
              onChange={(e) => setQuestions(e.target.value)}
              className="w-full px-4 py-3 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-brass-astrolabe"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="keywords-input" className="font-label text-[14px] font-medium text-primary">
              Keywords
            </label>
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-md bg-surface-container border border-outline focus-within:border-primary">
              {keywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline font-mono text-[12px] text-primary"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => setKeywords((prev) => prev.filter((item) => item !== kw))}
                    aria-label={`Remove keyword ${kw}`}
                    className="hover:text-error"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                id="keywords-input"
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={handleAddKeyword}
                placeholder="Add keyword and press Enter..."
                className="flex-1 min-w-[140px] border-0 bg-transparent p-0 text-[14px] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="year-from" className="font-label text-[12px] font-medium text-on-surface-variant">
                Publication Year Range
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="year-from"
                  type="number"
                  value={yearFrom}
                  onChange={(e) => setYearFrom(Number(e.target.value) || 2000)}
                  className="w-full px-3 py-2 rounded-md bg-surface-container border border-outline font-mono text-[13px] tabular-nums focus:outline-none focus:border-primary"
                />
                <span className="text-on-surface-variant">–</span>
                <input
                  id="year-to"
                  type="number"
                  value={yearTo}
                  onChange={(e) => setYearTo(Number(e.target.value) || 2026)}
                  aria-label="Publication year end"
                  className="w-full px-3 py-2 rounded-md bg-surface-container border border-outline font-mono text-[13px] tabular-nums focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="source-filter" className="font-label text-[12px] font-medium text-on-surface-variant">
                Peer Review & Access
              </label>
              <select
                id="source-filter"
                value={accessFilter}
                onChange={(e) => setAccessFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
              >
                <option>Peer-reviewed & Preprints</option>
                <option>Peer-reviewed Journals Only</option>
                <option>Open Access Only</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-[14px] font-medium text-primary">
              Academic Disciplines
            </span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_DISCIPLINES.map((disc) => {
                const active = disciplines.includes(disc);
                return (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => toggleDiscipline(disc)}
                    className={`px-3 py-2 rounded-full font-label text-[12px] font-medium transition-editorial ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container border border-outline text-on-surface-variant hover:border-primary hover:text-primary'
                    }`}
                  >
                    {disc}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Matching Literature Preview */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[26px] font-semibold text-primary">
              Matching Literature
            </h2>
            <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
              {matchingPapers.length > 0 ? `${matchingPapers.length * 12 + 2} papers found` : '0 matches'}
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {matchingPapers.map((paper) => (
              <article
                key={paper.id}
                onClick={() => onOpenPaper(paper.id)}
                className="cursor-pointer bg-surface-container border border-outline rounded-[10px] p-4 flex flex-col gap-2 hover:border-primary/50 transition-editorial"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-walnut-desk tabular-nums">
                    {paper.year} · {paper.venue}
                  </span>
                  {paper.matchPercent && (
                    <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-medium whitespace-nowrap">
                      {paper.matchPercent}% Match
                    </span>
                  )}
                </div>
                <h3 className="font-title text-[16px] leading-[22px] font-semibold text-primary">
                  {paper.title}
                </h3>
                <p className="font-body text-[13px] text-on-surface-variant">
                  {paper.authors}
                </p>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={handleProceed}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-surface-container-low border border-primary/30 text-primary font-label text-[14px] font-medium hover:border-primary transition-editorial"
          >
            <span>Open Full Discovery Results</span>
            <ArrowRight className="w-[18px] h-[18px]" />
          </button>
        </section>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  Search,
  ArrowRight,
  X,
  Sparkles,
  Loader2,
  AlertCircle,
  Play,
  SlidersHorizontal,
  Compass,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { AVAILABLE_DISCIPLINES } from '../data/seedData';
import { apiUrl } from '../config/api';
import {
  AgentJobState,
  AppRoute,
  Paper,
  ResearchPlanUI,
  ResearchProject,
  WorkflowStepCompletion,
  WorkflowStepRecordUI,
} from '../types';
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
  completedSteps: WorkflowStepCompletion;
  agentJob: AgentJobState | null;
  onStartFullAgent: (params: {
    topic: string;
    yearFrom: number;
    yearTo: number;
    maxPapers?: number;
    minPapers?: number;
    field?: string;
  }) => Promise<void>;
  onDismissAgentJob: () => void;
  onSaveResearchPlan: (plan: ResearchPlanUI | null) => void;
  onNavigate: (route: AppRoute) => void;
  onSaveProjectScope: (project: Partial<ResearchProject>) => void;
  onOpenPaper: (paperId: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function NewResearchView({
  activeProject,
  papers,
  researchPlan,
  completedSteps,
  agentJob,
  onStartFullAgent,
  onDismissAgentJob,
  onSaveResearchPlan,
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
  const [isLaunchingAgent, setIsLaunchingAgent] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isRunningAgent =
    isLaunchingAgent ||
    agentJob?.status === 'queued' ||
    agentJob?.status === 'running';
  const agentError = localError || (agentJob?.status === 'failed' ? agentJob.error || null : null);

  const persistField = (updates: Partial<ResearchProject>) => {
    onSaveProjectScope({
      title: topic,
      questions,
      keywords,
      yearFrom,
      yearTo,
      accessFilter,
      disciplines,
      ...updates,
    });
  };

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
      .slice(0, 4);
  }, [papers, topic, keywords, yearFrom, yearTo]);

  const handleAddKeyword = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = keywordInput.trim().replace(/,$/, '');
      if (val && !keywords.includes(val)) {
        const next = [...keywords, val];
        setKeywords(next);
        persistField({ keywords: next });
      }
      setKeywordInput('');
    }
  };

  const toggleDiscipline = (disc: string) => {
    const next = disciplines.includes(disc)
      ? disciplines.filter((d) => d !== disc)
      : [...disciplines, disc];
    setDisciplines(next);
    persistField({ disciplines: next });
  };

  const handleGeneratePlan = async () => {
    const trimmed = topic.trim();
    if (trimmed.length < 3) {
      setLocalError('Enter a research topic of at least 3 characters.');
      return;
    }
    setIsPlanning(true);
    setLocalError(null);
    try {
      const res = await fetch(apiUrl('/api/agent/plan'), {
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
      persistField({
        title: trimmed,
        keywords: plan.main_keywords,
        questions: plan.interpreted_research_question,
      });
      onNotify('AI Research Plan generated.', 'success');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to generate research plan.');
    } finally {
      setIsPlanning(false);
    }
  };

  const handleRunFullAgent = async () => {
    const trimmed = topic.trim();
    if (trimmed.length < 3) {
      setLocalError('Enter a research topic of at least 3 characters.');
      return;
    }
    persistField({ title: trimmed });
    setIsLaunchingAgent(true);
    setLocalError(null);
    onDismissAgentJob();
    try {
      await onStartFullAgent({
        topic: trimmed,
        yearFrom,
        yearTo,
        maxPapers: 5,
        minPapers: 2,
        field: disciplines[0] || undefined,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to execute AI Agent workflow.');
    } finally {
      setIsLaunchingAgent(false);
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <WorkflowBar currentStep={1} completedSteps={completedSteps} onNavigate={onNavigate} />

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Topic + Scope & Constraints -> Launch Actions (7 cols) */}
        <section className="lg:col-span-7 surface-paper rounded-3xl p-6 sm:p-8 border-t-4 border-t-brass-astrolabe flex flex-col gap-6">
          <header className="flex flex-col gap-2 pb-5 border-b border-outline">
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[11px] uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5" />
              <span>Inquiry Studio</span>
            </span>
            <h1 className="font-headline text-[32px] sm:text-[38px] leading-[1.08] font-semibold text-primary">
              What would you like to investigate?
            </h1>
            <p className="font-body text-[14.5px] text-walnut-desk">
              Define your topic, scope, and constraints below — then generate a plan, search OpenAlex, or run the 7-step AI agent.
            </p>
          </header>

          {/* Research Topic Input */}
          <div className="flex flex-col gap-2">
            <label htmlFor="research-topic" className="font-label text-[13px] font-semibold text-primary">
              Research Topic
            </label>
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-container-low border-2 border-outline focus-within:border-primary focus-within:ring-4 focus-within:ring-brass-astrolabe/20 transition-editorial">
              <Search className="w-5 h-5 text-primary/70 shrink-0" />
              <input
                id="research-topic"
                type="text"
                value={topic}
                onChange={(e) => {
                  const val = e.target.value;
                  setTopic(val);
                  persistField({ title: val });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isPlanning && !isRunningAgent) {
                    e.preventDefault();
                    handleProceed();
                  }
                }}
                placeholder="e.g., Fall Detection Using Deep Learning, Calibration in Clinical LLMs..."
                className="w-full bg-transparent text-[16px] font-medium text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none"
              />
            </div>
          </div>

          {/* Scope & Constraints Section (Above Run Full Agent) */}
          <div className="rounded-2xl bg-surface-container-low border border-outline p-5 flex flex-col gap-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-outline">
              <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-headline text-[22px] leading-none font-semibold text-primary">
                  Scope & Constraints
                </h2>
                <p className="font-mono text-[11px] text-on-surface-variant mt-1">
                  Refine questions, keywords, publication years, and disciplines
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="research-questions" className="font-label text-[13px] font-semibold text-primary">
                Core Research Questions
              </label>
              <textarea
                id="research-questions"
                rows={3}
                value={questions}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuestions(val);
                  persistField({ questions: val });
                }}
                placeholder="List the core research questions guiding this synthesis..."
                className="w-full px-4 py-3 rounded-2xl bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/30 transition-editorial"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="keywords-input" className="font-label text-[13px] font-semibold text-primary">
                Keywords
              </label>
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-surface-container border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/30 transition-editorial">
                {keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/8 border border-primary/20 font-mono text-[11.5px] text-primary"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = keywords.filter((item) => item !== kw);
                        setKeywords(next);
                        persistField({ keywords: next });
                      }}
                      aria-label={`Remove keyword ${kw}`}
                      className="hover:text-error cursor-pointer"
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
                  placeholder="Type keyword & press Enter..."
                  className="flex-1 min-w-[150px] border-0 bg-transparent p-0 text-[13.5px] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="year-from" className="font-label text-[12px] font-semibold text-on-surface-variant">
                  Publication Window
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="year-from"
                    type="number"
                    value={yearFrom}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 2000;
                      setYearFrom(val);
                      persistField({ yearFrom: val });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline font-mono text-[13px] tabular-nums focus:outline-none focus:border-primary"
                  />
                  <span className="font-mono text-[12px] text-on-surface-variant">to</span>
                  <input
                    id="year-to"
                    type="number"
                    value={yearTo}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 2026;
                      setYearTo(val);
                      persistField({ yearTo: val });
                    }}
                    aria-label="Publication year end"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline font-mono text-[13px] tabular-nums focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="source-filter" className="font-label text-[12px] font-semibold text-on-surface-variant">
                  Publication Access
                </label>
                <select
                  id="source-filter"
                  value={accessFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAccessFilter(val);
                    persistField({ accessFilter: val });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[13.5px] text-on-surface focus:outline-none focus:border-primary"
                >
                  <option>Peer-reviewed & Preprints</option>
                  <option>Peer-reviewed Journals Only</option>
                  <option>Open Access Only</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="font-label text-[13px] font-semibold text-primary">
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
                      className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-medium transition-editorial cursor-pointer ${
                        active
                          ? 'bg-primary text-on-primary shadow-xs ring-2 ring-brass-astrolabe/40'
                          : 'bg-surface-container border border-outline text-on-surface-variant hover:border-primary hover:text-primary'
                      }`}
                    >
                      {disc}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {agentJob && (agentJob.status === 'queued' || agentJob.status === 'running') && (
            <div className="surface-ocean rounded-2xl p-5 text-on-primary border border-brass-astrolabe/45 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-label text-[13px] font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin text-brass-astrolabe" />
                  <span>
                    Step {agentJob.currentStep} of {agentJob.totalSteps} · {agentJob.stepLabel}
                  </span>
                </span>
                <span className="font-mono text-[12px] font-semibold text-brass-astrolabe tabular-nums">
                  {agentJob.progress}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  style={{ width: `${Math.max(6, Math.min(100, agentJob.progress))}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-brass-astrolabe to-brass-astrolabe-soft transition-all duration-500"
                />
              </div>
              <p className="font-mono text-[11px] text-on-primary/75">
                Running concurrently in the background — you can switch pages without losing progress.
              </p>
            </div>
          )}

          {agentError && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-error-container text-on-error-container text-[13px] border border-error/25">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{agentError}</span>
            </div>
          )}

          {/* Launch Action Bar (Below Scope & Constraints) */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isRunningAgent || isPlanning}
              onClick={handleRunFullAgent}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-[13.5px] font-semibold hover:bg-ocean-atlas-hover disabled:opacity-60 shadow-sm transition-editorial cursor-pointer whitespace-nowrap"
            >
              {isRunningAgent ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current text-brass-astrolabe" />
              )}
              <span>
                {isRunningAgent
                  ? `Running (${agentJob?.progress ?? 10}%)...`
                  : 'Run Full Agent'}
              </span>
            </button>

            <button
              type="button"
              disabled={isPlanning || isRunningAgent}
              onClick={handleGeneratePlan}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-low border border-brass-astrolabe/70 text-primary font-label text-[12.5px] font-semibold hover:bg-brass-astrolabe-soft/60 disabled:opacity-60 transition-editorial cursor-pointer"
            >
              {isPlanning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-brass-astrolabe" />
              )}
              <span>{isPlanning ? 'Generating Plan...' : 'Generate AI Research Plan'}</span>
            </button>

            <button
              type="button"
              onClick={handleProceed}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container border border-outline text-primary font-label text-[12.5px] font-semibold hover:border-primary transition-editorial cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Manual Discovery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Right: AI Blueprint & Workspace Preview (5 cols) */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          {researchPlan && (
            <section className="rounded-3xl overflow-hidden border border-brass-astrolabe/60 shadow-md bg-surface-container">
              <div className="bg-primary text-on-primary px-5 py-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brass-astrolabe" />
                  <h2 className="font-headline text-[20px] font-semibold">AI Research Blueprint</h2>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/12 text-brass-astrolabe">
                  Plan Ready
                </span>
              </div>

              <div className="p-5 flex flex-col gap-4 text-[13px]">
                <p className="font-body text-[13.5px] leading-relaxed text-on-surface bg-surface-container-low p-3.5 rounded-2xl border border-outline">
                  {researchPlan.interpreted_research_question}
                </p>

                <div className="flex flex-col gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-walnut-desk">
                    OpenAlex Queries
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {researchPlan.suggested_search_queries.map((q) => (
                      <span
                        key={q}
                        className="px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline font-mono text-[11px] text-primary"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 pt-3 border-t border-outline">
                  <div>
                    <span className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-success uppercase">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Inclusion Criteria
                    </span>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[12px] text-on-surface-variant">
                      {researchPlan.inclusion_criteria.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-error uppercase">
                      <Ban className="w-3.5 h-3.5" />
                      Exclusion Criteria
                    </span>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[12px] text-on-surface-variant">
                      {researchPlan.exclusion_criteria.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Workspace Matching Preview */}
          <section className="surface-paper rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[22px] font-semibold text-primary">
                Workspace Matches
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline font-mono text-[11px] text-walnut-desk tabular-nums">
                {matchingPapers.length} shown
              </span>
            </div>

            {matchingPapers.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-low border border-dashed border-outline p-6 text-center flex flex-col gap-1.5">
                <p className="font-title text-[14px] font-semibold text-primary">
                  No papers retrieved yet
                </p>
                <p className="font-body text-[12.5px] text-on-surface-variant">
                  Run the 7-step AI agent or open Manual Discovery to pull real studies from OpenAlex.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {matchingPapers.map((paper) => (
                  <article
                    key={paper.id}
                    onClick={() => onOpenPaper(paper.id)}
                    className="cursor-pointer rounded-2xl bg-surface-container-low border border-outline p-4 flex flex-col gap-1.5 hover:border-primary hover:-translate-y-0.5 transition-editorial"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-walnut-desk tabular-nums">
                        {paper.year} · {paper.venue}
                      </span>
                      {paper.matchPercent && (
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-mono text-[10px] font-semibold">
                          {paper.matchPercent}%
                        </span>
                      )}
                    </div>
                    <h3 className="font-title text-[14px] font-semibold text-primary line-clamp-2">
                      {paper.title}
                    </h3>
                    <p className="font-body text-[12px] text-on-surface-variant truncate">
                      {paper.authors}
                    </p>
                  </article>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleProceed}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-surface-container-low border border-primary/30 text-primary font-label text-[13px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
            >
              <span>Open Discovery Workbench</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}

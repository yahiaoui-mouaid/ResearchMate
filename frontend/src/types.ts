export type AppRoute =
  | 'overview'
  | 'new-research'
  | 'discovery'
  | 'compare'
  | 'reports'
  | 'library'
  | 'analysis'
  | 'settings'
  | 'auth';

export type ProjectStatus = 'Active Synthesis' | 'Literature Review' | 'Report Drafted';
export type AnalysisStatus = 'Analyzed' | 'In Progress' | 'Needs Review';
export type ReadingStatus = 'Completed' | 'Reading' | 'To Read';
export type CitationStyle =
  | 'APA 7th Edition'
  | 'Chicago (Notes & Bibliography)'
  | 'MLA 9th Edition'
  | 'IEEE';
export type ReadingSurface = 'parchment' | 'ivory';

export type FieldGroundingStatus = 'reported' | 'not_reported' | 'unclear';
export type UserRole = 'normal' | 'manager' | 'admin';

export interface AuthAccount {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
}

export interface FieldEvidence {
  value: string;
  status: FieldGroundingStatus;
  evidence: string | null;
}

export interface PaperAnalysis {
  summary: string;
  problem: string;
  methodology: string;
  dataset: string;
  mainResults: string;
  limitations: string;
  contributions: string[];
  updatedAt?: string;
  analysisBasis?: 'abstract' | 'full_text';
  agentStatus?: 'success' | 'missing_abstract' | 'failed' | 'skipped';
  caveat?: string;
  missingInformation?: string[];
  fields?: {
    research_problem?: FieldEvidence | null;
    methodology?: FieldEvidence | null;
    dataset?: FieldEvidence | null;
    main_results?: FieldEvidence | null;
    limitations?: FieldEvidence | null;
    key_contributions?: FieldEvidence | null;
  };
}

export interface PaperSelectionDecisionUI {
  paper_id: string | null;
  title: string;
  selected: boolean;
  relevance_score: number;
  matched_terms: string[];
  reason: string;
  has_abstract: boolean;
}

export interface ResearchPlanUI {
  original_topic: string;
  interpreted_research_question: string;
  main_keywords: string[];
  alternative_terms: string[];
  suggested_search_queries: string[];
  inclusion_criteria: string[];
  exclusion_criteria: string[];
  aspects_to_investigate: string[];
  suggested_analysis_focus: string;
}

export interface WorkflowStepRecordUI {
  step: string;
  status: 'completed' | 'skipped' | 'warning' | 'failed';
  detail: string;
}

export interface PaperReference {
  authors: string;
  year: number;
  title: string;
  venue: string;
}

export interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  venue: string;
  doi: string;
  field: string;
  paperType: 'Journal Article' | 'Conference Paper' | 'Preprint';
  collection: string;
  tags: string[];
  matchPercent?: number;
  citedByCount?: number;
  sourceProvider?: 'openalex' | 'library' | 'imported';
  openAccessUrl?: string | null;
  selectionDecision?: PaperSelectionDecisionUI;
  shortSummary: string;
  abstract: string;
  references: PaperReference[];
  totalReferencesCount: number;
  analysisStatus: AnalysisStatus;
  readingStatus: ReadingStatus;
  saved: boolean;
  savedAt?: string;
  analysis: PaperAnalysis;
  comparisonProfile: {
    shortTitle: string;
    shortAuthors: string;
    objective: string;
    methodology: string;
    dataset: string;
    metrics: string;
    results: string;
    limitations: string;
  };
}

export interface ResearchProject {
  id: string;
  title: string;
  questions: string;
  keywords: string[];
  yearFrom: number;
  yearTo: number;
  accessFilter: string;
  disciplines: string[];
  dateLabel: string;
  status: ProjectStatus;
  paperCount: number;
  archived: boolean;
}

export interface ComparisonDimension {
  label: string;
  values: string[];
}

export interface AgentComparisonDimensionUI {
  dimension: string;
  label?: string;
  comparison_status: 'comparable' | 'partially_comparable' | 'not_comparable' | 'insufficient_data';
  summary: string;
  cited_paper_ids: string[];
  unavailable_paper_ids: string[];
  comparability_note: string | null;
}

export interface AgentComparisonUI {
  compared_paper_ids: string[];
  excluded_from_comparison_ids: string[];
  dimensions: AgentComparisonDimensionUI[];
  comparability_warning: string;
  status: 'completed' | 'single_paper' | 'insufficient_papers';
}

export interface ComparisonSynthesis {
  similarities: string;
  differences: string;
  synthesisSummary: string;
  dimensions?: ComparisonDimension[];
  agentComparison?: AgentComparisonUI;
  generatedAt?: string;
}

export interface ReportReferenceEntryUI {
  reference_number: number;
  paper_id: string;
  title: string;
  authors: string[];
  publication_year: number | null;
  doi: string | null;
  paper_url: string | null;
  open_access_url: string | null;
  formatted_citation: string;
}

export interface ReportOverviewItemUI {
  paper_id: string;
  title: string;
  authors: string[];
  publication_year: number | null;
  main_research_objective: string;
  main_methodology: string;
  analysis_status: string;
  source_url: string | null;
}

export interface ResearchReport {
  id: string;
  topic: string;
  title: string;
  paperIds: string[];
  introduction: string;
  overview: string;
  methodologyComparison: string;
  keyFindings: string;
  challenges: string;
  futureDirections: string;
  savedAt: string;
  overviewItems?: ReportOverviewItemUI[];
  referencesList?: ReportReferenceEntryUI[];
  caveats?: string[];
  markdown?: string;
}

export interface UserProfile {
  name: string;
  initials: string;
  institution: string;
  sidebarSubtitle: string;
  email: string;
  orcid: string;
  role?: UserRole;
  citationStyle: CitationStyle;
  readingSurface: ReadingSurface;
  notifyAnalysisComplete: boolean;
  notifyWeeklyDigest: boolean;
  twoFactorEnabled: boolean;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

export interface AgentJobState {
  jobId: string;
  topic: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  currentStep: number;
  totalSteps: number;
  stepLabel: string;
  progress: number;
  trace: WorkflowStepRecordUI[];
  error?: string | null;
}

export interface WorkflowStepCompletion {
  1: boolean;
  2: boolean;
  3: boolean;
  4: boolean;
}

export interface ProjectSnapshot {
  papers: Paper[];
  selectedCompareIds: string[];
  comparisonSynthesis: ComparisonSynthesis;
  reports: ResearchReport[];
  researchPlan: ResearchPlanUI | null;
  agentTrace: WorkflowStepRecordUI[];
  agentWarnings: string[];
}

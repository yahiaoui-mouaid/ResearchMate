import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AgentJobState,
  AppRoute,
  AuthAccount,
  ComparisonSynthesis,
  Paper,
  PaperAnalysis,
  ProjectSnapshot,
  ReadingStatus,
  ResearchPlanUI,
  ResearchProject,
  ResearchReport,
  ToastMessage,
  UserProfile,
  WorkflowStepCompletion,
  WorkflowStepRecordUI,
} from './types';
import {
  DEFAULT_USER_PROFILE,
  EMPTY_PROJECT,
  INITIAL_COLLECTIONS,
  INITIAL_COMPARISON_SYNTHESIS,
  INITIAL_PAPERS,
  INITIAL_PROJECTS,
  INITIAL_REPORTS,
} from './data/seedData';
import {
  authFetch,
  clearStoredTokens,
  getCurrentUser,
  getStoredTokens,
  setStoredTokens,
} from './services/authApi';
import { Sidebar } from './components/Sidebar';
import { ToastBanner } from './components/ToastBanner';
import { AgentJobBanner } from './components/AgentJobBanner';
import { OverviewDashboard } from './views/OverviewDashboard';
import { AgentWorkflowPayload, NewResearchView } from './views/NewResearchView';
import { ResearchDiscoveryView } from './views/ResearchDiscoveryView';
import { ComparePapersView } from './views/ComparePapersView';
import { ResearchReportsView } from './views/ResearchReportsView';
import { MyLibraryView } from './views/MyLibraryView';
import { PaperAnalysisView } from './views/PaperAnalysisView';
import { SettingsView } from './views/SettingsView';
import { AuthView } from './views/AuthView';

const LEGACY_STORAGE_KEYS = [
  'researchmate_workspace_v1',
  'researchmate_state_v2',
  'researchmate_state_v3',
  'researchmate_state_v4',
];
const STORAGE_KEY = 'researchmate_workspace_v2';
const ACTIVE_AGENT_JOB_KEY = 'researchmate_active_agent_job';

function loadStoredAgentJob(): AgentJobState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_AGENT_JOB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AgentJobState;
    if (parsed?.jobId && (parsed.status === 'queued' || parsed.status === 'running')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

interface PersistedWorkspace {
  user: UserProfile;
  projects: ResearchProject[];
  projectSnapshots: Record<string, ProjectSnapshot>;
  papers: Paper[];
  collections: string[];
  reports: ResearchReport[];
  comparisonSynthesis: ComparisonSynthesis;
  selectedCompareIds: string[];
  activeProjectId: string;
  researchPlan?: ResearchPlanUI | null;
  agentTrace?: WorkflowStepRecordUI[];
  agentWarnings?: string[];
}

function loadWorkspace(): PersistedWorkspace {
  try {
    LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (parsed.papers && parsed.projects && parsed.user) {
        return {
          user: { ...DEFAULT_USER_PROFILE, ...parsed.user },
          projects: parsed.projects,
          projectSnapshots: parsed.projectSnapshots || {},
          papers: parsed.papers,
          collections: parsed.collections || INITIAL_COLLECTIONS,
          reports: parsed.reports || INITIAL_REPORTS,
          comparisonSynthesis: parsed.comparisonSynthesis || INITIAL_COMPARISON_SYNTHESIS,
          selectedCompareIds: parsed.selectedCompareIds || [],
          activeProjectId: parsed.activeProjectId || parsed.projects[0]?.id || EMPTY_PROJECT.id,
          researchPlan: parsed.researchPlan || null,
          agentTrace: parsed.agentTrace || [],
          agentWarnings: parsed.agentWarnings || [],
        };
      }
    }
  } catch {
    // Ignore storage read errors and fall back to clean defaults
  }
  return {
    user: DEFAULT_USER_PROFILE,
    projects: INITIAL_PROJECTS,
    projectSnapshots: {},
    papers: INITIAL_PAPERS,
    collections: INITIAL_COLLECTIONS,
    reports: INITIAL_REPORTS,
    comparisonSynthesis: INITIAL_COMPARISON_SYNTHESIS,
    selectedCompareIds: [],
    activeProjectId: EMPTY_PROJECT.id,
    researchPlan: null,
    agentTrace: [],
    agentWarnings: [],
  };
}

function hasWorkspaceData(ws: PersistedWorkspace): boolean {
  const proj = ws.projects.find((p) => p.id === ws.activeProjectId);
  return Boolean(
    (proj && proj.title.trim().length > 0) ||
      ws.papers.length > 0 ||
      ws.reports.length > 0 ||
      ws.researchPlan ||
      ws.comparisonSynthesis.similarities.trim()
  );
}

function buildSnapshotFromWorkspace(ws: PersistedWorkspace): ProjectSnapshot {
  return {
    papers: ws.papers,
    selectedCompareIds: ws.selectedCompareIds,
    comparisonSynthesis: ws.comparisonSynthesis,
    reports: ws.reports,
    researchPlan: ws.researchPlan || null,
    agentTrace: ws.agentTrace || [],
    agentWarnings: ws.agentWarnings || [],
  };
}

function deriveProjectStatus(ws: PersistedWorkspace): ResearchProject['status'] {
  if (ws.reports.length > 0) return 'Report Drafted';
  if (ws.comparisonSynthesis.similarities.trim() || ws.papers.length >= 2) {
    return 'Active Synthesis';
  }
  return 'Literature Review';
}

function saveActiveIntoSnapshots(ws: PersistedWorkspace): {
  projects: ResearchProject[];
  projectSnapshots: Record<string, ProjectSnapshot>;
} {
  if (!hasWorkspaceData(ws)) {
    return { projects: ws.projects, projectSnapshots: ws.projectSnapshots };
  }
  const snap = buildSnapshotFromWorkspace(ws);
  const existing = ws.projects.find((p) => p.id === ws.activeProjectId);
  const today = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (existing) {
    const updatedProjects = ws.projects.map((p) =>
      p.id === existing.id
        ? {
            ...p,
            paperCount: ws.papers.length,
            status: deriveProjectStatus(ws),
          }
        : p
    );
    return {
      projects: updatedProjects,
      projectSnapshots: {
        ...ws.projectSnapshots,
        [existing.id]: snap,
      },
    };
  }

  const fallbackTitle =
    ws.researchPlan?.original_topic ||
    ws.reports[0]?.topic ||
    ws.papers[0]?.title ||
    'Untitled Research';
  const createdId = ws.activeProjectId || `proj-${Date.now()}`;
  const createdProject: ResearchProject = {
    ...EMPTY_PROJECT,
    id: createdId,
    title: fallbackTitle,
    keywords: ws.researchPlan?.main_keywords || [],
    dateLabel: today,
    status: deriveProjectStatus(ws),
    paperCount: ws.papers.length,
  };
  return {
    projects: [createdProject, ...ws.projects],
    projectSnapshots: {
      ...ws.projectSnapshots,
      [createdId]: snap,
    },
  };
}

export default function App() {
  const [workspace, setWorkspace] = useState<PersistedWorkspace>(() => loadWorkspace());
  const [authToken, setAuthToken] = useState<string | null>(() => getStoredTokens()?.access ?? null);
  const [authAccount, setAuthAccount] = useState<AuthAccount | null>(null);
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('new-research');
  const [activePaperId, setActivePaperId] = useState<string>(
    () => loadWorkspace().papers[0]?.id || ''
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [activeAgentJob, setActiveAgentJob] = useState<AgentJobState | null>(() =>
    loadStoredAgentJob()
  );

  // Persist active agent job metadata so switching pages or refreshing resumes live polling
  useEffect(() => {
    try {
      if (
        activeAgentJob &&
        (activeAgentJob.status === 'queued' || activeAgentJob.status === 'running')
      ) {
        localStorage.setItem(ACTIVE_AGENT_JOB_KEY, JSON.stringify(activeAgentJob));
      } else {
        localStorage.removeItem(ACTIVE_AGENT_JOB_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeAgentJob]);

  // Hydrate authenticated Django user from stored JWT tokens on startup
  useEffect(() => {
    const tokens = getStoredTokens();
    if (!tokens?.access) return;
    let cancelled = false;
    getCurrentUser()
      .then((account: AuthAccount) => {
        if (cancelled) return;
        const latestTokens = getStoredTokens();
        setAuthToken(latestTokens?.access ?? tokens.access);
        setAuthAccount(account);
        const fullName =
          `${account.first_name || ''} ${account.last_name || ''}`.trim() ||
          account.email.split('@')[0];
        const initials =
          account.first_name && account.last_name
            ? `${account.first_name[0]}${account.last_name[0]}`.toUpperCase()
            : fullName.slice(0, 2).toUpperCase();
        setWorkspace((prev) => ({
          ...prev,
          user: {
            ...prev.user,
            name: fullName,
            initials,
            email: account.email,
            role: account.role,
            sidebarSubtitle:
              account.role === 'admin'
                ? 'System Admin'
                : account.role === 'manager'
                  ? 'Research Manager'
                  : 'Researcher',
          },
        }));
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredTokens();
        setAuthToken(null);
        setAuthAccount(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore quota errors
    }
  }, [workspace]);

  // Sync reading surface theme attribute
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reading-surface',
      workspace.user.readingSurface
    );
  }, [workspace.user.readingSurface]);

  // Scroll to top when switching views
  const navigate = useCallback((route: AppRoute) => {
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const notify = useCallback(
    (text: string, tone: 'success' | 'info' | 'error' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeProject: ResearchProject =
    workspace.projects.find((p) => p.id === workspace.activeProjectId) || {
      ...EMPTY_PROJECT,
      id: workspace.activeProjectId || EMPTY_PROJECT.id,
    };

  // Merge active workspace snapshot with persisted snapshots so Overview & Library always see everything
  const effectiveSnapshots: Record<string, ProjectSnapshot> = {
    ...workspace.projectSnapshots,
    ...(workspace.projects.some((p) => p.id === workspace.activeProjectId)
      ? { [workspace.activeProjectId]: buildSnapshotFromWorkspace(workspace) }
      : {}),
  };

  const allWorkspacePapers: Paper[] = (() => {
    const byId = new Map<string, Paper>();
    workspace.papers.forEach((p) => byId.set(p.id, p));
    Object.values(workspace.projectSnapshots).forEach((snap) => {
      snap.papers.forEach((p) => {
        if (!byId.has(p.id)) byId.set(p.id, p);
      });
    });
    return Array.from(byId.values());
  })();

  const activePaper =
    allWorkspacePapers.find((p) => p.id === activePaperId) || allWorkspacePapers[0] || null;

  const handleStartNewResearch = useCallback(() => {
    setWorkspace((prev) => {
      const { projects, projectSnapshots } = saveActiveIntoSnapshots(prev);
      const freshId = `draft-${Date.now()}`;
      return {
        ...prev,
        projects,
        projectSnapshots,
        activeProjectId: freshId,
        papers: [],
        selectedCompareIds: [],
        comparisonSynthesis: INITIAL_COMPARISON_SYNTHESIS,
        reports: [],
        researchPlan: null,
        agentTrace: [],
        agentWarnings: [],
      };
    });
    setActivePaperId('');
    navigate('new-research');
  }, [navigate]);

  const handleOpenProject = (project: ResearchProject, targetRoute: AppRoute = 'discovery') => {
    setWorkspace((prev) => {
      if (prev.activeProjectId === project.id) {
        return prev;
      }
      const { projects, projectSnapshots } = saveActiveIntoSnapshots(prev);
      const restored = projectSnapshots[project.id];
      return {
        ...prev,
        projects,
        projectSnapshots,
        activeProjectId: project.id,
        papers: restored?.papers || [],
        selectedCompareIds: restored?.selectedCompareIds || [],
        comparisonSynthesis: restored?.comparisonSynthesis || INITIAL_COMPARISON_SYNTHESIS,
        reports: restored?.reports || [],
        researchPlan: restored?.researchPlan || null,
        agentTrace: restored?.agentTrace || [],
        agentWarnings: restored?.agentWarnings || [],
      };
    });
    navigate(targetRoute);
  };

  const handleOpenPaper = (paperId: string) => {
    setActivePaperId(paperId);
    navigate('analysis');
  };

  const handleToggleArchiveProject = (projectId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, archived: !p.archived } : p
      ),
    }));
    notify('Project archive status updated.', 'info');
  };

  const handleSaveProjectScope = (updates: Partial<ResearchProject>) => {
    setWorkspace((prev) => {
      const exists = prev.projects.some((p) => p.id === activeProject.id);
      if (!exists) {
        const created: ResearchProject = {
          ...EMPTY_PROJECT,
          ...updates,
          id: `proj-${Date.now()}`,
          dateLabel: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        };
        return {
          ...prev,
          projects: [created, ...prev.projects],
          activeProjectId: created.id,
        };
      }
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === activeProject.id ? { ...p, ...updates } : p
        ),
      };
    });
  };

  const handleToggleCompare = (paperId: string) => {
    setWorkspace((prev) => {
      const exists = prev.selectedCompareIds.includes(paperId);
      if (exists) {
        return {
          ...prev,
          selectedCompareIds: prev.selectedCompareIds.filter((id) => id !== paperId),
        };
      }
      if (prev.selectedCompareIds.length >= 5) {
        notify('You can compare up to 5 papers at a time.', 'info');
        return prev;
      }
      return {
        ...prev,
        selectedCompareIds: [...prev.selectedCompareIds, paperId],
      };
    });
  };

  const handleCompareFromAnalysis = (paperId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      selectedCompareIds: prev.selectedCompareIds.includes(paperId)
        ? prev.selectedCompareIds
        : [...prev.selectedCompareIds.slice(-4), paperId],
    }));
    navigate('compare');
  };

  const handleToggleSavePaper = (paperId: string) => {
    let savedNow = false;
    const toggleList = (list: Paper[]) =>
      list.map((p) => {
        if (p.id !== paperId) return p;
        savedNow = !p.saved;
        return { ...p, saved: savedNow, savedAt: savedNow ? 'Today' : undefined };
      });
    setWorkspace((prev) => {
      const nextSnapshots: Record<string, ProjectSnapshot> = {};
      for (const [pid, snap] of Object.entries(prev.projectSnapshots)) {
        nextSnapshots[pid] = { ...snap, papers: toggleList(snap.papers) };
      }
      return {
        ...prev,
        papers: toggleList(prev.papers),
        projectSnapshots: nextSnapshots,
      };
    });
    notify(
      savedNow ? 'Paper saved to My Library.' : 'Paper removed from My Library.',
      savedNow ? 'success' : 'info'
    );
  };

  const handleUpdateReadingStatus = (paperId: string, status: ReadingStatus) => {
    const updateList = (list: Paper[]) =>
      list.map((p) => (p.id === paperId ? { ...p, readingStatus: status } : p));
    setWorkspace((prev) => {
      const nextSnapshots: Record<string, ProjectSnapshot> = {};
      for (const [pid, snap] of Object.entries(prev.projectSnapshots)) {
        nextSnapshots[pid] = { ...snap, papers: updateList(snap.papers) };
      }
      return {
        ...prev,
        papers: updateList(prev.papers),
        projectSnapshots: nextSnapshots,
      };
    });
    notify(`Reading status set to ${status}.`, 'info');
  };

  const handleUpdateAnalysis = (paperId: string, analysis: PaperAnalysis) => {
    const updateList = (list: Paper[]) =>
      list.map((p) =>
        p.id === paperId
          ? {
              ...p,
              analysis,
              analysisStatus: 'Analyzed' as const,
              comparisonProfile: {
                ...p.comparisonProfile,
                methodology: analysis.methodology,
                dataset: analysis.dataset,
                results: analysis.mainResults,
                limitations: analysis.limitations,
              },
            }
          : p
      );
    setWorkspace((prev) => {
      const nextSnapshots: Record<string, ProjectSnapshot> = {};
      for (const [pid, snap] of Object.entries(prev.projectSnapshots)) {
        nextSnapshots[pid] = { ...snap, papers: updateList(snap.papers) };
      }
      return {
        ...prev,
        papers: updateList(prev.papers),
        projectSnapshots: nextSnapshots,
      };
    });
  };

  const handleAddCollection = (name: string) => {
    setWorkspace((prev) =>
      prev.collections.includes(name)
        ? prev
        : { ...prev, collections: [...prev.collections, name] }
    );
    notify(`Created collection "${name}".`, 'success');
  };

  const handleImportPaper = (incoming: Omit<Paper, 'id'>) => {
    const newPaper: Paper = { ...incoming, id: `imported-${Date.now()}` };
    setWorkspace((prev) => ({ ...prev, papers: [...prev.papers, newPaper] }));
    notify(`Imported "${newPaper.title}".`, 'success');
  };

  const handleAddDiscoveredPapers = (newPapers: Paper[]) => {
    setWorkspace((prev) => ({ ...prev, papers: [...newPapers, ...prev.papers] }));
  };

  const handleSaveReport = (report: ResearchReport) => {
    setWorkspace((prev) => {
      const exists = prev.reports.some((r) => r.id === report.id);
      const nextReports = exists
        ? prev.reports.map((r) => (r.id === report.id ? report : r))
        : [report, ...prev.reports];
      return { ...prev, reports: nextReports };
    });
  };

  const handleSaveUser = (user: UserProfile) => {
    setWorkspace((prev) => ({ ...prev, user }));
  };

  const handleApplyAgentResult = (result: AgentWorkflowPayload) => {
    const decisionMap = new Map(
      result.selection.decisions
        .filter((d) => d.paper_id)
        .map((d) => [d.paper_id as string, d])
    );
    const analysisMap = new Map(
      result.batch_analysis.analyses.map((a) => [a.paper_id, a])
    );

    const convertedPapers: Paper[] = result.selection.selected_papers.map((p, idx) => {
      const id = `oa-${p.id.split('/').pop() || idx}`;
      const decision = decisionMap.get(p.id);
      const analysis = analysisMap.get(p.id);
      const authorsLabel =
        p.authors.length > 0
          ? p.authors.slice(0, 4).join(', ') + (p.authors.length > 4 ? ' et al.' : '')
          : 'Unknown Author';
      const abstractText =
        p.abstract ||
        'No abstract was supplied by the OpenAlex record. Verify the full text via the DOI link before citing.';
      const shortSummary = p.abstract
        ? p.abstract.length > 240
          ? `${p.abstract.slice(0, 237).trim()}...`
          : p.abstract
        : 'No abstract available from OpenAlex for this record.';

      const contributionsRaw = analysis?.key_contributions?.value || 'Not available in retrieved source.';
      const contributions = contributionsRaw
        .split(/(?:;\s*|\n+)/)
        .map((s) => s.trim())
        .filter(Boolean);

      return {
        id,
        title: p.title,
        authors: authorsLabel,
        year: p.publication_year || new Date().getFullYear(),
        venue: p.venue || 'OpenAlex Indexed',
        doi: p.doi || p.id,
        field: p.field || 'Interdisciplinary Research',
        paperType: p.paperType || 'Journal Article',
        collection: 'Agent Discoveries',
        tags: ['openalex', 'agent'],
        citedByCount: typeof p.cited_by_count === 'number' ? p.cited_by_count : 0,
        sourceProvider: 'openalex',
        openAccessUrl: p.open_access_url,
        selectionDecision: decision,
        shortSummary,
        abstract: abstractText,
        references: [],
        totalReferencesCount: p.referenced_works_count ?? 0,
        analysisStatus: analysis?.status === 'success' ? 'Analyzed' : 'Needs Review',
        readingStatus: 'To Read',
        saved: true,
        savedAt: 'Today',
        analysis: {
          summary: analysis?.summary || 'Not available in retrieved source.',
          problem: analysis?.research_problem?.value || 'Not available in retrieved source.',
          methodology: analysis?.methodology?.value || 'Not available in retrieved source.',
          dataset: analysis?.dataset?.value || 'Not available in retrieved source.',
          mainResults: analysis?.main_results?.value || 'Not available in retrieved source.',
          limitations: analysis?.limitations?.value || 'Not available in retrieved source.',
          contributions: contributions.length > 0 ? contributions : ['Not available in retrieved source.'],
          updatedAt: 'Just now',
          analysisBasis: analysis?.analysis_basis,
          agentStatus: analysis?.status,
          caveat: analysis?.caveat,
          missingInformation: analysis?.missing_information || [],
          fields: analysis
            ? {
                research_problem: analysis.research_problem,
                methodology: analysis.methodology,
                dataset: analysis.dataset,
                main_results: analysis.main_results,
                limitations: analysis.limitations,
                key_contributions: analysis.key_contributions,
              }
            : undefined,
        },
        comparisonProfile: {
          shortTitle: p.title.slice(0, 32),
          shortAuthors: `${authorsLabel.split(',')[0]} (${p.publication_year ?? 'n.d.'})`,
          objective: analysis?.research_problem?.value || shortSummary,
          methodology: analysis?.methodology?.value || 'Not available in retrieved source.',
          dataset: analysis?.dataset?.value || 'Not available in retrieved source.',
          metrics: 'See retrieved source',
          results: analysis?.main_results?.value || 'Not available in retrieved source.',
          limitations: analysis?.limitations?.value || 'Not available in retrieved source.',
        },
      };
    });

    const newReport: ResearchReport = {
      id: `report-${Date.now()}`,
      topic: result.report.topic,
      title: result.report.title,
      paperIds: convertedPapers.map((p) => p.id),
      introduction: result.report.introduction,
      overview: result.report.overview_of_selected_papers
        .map(
          (item) =>
            `${item.title} (${item.publication_year ?? 'n.d.'}) — Objective: ${item.main_research_objective} Methodology: ${item.main_methodology}`
        )
        .join('\n\n'),
      methodologyComparison: `${result.report.methodological_comparison}\n\n${result.report.dataset_comparison}`,
      keyFindings: result.report.key_findings.map((f) => `• ${f}`).join('\n') || 'Not available in retrieved source.',
      challenges:
        result.report.research_challenges_and_limitations.map((c) => `• ${c}`).join('\n') ||
        'Not available in retrieved source.',
      futureDirections:
        result.report.potential_research_directions.map((d) => `• ${d}`).join('\n') ||
        'Not available in retrieved source.',
      savedAt: 'Just now',
      overviewItems: result.report.overview_of_selected_papers,
      referencesList: result.report.references,
      caveats: result.report.caveats,
      markdown: result.report.markdown,
    };

    const nextComparison: ComparisonSynthesis = {
      similarities: result.comparison.similarities.join(' ') || 'Not available in retrieved source.',
      differences:
        [
          ...result.comparison.methodological_differences,
          ...result.comparison.dataset_differences,
          ...result.comparison.findings_differences,
        ].join(' ') || 'Not available in retrieved source.',
      synthesisSummary:
        result.comparison.cross_paper_observations.slice(0, 2).join(' ') ||
        result.comparison.comparability_warning,
      agentComparison: {
        compared_paper_ids: result.comparison.compared_paper_ids,
        excluded_from_comparison_ids: result.comparison.excluded_from_comparison_ids,
        dimensions: result.comparison.dimensions,
        comparability_warning: result.comparison.comparability_warning,
        status: result.comparison.status,
      },
      generatedAt: 'Just now',
    };

    setWorkspace((prev) => {
      const existingIds = new Set(prev.papers.map((item) => item.id));
      const uniqueNew = convertedPapers.filter((p) => !existingIds.has(p.id));
      const existingProject = prev.projects.find(
        (p) => p.title.toLowerCase() === result.topic.trim().toLowerCase()
      );
      const nextProjects = existingProject
        ? prev.projects.map((p) =>
            p.id === existingProject.id
              ? { ...p, paperCount: convertedPapers.length, status: 'Report Drafted' as const }
              : p
          )
        : [
            {
              ...EMPTY_PROJECT,
              id: `proj-${Date.now()}`,
              title: result.topic,
              keywords: result.research_plan.main_keywords || [],
              dateLabel: new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }),
              status: 'Report Drafted' as const,
              paperCount: convertedPapers.length,
            },
            ...prev.projects,
          ];
      const targetProjectId = existingProject ? existingProject.id : nextProjects[0].id;
      const mergedPapers = [...uniqueNew, ...prev.papers];
      const nextSelected =
        convertedPapers.length >= 2
          ? convertedPapers.slice(0, 5).map((p) => p.id)
          : prev.selectedCompareIds;
      const nextReports = [newReport, ...prev.reports];
      return {
        ...prev,
        projects: nextProjects,
        activeProjectId: targetProjectId,
        papers: mergedPapers,
        selectedCompareIds: nextSelected,
        comparisonSynthesis: nextComparison,
        reports: nextReports,
        researchPlan: result.research_plan,
        agentTrace: result.trace,
        agentWarnings: result.warnings,
        projectSnapshots: {
          ...prev.projectSnapshots,
          [targetProjectId]: {
            papers: mergedPapers,
            selectedCompareIds: nextSelected,
            comparisonSynthesis: nextComparison,
            reports: nextReports,
            researchPlan: result.research_plan,
            agentTrace: result.trace,
            agentWarnings: result.warnings,
          },
        },
      };
    });

    if (convertedPapers.length === 0) {
      navigate('discovery');
    } else {
      navigate('reports');
    }
  };

  const handleResetWorkspace = () => {
    clearStoredTokens();
    setAuthToken(null);
    setAuthAccount(null);
    setActiveAgentJob(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(ACTIVE_AGENT_JOB_KEY);
    } catch {
      // Ignore
    }
    setWorkspace({
      user: DEFAULT_USER_PROFILE,
      projects: INITIAL_PROJECTS,
      projectSnapshots: {},
      papers: INITIAL_PAPERS,
      collections: INITIAL_COLLECTIONS,
      reports: INITIAL_REPORTS,
      comparisonSynthesis: INITIAL_COMPARISON_SYNTHESIS,
      selectedCompareIds: [],
      activeProjectId: EMPTY_PROJECT.id,
      researchPlan: null,
      agentTrace: [],
      agentWarnings: [],
    });
    navigate('auth');
    notify('Workspace reset cleanly.', 'info');
  };

  const applyResultRef = useRef(handleApplyAgentResult);
  applyResultRef.current = handleApplyAgentResult;

  const handleStartFullAgent = useCallback(
    async (params: {
      topic: string;
      yearFrom: number;
      yearTo: number;
      maxPapers?: number;
      minPapers?: number;
      field?: string;
    }) => {
      const res = await authFetch('/api/agent/run', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'AI Agent workflow failed to start.');
      }

      // Support both async 202 job responses and legacy sync responses
      if (data.jobId) {
        const nextJob: AgentJobState = {
          jobId: data.jobId,
          topic: data.topic || params.topic,
          status: data.status || 'running',
          currentStep: data.currentStep ?? 1,
          totalSteps: data.totalSteps ?? 6,
          stepLabel: data.stepLabel || 'Starting AI research agent...',
          progress: data.progress ?? 8,
          trace: Array.isArray(data.trace) ? data.trace : [],
          error: null,
        };
        setActiveAgentJob(nextJob);
        notify('AI Agent started in the background — you can freely browse other pages.', 'info');
        return;
      }

      applyResultRef.current(data as AgentWorkflowPayload);
    },
    [notify]
  );

  // Poll Django background agent job every 2s until completed or failed
  const activeJobId = activeAgentJob?.jobId ?? null;
  const activeJobStatus = activeAgentJob?.status ?? null;

  useEffect(() => {
    if (!activeJobId || (activeJobStatus !== 'queued' && activeJobStatus !== 'running')) {
      return;
    }

    let cancelled = false;

    const pollOnce = async () => {
      try {
        const res = await authFetch(`/api/agent/jobs/${activeJobId}/`, { method: 'GET' });
        if (cancelled) return;
        if (res.status === 404) {
          setActiveAgentJob(null);
          return;
        }
        const data = await res.json().catch(() => null);
        if (cancelled || !data) return;

        if (data.status === 'completed' && data.result) {
          setActiveAgentJob(null);
          applyResultRef.current(data.result as AgentWorkflowPayload);
          const count = data.result.selection?.selected_papers?.length ?? 0;
          const hasWarnings = (data.result.warnings?.length ?? 0) > 0;
          notify(
            `Agent finished: ${count} papers analyzed and report compiled.`,
            hasWarnings ? 'info' : 'success'
          );
          return;
        }

        if (data.status === 'failed') {
          const errMsg = data.error || 'AI Agent workflow failed.';
          setActiveAgentJob((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'failed',
                  stepLabel: 'Failed',
                  error: errMsg,
                  trace: Array.isArray(data.trace) ? data.trace : prev.trace,
                }
              : null
          );
          notify(errMsg, 'error');
          return;
        }

        setActiveAgentJob({
          jobId: data.jobId || activeJobId,
          topic: data.topic || '',
          status: data.status || 'running',
          currentStep: data.currentStep ?? 1,
          totalSteps: data.totalSteps ?? 6,
          stepLabel: data.stepLabel || 'Working...',
          progress: data.progress ?? 10,
          trace: Array.isArray(data.trace) ? data.trace : [],
          error: null,
        });
      } catch {
        // Keep polling gracefully on transient network blip
      }
    };

    void pollOnce();
    const timer = window.setInterval(() => {
      void pollOnce();
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeJobId, activeJobStatus, notify]);

  const savedCount = allWorkspacePapers.filter((p) => p.saved).length;

  const completedSteps: WorkflowStepCompletion = {
    1: Boolean(
      workspace.researchPlan ||
        (activeProject.title.trim().length >= 3 && workspace.papers.length > 0)
    ),
    2:
      workspace.papers.length > 0 &&
      (workspace.selectedCompareIds.length >= 2 || workspace.reports.length > 0),
    3: Boolean(
      workspace.comparisonSynthesis.similarities.trim() ||
        (workspace.comparisonSynthesis.agentComparison?.dimensions?.length ?? 0) > 0
    ),
    4:
      workspace.reports.length > 0 &&
      Boolean(
        workspace.reports[0]?.introduction?.trim() &&
          (workspace.reports[0]?.methodologyComparison?.trim() ||
            workspace.reports[0]?.keyFindings?.trim())
      ),
  };

  if (currentRoute === 'auth') {
    return (
      <>
        <AuthView
          defaultEmail={workspace.user.email}
          onAuthenticated={(partial, session) => {
            if (session) {
              setStoredTokens({
                access: session.accessToken,
                ...(session.refreshToken ? { refresh: session.refreshToken } : {}),
              });
              setAuthToken(session.accessToken);
              setAuthAccount(session.account);
            }
            if (partial) {
              setWorkspace((prev) => ({
                ...prev,
                user: { ...prev.user, ...partial },
              }));
            }
            navigate('overview');
          }}
          onNotify={notify}
        />
        <ToastBanner toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Sidebar
        currentRoute={currentRoute}
        onNavigate={navigate}
        onStartNewResearch={handleStartNewResearch}
        user={workspace.user}
        savedCount={savedCount}
        selectedCompareCount={workspace.selectedCompareIds.length}
      />

      <main className="flex-1 min-w-0 w-full animate-editorial-in">
        {currentRoute === 'overview' && (
          <OverviewDashboard
            projects={workspace.projects}
            activeProjectId={workspace.activeProjectId}
            projectSnapshots={effectiveSnapshots}
            papers={allWorkspacePapers}
            reports={workspace.reports}
            onNavigate={navigate}
            onStartNewResearch={handleStartNewResearch}
            onOpenProject={handleOpenProject}
            onOpenPaper={handleOpenPaper}
            onToggleArchiveProject={handleToggleArchiveProject}
          />
        )}

        {currentRoute === 'new-research' && (
          <NewResearchView
            key={activeProject.id}
            activeProject={activeProject}
            papers={workspace.papers}
            researchPlan={workspace.researchPlan || null}
            completedSteps={completedSteps}
            agentJob={activeAgentJob}
            onStartFullAgent={handleStartFullAgent}
            onDismissAgentJob={() => setActiveAgentJob(null)}
            onSaveResearchPlan={(researchPlan) =>
              setWorkspace((prev) => ({ ...prev, researchPlan }))
            }
            onNavigate={navigate}
            onSaveProjectScope={handleSaveProjectScope}
            onOpenPaper={handleOpenPaper}
            onNotify={notify}
          />
        )}

        {currentRoute === 'discovery' && (
          <ResearchDiscoveryView
            key={activeProject.id}
            activeProject={activeProject}
            projects={workspace.projects}
            papers={workspace.papers}
            selectedCompareIds={workspace.selectedCompareIds}
            completedSteps={completedSteps}
            agentTrace={workspace.agentTrace || []}
            agentWarnings={workspace.agentWarnings || []}
            onToggleCompare={handleToggleCompare}
            onToggleSave={handleToggleSavePaper}
            onOpenPaper={handleOpenPaper}
            onNavigate={navigate}
            onAddDiscoveredPapers={handleAddDiscoveredPapers}
            onUpdateActiveTopic={(title) => handleSaveProjectScope({ title })}
            onNotify={notify}
          />
        )}

        {currentRoute === 'compare' && (
          <ComparePapersView
            key={activeProject.id}
            papers={workspace.papers}
            selectedCompareIds={workspace.selectedCompareIds}
            completedSteps={completedSteps}
            synthesis={workspace.comparisonSynthesis}
            onUpdateSynthesis={(comparisonSynthesis) =>
              setWorkspace((prev) => ({ ...prev, comparisonSynthesis }))
            }
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {currentRoute === 'reports' && (
          <ResearchReportsView
            key={`${activeProject.id}-${workspace.reports[0]?.id || 'empty'}`}
            activeProject={activeProject}
            papers={workspace.papers}
            selectedCompareIds={workspace.selectedCompareIds}
            completedSteps={completedSteps}
            reports={workspace.reports}
            onSaveReport={handleSaveReport}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {currentRoute === 'library' && (
          <MyLibraryView
            papers={allWorkspacePapers}
            collections={workspace.collections}
            citationStyle={workspace.user.citationStyle}
            onAddCollection={handleAddCollection}
            onOpenPaper={handleOpenPaper}
            onUpdateReadingStatus={handleUpdateReadingStatus}
            onRemovePaper={handleToggleSavePaper}
            onImportPaper={handleImportPaper}
            onNotify={notify}
          />
        )}

        {currentRoute === 'analysis' && activePaper && (
          <PaperAnalysisView
            paper={activePaper}
            onUpdateAnalysis={handleUpdateAnalysis}
            onToggleSave={handleToggleSavePaper}
            onComparePaper={handleCompareFromAnalysis}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {currentRoute === 'settings' && (
          <SettingsView
            user={workspace.user}
            authToken={authToken}
            authAccount={authAccount}
            onSaveUser={handleSaveUser}
            onResetWorkspace={handleResetWorkspace}
            onOpenAuth={() => navigate('auth')}
            onNotify={notify}
          />
        )}
      </main>

      <AgentJobBanner
        job={activeAgentJob}
        currentRoute={currentRoute}
        onNavigate={navigate}
        onDismiss={() => setActiveAgentJob(null)}
      />
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

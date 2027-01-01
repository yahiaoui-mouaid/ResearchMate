import { useCallback, useEffect, useState } from 'react';
import {
  AppRoute,
  AuthAccount,
  ComparisonSynthesis,
  Paper,
  PaperAnalysis,
  ReadingStatus,
  ResearchPlanUI,
  ResearchProject,
  ResearchReport,
  ToastMessage,
  UserProfile,
  WorkflowStepRecordUI,
} from './types';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_COLLECTIONS,
  INITIAL_COMPARISON_SYNTHESIS,
  INITIAL_PAPERS,
  INITIAL_PROJECTS,
  INITIAL_REPORTS,
} from './data/seedData';
import { Sidebar } from './components/Sidebar';
import { ToastBanner } from './components/ToastBanner';
import { OverviewDashboard } from './views/OverviewDashboard';
import { AgentWorkflowPayload, NewResearchView } from './views/NewResearchView';
import { ResearchDiscoveryView } from './views/ResearchDiscoveryView';
import { ComparePapersView } from './views/ComparePapersView';
import { ResearchReportsView } from './views/ResearchReportsView';
import { MyLibraryView } from './views/MyLibraryView';
import { PaperAnalysisView } from './views/PaperAnalysisView';
import { SettingsView } from './views/SettingsView';
import { AuthView } from './views/AuthView';

const STORAGE_KEY = 'researchmate_workspace_v1';

interface PersistedWorkspace {
  user: UserProfile;
  projects: ResearchProject[];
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
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (parsed.papers && parsed.projects && parsed.user) {
        return {
          user: { ...DEFAULT_USER_PROFILE, ...parsed.user },
          projects: parsed.projects,
          papers: parsed.papers,
          collections: parsed.collections || INITIAL_COLLECTIONS,
          reports: parsed.reports || INITIAL_REPORTS,
          comparisonSynthesis: parsed.comparisonSynthesis || INITIAL_COMPARISON_SYNTHESIS,
          selectedCompareIds: parsed.selectedCompareIds || [
            'paper-selective-triage',
            'paper-cohort-shift',
            'paper-conformal-radiology',
          ],
          activeProjectId: parsed.activeProjectId || parsed.projects[0]?.id || 'proj-epistemic',
          researchPlan: parsed.researchPlan || null,
          agentTrace: parsed.agentTrace || [],
          agentWarnings: parsed.agentWarnings || [],
        };
      }
    }
  } catch {
    // Ignore storage read errors and fall back to seed data
  }
  return {
    user: DEFAULT_USER_PROFILE,
    projects: INITIAL_PROJECTS,
    papers: INITIAL_PAPERS,
    collections: INITIAL_COLLECTIONS,
    reports: INITIAL_REPORTS,
    comparisonSynthesis: INITIAL_COMPARISON_SYNTHESIS,
    selectedCompareIds: [
      'paper-selective-triage',
      'paper-cohort-shift',
      'paper-conformal-radiology',
    ],
    activeProjectId: INITIAL_PROJECTS[0].id,
    researchPlan: null,
    agentTrace: [],
    agentWarnings: [],
  };
}

export default function App() {
  const [workspace, setWorkspace] = useState<PersistedWorkspace>(() => loadWorkspace());
  // Auth session token stays strictly in React memory (never localStorage/sessionStorage).
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authAccount, setAuthAccount] = useState<AuthAccount | null>(null);
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('overview');
  const [activePaperId, setActivePaperId] = useState<string>(
    () => loadWorkspace().papers[0]?.id || INITIAL_PAPERS[0].id
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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

  const activeProject =
    workspace.projects.find((p) => p.id === workspace.activeProjectId) ||
    workspace.projects[0] ||
    INITIAL_PROJECTS[0];

  const activePaper =
    workspace.papers.find((p) => p.id === activePaperId) || workspace.papers[0];

  const handleOpenProject = (project: ResearchProject) => {
    setWorkspace((prev) => ({ ...prev, activeProjectId: project.id }));
    navigate('discovery');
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
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === activeProject.id ? { ...p, ...updates } : p
      ),
    }));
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
    setWorkspace((prev) => ({
      ...prev,
      papers: prev.papers.map((p) => {
        if (p.id !== paperId) return p;
        savedNow = !p.saved;
        return { ...p, saved: savedNow, savedAt: savedNow ? 'Today' : undefined };
      }),
    }));
    notify(
      savedNow ? 'Paper saved to My Library.' : 'Paper removed from My Library.',
      savedNow ? 'success' : 'info'
    );
  };

  const handleUpdateReadingStatus = (paperId: string, status: ReadingStatus) => {
    setWorkspace((prev) => ({
      ...prev,
      papers: prev.papers.map((p) =>
        p.id === paperId ? { ...p, readingStatus: status } : p
      ),
    }));
    notify(`Reading status set to ${status}.`, 'info');
  };

  const handleUpdateAnalysis = (paperId: string, analysis: PaperAnalysis) => {
    setWorkspace((prev) => ({
      ...prev,
      papers: prev.papers.map((p) =>
        p.id === paperId
          ? {
              ...p,
              analysis,
              analysisStatus: 'Analyzed',
              comparisonProfile: {
                ...p.comparisonProfile,
                methodology: analysis.methodology,
                dataset: analysis.dataset,
                results: analysis.mainResults,
                limitations: analysis.limitations,
              },
            }
          : p
      ),
    }));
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
      return {
        ...prev,
        papers: [...uniqueNew, ...prev.papers],
        selectedCompareIds:
          convertedPapers.length >= 2
            ? convertedPapers.slice(0, 5).map((p) => p.id)
            : prev.selectedCompareIds,
        comparisonSynthesis: nextComparison,
        reports: [newReport, ...prev.reports],
        researchPlan: result.research_plan,
        agentTrace: result.trace,
        agentWarnings: result.warnings,
      };
    });

    if (convertedPapers.length === 0) {
      navigate('discovery');
    } else {
      navigate('reports');
    }
  };

  const handleResetWorkspace = () => {
    setAuthToken(null);
    setAuthAccount(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setWorkspace({
      user: DEFAULT_USER_PROFILE,
      projects: INITIAL_PROJECTS,
      papers: INITIAL_PAPERS,
      collections: INITIAL_COLLECTIONS,
      reports: INITIAL_REPORTS,
      comparisonSynthesis: INITIAL_COMPARISON_SYNTHESIS,
      selectedCompareIds: [
        'paper-selective-triage',
        'paper-cohort-shift',
        'paper-conformal-radiology',
      ],
      activeProjectId: INITIAL_PROJECTS[0].id,
    });
    navigate('auth');
    notify('Workspace reset to default academic edition.', 'info');
  };

  const savedCount = workspace.papers.filter((p) => p.saved).length;

  if (currentRoute === 'auth') {
    return (
      <>
        <AuthView
          defaultEmail={workspace.user.email}
          onAuthenticated={(partial, session) => {
            if (session) {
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      <Sidebar
        currentRoute={currentRoute}
        onNavigate={navigate}
        user={workspace.user}
        savedCount={savedCount}
        selectedCompareCount={workspace.selectedCompareIds.length}
      />

      <main className="flex-1 min-w-0 bg-surface">
        {currentRoute === 'overview' && (
          <OverviewDashboard
            projects={workspace.projects}
            papers={workspace.papers}
            reports={workspace.reports}
            onNavigate={navigate}
            onOpenProject={handleOpenProject}
            onOpenPaper={handleOpenPaper}
            onToggleArchiveProject={handleToggleArchiveProject}
          />
        )}

        {currentRoute === 'new-research' && (
          <NewResearchView
            activeProject={activeProject}
            papers={workspace.papers}
            researchPlan={workspace.researchPlan || null}
            onSaveResearchPlan={(researchPlan) =>
              setWorkspace((prev) => ({ ...prev, researchPlan }))
            }
            onApplyAgentResult={handleApplyAgentResult}
            onNavigate={navigate}
            onSaveProjectScope={handleSaveProjectScope}
            onOpenPaper={handleOpenPaper}
            onNotify={notify}
          />
        )}

        {currentRoute === 'discovery' && (
          <ResearchDiscoveryView
            activeProject={activeProject}
            projects={workspace.projects}
            papers={workspace.papers}
            selectedCompareIds={workspace.selectedCompareIds}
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
            papers={workspace.papers}
            selectedCompareIds={workspace.selectedCompareIds}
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
            activeProject={activeProject}
            papers={workspace.papers}
            selectedCompareIds={workspace.selectedCompareIds}
            reports={workspace.reports}
            onSaveReport={handleSaveReport}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {currentRoute === 'library' && (
          <MyLibraryView
            papers={workspace.papers}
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

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

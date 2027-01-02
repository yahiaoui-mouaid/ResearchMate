import { useEffect, useMemo, useState } from 'react';
import { EMPTY_INQUIRY, EMPTY_USER_PROFILE } from './constants';
import { Sidebar } from './components/layout/Sidebar';
import { AuthPage } from './pages/auth/AuthPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import {
  clearStoredTokens,
  getCurrentUser,
  getStoredTokens,
  mapApiUserToProfile,
} from './services/authApi';
import {
  analyzeResearchPaper,
  compareResearchPapers,
  createSavedReportRecord,
  fetchSavedLibrary,
  fetchSavedReports,
  generateResearchReport,
  removePaperFromLibrary,
  savePaperToLibrary,
  searchResearch,
  updateSavedReportRecord,
} from './services/researchApi';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { NewResearchPage } from './pages/new-research/NewResearchPage';
import { DiscoveryPage } from './pages/discovery/DiscoveryPage';
import { AnalysisPage } from './pages/analysis/AnalysisPage';
import { LibraryPage } from './pages/library/LibraryPage';
import { ComparePage } from './pages/compare/ComparePage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { SettingsPage } from './pages/settings/SettingsPage';

const LEGACY_STORAGE_KEYS = ['researchmate_state_v2', 'researchmate_state_v3'];
const STORAGE_KEY = 'researchmate_state_v4';

function loadState() {
  try {
    LEGACY_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function App() {
  const saved = useMemo(() => loadState(), []);

  const [activeView, setActiveView] = useState('new-research');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState(() => ({
    ...EMPTY_USER_PROFILE,
    defaultCitationStyle: saved?.userPrefs?.defaultCitationStyle ?? EMPTY_USER_PROFILE.defaultCitationStyle,
    defaultExportFormat: saved?.userPrefs?.defaultExportFormat ?? EMPTY_USER_PROFILE.defaultExportFormat,
    autoSaveDrafts: saved?.userPrefs?.autoSaveDrafts ?? EMPTY_USER_PROFILE.autoSaveDrafts,
  }));
  const [inquiry, setInquiry] = useState(saved?.inquiry ?? EMPTY_INQUIRY);
  const [papers, setPapers] = useState(saved?.papers ?? []);
  const [totalEstimated, setTotalEstimated] = useState(saved?.totalEstimated ?? 0);
  const [selectedPaperIds, setSelectedPaperIds] = useState(saved?.selectedPaperIds ?? []);
  const [savedPaperIds, setSavedPaperIds] = useState(saved?.savedPaperIds ?? []);
  const [libraryPapers, setLibraryPapers] = useState(saved?.libraryPapers ?? []);
  const [activePaperId, setActivePaperId] = useState(saved?.papers?.[0]?.id ?? null);
  const [groundedSources, setGroundedSources] = useState([]);
  const [comparison, setComparison] = useState(saved?.comparison ?? null);
  const [report, setReport] = useState(saved?.report ?? null);

  useEffect(() => {
    const tokens = getStoredTokens();
    if (!tokens?.access) return;
    let cancelled = false;
    getCurrentUser()
      .then((apiUser) => {
        if (!cancelled) {
          setUser((prev) => mapApiUserToProfile(apiUser, prev));
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredTokens();
          setUser((prev) => ({
            ...EMPTY_USER_PROFILE,
            defaultCitationStyle: prev.defaultCitationStyle,
            defaultExportFormat: prev.defaultExportFormat,
            autoSaveDrafts: prev.autoSaveDrafts,
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate persisted Library and latest Report from Django SQLite when signed in
  useEffect(() => {
    if (!user.isAuthenticated) return;
    let cancelled = false;

    fetchSavedLibrary()
      .then((records) => {
        if (cancelled) return;
        const hydrated = records
          .map((rec) => ({
            ...(rec.paper_data || {}),
            id: rec.paper_id,
            collection: rec.collection || rec.paper_data?.collection || 'General Reading List',
          }))
          .filter((p) => Boolean(p.id && p.title));
        setLibraryPapers(hydrated);
        setSavedPaperIds(hydrated.map((p) => p.id));
      })
      .catch(() => {
        // Keep local library state if offline
      });

    fetchSavedReports()
      .then((records) => {
        if (cancelled || records.length === 0) return;
        const latest = records[0];
        if (!latest?.report_data) return;
        setReport((current) => {
          if (current) return current;
          const data = latest.report_data;
          const generatedDate = latest.created_at
            ? new Date(latest.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : '';
          return {
            id: `report-${latest.id}`,
            recordId: latest.id,
            title: latest.title || data.title || 'Research Report',
            paperIds: data.paperIds || [],
            generatedDate,
            lastSavedLabel: 'SAVED IN WORKSPACE',
            updatedAt: latest.updated_at || new Date().toISOString(),
            status: 'SAVED',
            saved: Boolean(latest.saved),
            introduction: data.introduction || '',
            paperOverviews: data.paperOverviews || [],
            methodologyComparison: data.methodologyComparison || '',
            keyFindings: data.keyFindings || [],
            challenges: data.challenges || '',
            futureDirections: data.futureDirections || [],
            markdown: latest.markdown || data.markdown || '',
            references: data.references || [],
            sections: data.sections || [],
          };
        });
      })
      .catch(() => {
        // Ignore if offline
      });

    return () => {
      cancelled = true;
    };
  }, [user.isAuthenticated]);

  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState(null);

  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState(null);

  const [analysisPaper, setAnalysisPaper] = useState(null);
  const [analysisCache, setAnalysisCache] = useState({});
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);

  useEffect(() => {
    if (!user.autoSaveDrafts) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          userPrefs: {
            defaultCitationStyle: user.defaultCitationStyle,
            defaultExportFormat: user.defaultExportFormat,
            autoSaveDrafts: user.autoSaveDrafts,
          },
          inquiry,
          papers,
          totalEstimated,
          selectedPaperIds,
          savedPaperIds,
          libraryPapers,
          comparison,
          report,
        }),
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [
    user,
    inquiry,
    papers,
    totalEstimated,
    selectedPaperIds,
    savedPaperIds,
    libraryPapers,
    comparison,
    report,
  ]);

  const allKnownPapers = useMemo(() => {
    const map = new Map();
    libraryPapers.forEach((p) => map.set(p.id, p));
    papers.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [papers, libraryPapers]);

  const selectedPapers = useMemo(
    () => allKnownPapers.filter((p) => selectedPaperIds.includes(p.id)),
    [allKnownPapers, selectedPaperIds],
  );

  const savedPapers = useMemo(() => {
    if (libraryPapers.length > 0) return libraryPapers;
    return papers.filter((p) => savedPaperIds.includes(p.id));
  }, [libraryPapers, papers, savedPaperIds]);

  const citedPapers = useMemo(() => {
    const reportIds = report?.paperIds ?? [];
    const ids = reportIds.length > 0 ? reportIds : selectedPaperIds;
    return allKnownPapers.filter((p) => ids.includes(p.id));
  }, [allKnownPapers, report?.paperIds, selectedPaperIds]);

  const toggleSelectPaper = (paperId) => {
    setSelectedPaperIds((prev) =>
      prev.includes(paperId) ? prev.filter((id) => id !== paperId) : [...prev, paperId],
    );
  };

  const handleSavePaper = (paperId, collection) => {
    const target = allKnownPapers.find((p) => p.id === paperId);
    const updatedPaper = target ? { ...target, collection } : null;

    setPapers((prev) => prev.map((p) => (p.id === paperId ? { ...p, collection } : p)));
    setSavedPaperIds((prev) => (prev.includes(paperId) ? prev : [...prev, paperId]));
    if (updatedPaper) {
      setLibraryPapers((prev) => {
        const exists = prev.some((p) => p.id === paperId);
        return exists
          ? prev.map((p) => (p.id === paperId ? updatedPaper : p))
          : [updatedPaper, ...prev];
      });
      if (user.isAuthenticated) {
        void savePaperToLibrary(updatedPaper, collection).catch(() => {});
      }
    }
  };

  const handleRemoveSavedPaper = (paperId) => {
    setSavedPaperIds((prev) => prev.filter((id) => id !== paperId));
    setLibraryPapers((prev) => prev.filter((p) => p.id !== paperId));
    if (user.isAuthenticated) {
      void removePaperFromLibrary(paperId).catch(() => {});
    }
  };

  const handleSearchLiterature = async () => {
    if (!inquiry.topic.trim()) {
      setSearchError('Enter a research topic before searching.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const data = await searchResearch(inquiry);
      if (Array.isArray(data?.papers) && data.papers.length > 0) {
        setPapers(data.papers);
        setTotalEstimated(Number(data.totalEstimated) || data.papers.length);
        setSelectedPaperIds(data.papers.slice(0, 2).map((p) => p.id));
        setActivePaperId(data.papers[0].id);
        setGroundedSources(Array.isArray(data.sources) ? data.sources : []);
        setActiveView('discovery');
      } else {
        setSearchError('No matching papers were returned. Try broadening your keywords.');
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to reach the research search service.',
      );
    } finally {
      setSearching(false);
    }
  };

  const runComparison = async (targetPapers) => {
    if (targetPapers.length < 2) return;
    setComparing(true);
    setCompareError(null);
    try {
      const data = await compareResearchPapers({ topic: inquiry.topic, papers: targetPapers });
      setComparison({
        keySimilarities: data.keySimilarities,
        keyDifferences: data.keyDifferences,
        rows: data.rows,
        rawComparison: data.rawComparison,
        paperIds: targetPapers.map((p) => p.id),
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : 'Unable to synthesize comparison.');
    } finally {
      setComparing(false);
    }
  };

  const handleCompareSelected = () => {
    setActiveView('compare');
    const sameSet =
      comparison &&
      comparison.paperIds.length === selectedPaperIds.length &&
      comparison.paperIds.every((id) => selectedPaperIds.includes(id));
    if (!sameSet && selectedPapers.length >= 2) {
      void runComparison(selectedPapers);
    }
  };

  const handleGenerateReport = async () => {
    const targetPapers = selectedPapers.length > 0 ? selectedPapers : citedPapers;
    if (targetPapers.length === 0) return;
    setGeneratingReport(true);
    setReportError(null);
    setActiveView('reports');
    try {
      const data = await generateResearchReport({
        topic: inquiry.topic,
        questions: inquiry.questions,
        papers: targetPapers,
        comparison,
        citationStyle: user.defaultCitationStyle,
      });
      const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      setReport({
        id: data.recordId ? `report-${data.recordId}` : `report-${Date.now()}`,
        recordId: data.recordId ?? null,
        title: data.title || `${inquiry.topic}: Methodology & Benchmark Synthesis`,
        paperIds: targetPapers.map((p) => p.id),
        generatedDate: todayLabel,
        lastSavedLabel: data.recordId ? 'SAVED IN WORKSPACE' : 'DRAFT • JUST GENERATED',
        updatedAt: new Date().toISOString(),
        status: data.recordId ? 'SAVED' : 'DRAFT',
        saved: Boolean(data.recordId),
        introduction: data.introduction || '',
        paperOverviews: (data.paperOverviews || []).map((ov, idx) => ({
          paperId: ov.paperId || targetPapers[idx]?.id || `paper-${idx}`,
          citation: ov.citation,
          shortTitle: ov.shortTitle,
          blurb: ov.blurb,
        })),
        methodologyComparison: data.methodologyComparison || '',
        keyFindings: data.keyFindings || [],
        challenges: data.challenges || '',
        futureDirections: data.futureDirections || [],
        markdown: data.markdown || '',
        references: data.references || [],
        sections: [
          { id: 'sec-1', title: '1. Introduction', paragraphs: [data.introduction || ''] },
          {
            id: 'sec-2',
            title: '2. Overview of Selected Papers',
            paragraphs: (data.paperOverviews || []).map(
              (ov) => `${ov.citation} — ${ov.shortTitle}: ${ov.blurb}`,
            ),
          },
          {
            id: 'sec-3',
            title: '3. Methodology Comparison',
            paragraphs: [data.methodologyComparison || ''],
          },
          {
            id: 'sec-4',
            title: '4. Key Findings',
            paragraphs: (data.keyFindings || []).map((f) => `${f.lead}: ${f.text}`),
          },
          {
            id: 'sec-5',
            title: '5. Research Challenges and Limitations',
            paragraphs: [data.challenges || ''],
          },
          {
            id: 'sec-6',
            title: '6. Potential Research Directions',
            paragraphs: (data.futureDirections || []).map((d) => `${d.lead}: ${d.text}`),
          },
        ],
      });
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Unable to generate report draft.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleUpdateReport = (nextReport) => {
    setReport(nextReport);
    if (!user.isAuthenticated || !nextReport) return;

    const payload = {
      topic: inquiry.topic || '',
      title: nextReport.title || 'Research Report',
      report_data: nextReport,
      markdown: nextReport.markdown || '',
      saved: Boolean(nextReport.saved),
    };

    if (nextReport.recordId) {
      void updateSavedReportRecord(nextReport.recordId, payload).catch(() => {});
    } else if (nextReport.saved) {
      void createSavedReportRecord(payload)
        .then((created) => {
          if (created?.id) {
            setReport((prev) => (prev ? { ...prev, recordId: created.id } : prev));
          }
        })
        .catch(() => {});
    }
  };

  const runAnalysis = async (paper) => {
    setAnalysisPaper(paper);
    setActiveView('analysis');
    if (analysisCache[paper.id]) {
      setAnalysisError(null);
      setAnalysisLoading(false);
      return;
    }
    setAnalysisLoading(true);
    setAnalysisError(null);
    try {
      const data = await analyzeResearchPaper(paper);
      setAnalysisCache((prev) => ({ ...prev, [paper.id]: data }));
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze this paper right now.',
      );
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleAddCitation = (paper) => {
    if (!report || report.paperIds.includes(paper.id)) return;
    const entry = `[${report.paperIds.length + 1}] ${paper.authors} (${paper.year}). ${paper.title}. ${paper.venue}.${paper.doi ? ` doi:${paper.doi}` : ''}`;
    const updatedSections = report.sections.map((sec, idx) =>
      idx === report.sections.length - 1
        ? { ...sec, paragraphs: [...sec.paragraphs, entry] }
        : sec,
    );
    setReport({
      ...report,
      paperIds: [...report.paperIds, paper.id],
      sections: updatedSections,
      lastSavedLabel: 'DRAFT • JUST SAVED',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSignOut = () => {
    clearStoredTokens();
    setUser((prev) => ({
      ...EMPTY_USER_PROFILE,
      defaultCitationStyle: prev.defaultCitationStyle,
      defaultExportFormat: prev.defaultExportFormat,
      autoSaveDrafts: prev.autoSaveDrafts,
    }));
    setLibraryPapers([]);
    setSavedPaperIds([]);
  };

  const handleResetWorkspace = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setInquiry(EMPTY_INQUIRY);
    setPapers([]);
    setTotalEstimated(0);
    setSelectedPaperIds([]);
    setSavedPaperIds([]);
    setLibraryPapers([]);
    setActivePaperId(null);
    setGroundedSources([]);
    setComparison(null);
    setReport(null);
    setAnalysisCache({});
    setAnalysisPaper(null);
    setActiveView('new-research');
  };

  if (activeView === 'login') {
    return (
      <LoginPage
        user={user}
        onSignIn={(nextUser) => {
          setUser(nextUser);
          setActiveView('overview');
        }}
        onSwitchToSignup={() => setActiveView('signup')}
        onCancel={() => setActiveView('new-research')}
      />
    );
  }

  if (activeView === 'signup') {
    return (
      <SignupPage
        user={user}
        onSignIn={(nextUser) => {
          setUser(nextUser);
          setActiveView('overview');
        }}
        onSwitchToLogin={() => setActiveView('login')}
        onCancel={() => setActiveView('new-research')}
      />
    );
  }

  if (activeView === 'auth') {
    return (
      <AuthPage
        user={user}
        onSignIn={(nextUser) => {
          setUser(nextUser);
          setActiveView('overview');
        }}
        onCancel={() => setActiveView('new-research')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        user={user}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={() => setMobileMenuOpen((v) => !v)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 min-w-0 bg-surface">
        {activeView === 'overview' && (
          <DashboardPage
            inquiry={inquiry}
            savedPapers={savedPapers}
            selectedPaperIds={selectedPaperIds}
            report={report}
            onNavigate={setActiveView}
            onAnalyzePaper={runAnalysis}
          />
        )}

        {activeView === 'new-research' && (
          <NewResearchPage
            inquiry={inquiry}
            onUpdateInquiry={setInquiry}
            previewPapers={papers}
            totalEstimated={totalEstimated}
            searching={searching}
            searchError={searchError}
            onSearchLiterature={handleSearchLiterature}
            onNavigate={setActiveView}
            onInspectPaper={setActivePaperId}
          />
        )}

        {activeView === 'discovery' && (
          <DiscoveryPage
            inquiry={inquiry}
            papers={papers}
            totalEstimated={totalEstimated}
            selectedPaperIds={selectedPaperIds}
            savedPaperIds={savedPaperIds}
            activePaperId={activePaperId}
            groundedSources={groundedSources}
            onToggleSelect={toggleSelectPaper}
            onSavePaper={handleSavePaper}
            onSelectActivePaper={setActivePaperId}
            onAnalyzePaper={runAnalysis}
            onNavigate={setActiveView}
            onCompareSelected={handleCompareSelected}
          />
        )}

        {activeView === 'analysis' && (
          <AnalysisPage
            paper={analysisPaper}
            analysis={analysisPaper ? analysisCache[analysisPaper.id] ?? null : null}
            loading={analysisLoading}
            error={analysisError}
            onRetry={() => analysisPaper && void runAnalysis(analysisPaper)}
            onBack={() => setActiveView('discovery')}
            onSelectForComparison={toggleSelectPaper}
            isSelected={analysisPaper ? selectedPaperIds.includes(analysisPaper.id) : false}
          />
        )}

        {activeView === 'library' && (
          <LibraryPage
            papers={savedPapers}
            selectedPaperIds={selectedPaperIds}
            onToggleSelect={toggleSelectPaper}
            onRemovePaper={handleRemoveSavedPaper}
            onAnalyzePaper={runAnalysis}
            onNavigate={setActiveView}
            onCompareSelected={handleCompareSelected}
          />
        )}

        {activeView === 'compare' && (
          <ComparePage
            papers={selectedPapers}
            comparison={comparison}
            comparing={comparing}
            compareError={compareError}
            onRegenerateComparison={() => void runComparison(selectedPapers)}
            onGenerateReport={() => void handleGenerateReport()}
            generatingReport={generatingReport}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'reports' && (
          <ReportsPage
            report={report}
            user={user}
            citedPapers={citedPapers}
            generatingReport={generatingReport}
            reportError={reportError}
            onUpdateReport={handleUpdateReport}
            onRegenerateReport={() => void handleGenerateReport()}
            onNavigate={setActiveView}
            onQuickSearch={(query) => {
              setInquiry((prev) => ({ ...prev, topic: query }));
              setActiveView('discovery');
            }}
          />
        )}

        {activeView === 'settings' && (
          <SettingsPage
            user={user}
            onUpdateUser={setUser}
            onSignOut={handleSignOut}
            onOpenLogin={() => setActiveView('login')}
            onOpenSignup={() => setActiveView('signup')}
            onResetWorkspace={handleResetWorkspace}
          />
        )}
      </main>
    </div>
  );
}

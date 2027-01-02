import { useMemo, useState } from 'react';
import {
  Search,
  Upload,
  Copy,
  Trash2,
  Plus,
  X,
  FileUp,
  LayoutGrid,
  List,
  ArrowRight,
  FolderOpen,
  BookOpen,
} from 'lucide-react';
import { CitationStyle, Paper, ReadingStatus } from '../types';
import { formatCitation } from '../utils/citations';

interface MyLibraryViewProps {
  papers: Paper[];
  collections: string[];
  citationStyle: CitationStyle;
  onAddCollection: (name: string) => void;
  onOpenPaper: (paperId: string) => void;
  onUpdateReadingStatus: (paperId: string, status: ReadingStatus) => void;
  onRemovePaper: (paperId: string) => void;
  onImportPaper: (paper: Omit<Paper, 'id'>) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function MyLibraryView({
  papers,
  collections,
  citationStyle,
  onAddCollection,
  onOpenPaper,
  onUpdateReadingStatus,
  onRemovePaper,
  onImportPaper,
  onNotify,
}: MyLibraryViewProps) {
  const [selectedCollection, setSelectedCollection] = useState<string>('ALL');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [readingFilter, setReadingFilter] = useState<'ALL' | ReadingStatus>('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showAddCollection, setShowAddCollection] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const [bibtexText, setBibtexText] = useState('');
  const [importTitle, setImportTitle] = useState('');
  const [importAuthors, setImportAuthors] = useState('');
  const [importYear, setImportYear] = useState('2026');
  const [importVenue, setImportVenue] = useState('');
  const [importDoi, setImportDoi] = useState('');
  const [importCollection, setImportCollection] = useState(
    collections[0] || 'General Reading List'
  );

  const savedPapers = useMemo(() => papers.filter((p) => p.saved), [papers]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    savedPapers.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [savedPapers]);

  const filteredPapers = useMemo(() => {
    return savedPapers.filter((paper) => {
      if (selectedCollection !== 'ALL' && paper.collection !== selectedCollection) {
        return false;
      }
      if (selectedTag && !paper.tags.includes(selectedTag)) {
        return false;
      }
      if (readingFilter !== 'ALL' && paper.readingStatus !== readingFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          paper.title.toLowerCase().includes(q) ||
          paper.authors.toLowerCase().includes(q) ||
          paper.doi.toLowerCase().includes(q) ||
          paper.venue.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [savedPapers, selectedCollection, selectedTag, readingFilter, searchQuery]);

  const getStatusBadgeClass = (status: ReadingStatus) => {
    if (status === 'Completed') return 'bg-success-container text-on-success-container';
    if (status === 'Reading') return 'bg-warning-container text-on-warning-container';
    return 'bg-faded-velvet-soft text-primary';
  };

  const handleCopyCitation = (paper: Paper) => {
    const text = formatCitation(paper, citationStyle);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify(`Copied ${citationStyle} citation.`, 'success');
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCollectionName.trim();
    if (!trimmed) return;
    onAddCollection(trimmed);
    setNewCollectionName('');
    setShowAddCollection(false);
    setSelectedCollection(trimmed);
  };

  const handleParseBibtex = () => {
    const titleMatch = bibtexText.match(/title\s*=\s*[{"]([^}"]+)[}"]/i);
    const authorMatch = bibtexText.match(/author\s*=\s*[{"]([^}"]+)[}"]/i);
    const yearMatch = bibtexText.match(/year\s*=\s*[{"']?(\d{4})[}"']?/i);
    const venueMatch = bibtexText.match(/(?:journal|booktitle)\s*=\s*[{"]([^}"]+)[}"]/i);
    const doiMatch = bibtexText.match(/doi\s*=\s*[{"]([^}"]+)[}"]/i);

    if (titleMatch) setImportTitle(titleMatch[1].trim());
    if (authorMatch) setImportAuthors(authorMatch[1].trim());
    if (yearMatch) setImportYear(yearMatch[1].trim());
    if (venueMatch) setImportVenue(venueMatch[1].trim());
    if (doiMatch) setImportDoi(doiMatch[1].trim());

    if (titleMatch) {
      onNotify('BibTeX fields parsed. Review and import below.', 'info');
    } else {
      onNotify('Could not detect a BibTeX title field.', 'error');
    }
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importTitle.trim()) {
      onNotify('Please provide a paper title.', 'error');
      return;
    }
    const yearNum = Number(importYear) || 2026;
    const authors = importAuthors.trim() || 'Unknown Author';
    const venue = importVenue.trim() || 'Preprint Archive';
    const doi = importDoi.trim() || `10.1000/rm.${Date.now().toString().slice(-6)}`;

    onImportPaper({
      title: importTitle.trim(),
      authors,
      year: yearNum,
      venue,
      doi,
      field: 'Imported Literature',
      paperType: 'Journal Article',
      collection: importCollection,
      tags: ['imported'],
      shortSummary: `Imported reference from ${venue} (${yearNum}). Open analysis to synthesize full findings with AI.`,
      abstract: `Metadata imported into ${importCollection}. Run AI Paper Analysis to generate a structured summary and methodological breakdown.`,
      references: [],
      totalReferencesCount: 0,
      analysisStatus: 'Needs Review',
      readingStatus: 'To Read',
      saved: true,
      savedAt: 'Today',
      analysis: {
        summary: 'Run "Generate Summary" to produce an AI synthesis for this imported paper.',
        problem: 'Pending analysis.',
        methodology: 'Pending analysis.',
        dataset: 'Pending analysis.',
        mainResults: 'Pending analysis.',
        limitations: 'Pending analysis.',
        contributions: ['Imported into ResearchMate library.'],
      },
      comparisonProfile: {
        shortTitle: importTitle.trim().slice(0, 32),
        shortAuthors: `${authors.split(',')[0]} (${yearNum})`,
        objective: 'Pending paper analysis.',
        methodology: 'Pending paper analysis.',
        dataset: 'Not specified',
        metrics: 'Not specified',
        results: 'Pending paper analysis.',
        limitations: 'Not specified',
      },
    });

    setShowImportModal(false);
    setBibtexText('');
    setImportTitle('');
    setImportAuthors('');
    setImportVenue('');
    setImportDoi('');
  };

  const readingTabs: Array<{ id: 'ALL' | ReadingStatus; label: string }> = [
    { id: 'ALL', label: 'All' },
    { id: 'To Read', label: 'To Read' },
    { id: 'Reading', label: 'Reading' },
    { id: 'Completed', label: 'Completed' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Library Editorial Header */}
      <header className="surface-ivory rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t-4 border-t-brass-astrolabe">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk">
            Personal Bibliography · {savedPapers.length} Saved
          </span>
          <h1 className="font-headline text-[34px] leading-tight font-semibold text-primary mt-0.5">
            My Library
          </h1>
          <p className="font-body text-[14.5px] text-on-surface-variant mt-1">
            Organize saved papers by collection, track reading progress, and copy formatted {citationStyle} citations.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-full bg-surface-container border border-outline">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card grid view"
              className={`p-2 rounded-full transition-editorial cursor-pointer ${
                viewMode === 'cards' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`p-2 rounded-full transition-editorial cursor-pointer ${
                viewMode === 'table' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-brass-astrolabe" />
            <span>Import PDF / BibTeX</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Compact Collections & Tags Rail (3 cols) */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 surface-paper rounded-3xl p-5 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-walnut-desk">
                <FolderOpen className="w-3.5 h-3.5" />
                Collections
              </span>
              <button
                type="button"
                onClick={() => setShowAddCollection((prev) => !prev)}
                aria-label="Add collection"
                className="w-6 h-6 rounded-full bg-surface-container-low border border-outline flex items-center justify-center text-primary hover:border-primary cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showAddCollection && (
              <form onSubmit={handleCreateCollection} className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="Collection name"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline text-[12px] focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-[11.5px] font-semibold cursor-pointer"
                >
                  Add
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => setSelectedCollection('ALL')}
              className={`flex items-center justify-between px-3.5 py-2 rounded-xl font-label text-[13px] font-medium transition-editorial cursor-pointer ${
                selectedCollection === 'ALL'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <span>All Saved</span>
              <span className="font-mono text-[11px] tabular-nums">{savedPapers.length}</span>
            </button>

            {collections.map((col) => {
              const count = savedPapers.filter((p) => p.collection === col).length;
              const active = selectedCollection === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedCollection(col)}
                  className={`flex items-center justify-between px-3.5 py-2 rounded-xl font-label text-[13px] font-medium transition-editorial text-left cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span className="truncate">{col}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-brass-astrolabe' : 'text-on-surface-variant'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {allTags.length > 0 && (
            <div className="pt-4 border-t border-outline flex flex-col gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-walnut-desk px-1">
                Tags
              </span>
              <div className="flex flex-wrap gap-1.5">
                {allTags.map((tag) => {
                  const active = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(active ? null : tag)}
                      className={`px-2.5 py-1 rounded-full font-mono text-[11px] border transition-editorial cursor-pointer ${
                        active
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low border-outline text-walnut-desk hover:border-primary'
                      }`}
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>

        {/* Right: Search, Filter Pills & Card/Table Library (9 cols) */}
        <section className="lg:col-span-9 flex flex-col gap-4">
          <div className="surface-ivory rounded-2xl p-3 flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-surface-container border border-outline focus-within:border-primary">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by title, author, venue, or DOI..."
                aria-label="Search library"
                className="w-full bg-transparent text-[13.5px] text-on-surface focus:outline-none"
              />
            </div>

            <div className="inline-flex p-1 rounded-full bg-surface-container border border-outline self-start md:self-auto">
              {readingTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setReadingFilter(t.id)}
                  className={`px-3 py-1 rounded-full font-label text-[11.5px] font-semibold transition-editorial cursor-pointer whitespace-nowrap ${
                    readingFilter === t.id
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {filteredPapers.length === 0 ? (
            <div className="surface-paper rounded-3xl p-12 text-center flex flex-col items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </span>
              <h2 className="font-headline text-[24px] font-semibold text-primary">
                {savedPapers.length === 0 ? 'Your library is empty' : 'No matching papers'}
              </h2>
              <p className="text-[13.5px] text-on-surface-variant max-w-md">
                {savedPapers.length === 0
                  ? 'Save studies from Discovery or import a BibTeX citation above to organize your reading list.'
                  : 'Adjust your search query, collection, or reading status filter.'}
              </p>
              {savedPapers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCollection('ALL');
                    setSelectedTag(null);
                    setReadingFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="mt-1 px-4 py-2 rounded-full border border-primary/35 text-primary text-[12.5px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPapers.map((paper) => (
                <article
                  key={paper.id}
                  className="surface-paper rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-primary/45 hover:-translate-y-0.5 transition-editorial"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline font-mono text-[10.5px] text-walnut-desk truncate">
                        {paper.collection}
                      </span>
                      <select
                        aria-label={`Reading status for ${paper.title}`}
                        value={paper.readingStatus}
                        onChange={(e) =>
                          onUpdateReadingStatus(paper.id, e.target.value as ReadingStatus)
                        }
                        className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold border-0 cursor-pointer ${getStatusBadgeClass(
                          paper.readingStatus
                        )}`}
                      >
                        <option value="Completed">Completed</option>
                        <option value="Reading">Reading</option>
                        <option value="To Read">To Read</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenPaper(paper.id)}
                      className="text-left font-title text-[16px] leading-snug font-semibold text-primary hover:underline cursor-pointer"
                    >
                      {paper.title}
                    </button>

                    <p className="font-mono text-[11.5px] text-on-surface-variant">
                      {paper.authors} · {paper.venue} ({paper.year})
                    </p>
                  </div>

                  <div className="pt-3 border-t border-outline flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopyCitation(paper)}
                        title={`Copy ${citationStyle} citation`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface-container-low border border-outline text-[11.5px] font-medium text-primary hover:border-primary transition-editorial cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Cite</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemovePaper(paper.id)}
                        title="Remove from saved library"
                        className="p-1.5 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-editorial cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenPaper(paper.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/8 text-primary font-label text-[12px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                    >
                      <span>Open Analysis</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="surface-paper rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline">
                      <th className="py-3.5 px-5 font-mono text-[10.5px] uppercase tracking-wider text-on-surface-variant">
                        Paper & Collection
                      </th>
                      <th className="py-3.5 px-4 font-mono text-[10.5px] uppercase tracking-wider text-on-surface-variant">
                        Year
                      </th>
                      <th className="py-3.5 px-4 font-mono text-[10.5px] uppercase tracking-wider text-on-surface-variant">
                        Status
                      </th>
                      <th className="py-3.5 px-5 font-mono text-[10.5px] uppercase tracking-wider text-on-surface-variant text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {filteredPapers.map((paper) => (
                      <tr
                        key={paper.id}
                        className="hover:bg-surface-container-low/70 transition-editorial"
                      >
                        <td className="py-4 px-5">
                          <button
                            type="button"
                            onClick={() => onOpenPaper(paper.id)}
                            className="text-left font-title text-[14.5px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            {paper.title}
                          </button>
                          <p className="font-mono text-[11px] text-on-surface-variant mt-0.5">
                            {paper.authors} · {paper.collection}
                          </p>
                        </td>
                        <td className="py-4 px-4 font-mono text-[12px] text-walnut-desk tabular-nums">
                          {paper.year}
                        </td>
                        <td className="py-4 px-4">
                          <select
                            aria-label={`Reading status for ${paper.title}`}
                            value={paper.readingStatus}
                            onChange={(e) =>
                              onUpdateReadingStatus(paper.id, e.target.value as ReadingStatus)
                            }
                            className={`px-2.5 py-1 rounded-full font-label text-[11.5px] font-semibold border-0 cursor-pointer ${getStatusBadgeClass(
                              paper.readingStatus
                            )}`}
                          >
                            <option value="Completed">Completed</option>
                            <option value="Reading">Reading</option>
                            <option value="To Read">To Read</option>
                          </select>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyCitation(paper)}
                              title={`Copy ${citationStyle} citation`}
                              className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-parchment/60 cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenPaper(paper.id)}
                              className="font-label text-[12px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                            >
                              Analyze
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePaper(paper.id)}
                              title="Remove from saved library"
                              className="p-1.5 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/40 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Frosted BibTeX / Manual Import Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0D2C54]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
        >
          <div className="surface-ivory rounded-3xl max-w-xl w-full p-6 sm:p-7 flex flex-col gap-5 max-h-[90vh] overflow-y-auto animate-editorial-in border-t-4 border-t-brass-astrolabe">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div className="flex items-center gap-2.5">
                <FileUp className="w-5 h-5 text-primary" />
                <h2
                  id="import-modal-title"
                  className="font-headline text-[26px] font-semibold text-primary"
                >
                  Import Paper or BibTeX
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                aria-label="Close import modal"
                className="p-1.5 rounded-full text-on-surface-variant hover:text-primary hover:bg-parchment/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="bibtex-paste" className="font-label text-[12px] font-semibold text-primary">
                Paste BibTeX Entry (Auto-Fill)
              </label>
              <textarea
                id="bibtex-paste"
                rows={3}
                value={bibtexText}
                onChange={(e) => setBibtexText(e.target.value)}
                placeholder='@article{smith2026, title={...}, author={...}, journal={...}, year={2026}}'
                className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container border border-outline font-mono text-[12px] focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleParseBibtex}
                className="self-start px-3.5 py-1.5 rounded-full border border-primary/35 text-primary text-[12px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
              >
                Parse BibTeX Fields
              </button>
            </div>

            <form
              onSubmit={handleImportSubmit}
              className="flex flex-col gap-3 border-t border-outline pt-4"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-primary">
                  Paper Title *
                </span>
                <input
                  type="text"
                  required
                  value={importTitle}
                  onChange={(e) => setImportTitle(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-primary">Authors</span>
                  <input
                    type="text"
                    value={importAuthors}
                    onChange={(e) => setImportAuthors(e.target.value)}
                    placeholder="A. Smith, B. Jones"
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-primary">Year</span>
                  <input
                    type="number"
                    value={importYear}
                    onChange={(e) => setImportYear(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline font-mono text-[14px] tabular-nums focus:outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Journal / Conference
                  </span>
                  <input
                    type="text"
                    value={importVenue}
                    onChange={(e) => setImportVenue(e.target.value)}
                    placeholder="Nature Digital Medicine"
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-primary">DOI</span>
                  <input
                    type="text"
                    value={importDoi}
                    onChange={(e) => setImportDoi(e.target.value)}
                    placeholder="10.1038/..."
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline font-mono text-[13px] focus:outline-none focus:border-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold text-primary">
                  Target Collection
                </span>
                <select
                  value={importCollection}
                  onChange={(e) => setImportCollection(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                >
                  {collections.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 rounded-full border border-outline text-on-surface text-[13px] font-semibold hover:bg-surface-container cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-ocean-atlas-hover cursor-pointer"
                >
                  Import to Library
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

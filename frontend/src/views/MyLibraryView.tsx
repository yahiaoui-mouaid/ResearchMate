import { useMemo, useState } from 'react';
import {
  Search,
  Upload,
  Copy,
  Trash2,
  Plus,
  X,
  FileUp,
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
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showAddCollection, setShowAddCollection] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Import form state
  const [bibtexText, setBibtexText] = useState('');
  const [importTitle, setImportTitle] = useState('');
  const [importAuthors, setImportAuthors] = useState('');
  const [importYear, setImportYear] = useState('2026');
  const [importVenue, setImportVenue] = useState('');
  const [importDoi, setImportDoi] = useState('');
  const [importCollection, setImportCollection] = useState(collections[0] || 'Clinical Transformers');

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

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
            My Library
          </h1>
          <p className="font-body text-[16px] text-walnut-desk">
            Organize saved literature into collections, track reading status, and manage citations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowImportModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover transition-editorial shrink-0 whitespace-nowrap"
        >
          <Upload className="w-[18px] h-[18px]" />
          <span>Import PDF / BibTeX</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Collections & Tags */}
        <aside className="lg:col-span-3 bg-surface-container-low border border-outline rounded-[10px] p-4 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-2">
              <span className="font-label text-[12px] font-medium text-on-surface-variant tracking-wide">
                Collections
              </span>
              <button
                type="button"
                onClick={() => setShowAddCollection((prev) => !prev)}
                aria-label="Add collection"
                className="p-1 rounded-sm text-primary hover:bg-parchment/70 transition-editorial"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {showAddCollection && (
              <form onSubmit={handleCreateCollection} className="flex gap-1.5 px-1 pb-1">
                <input
                  type="text"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="Collection name"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-surface-container border border-outline text-[12px] focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-md bg-primary text-on-primary text-[12px] font-medium"
                >
                  Add
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => setSelectedCollection('ALL')}
              className={`flex items-center justify-between px-3 py-2 rounded-md font-label text-[13px] font-medium transition-editorial ${
                selectedCollection === 'ALL'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              <span>All Saved Papers</span>
              <span className="font-mono text-[12px] tabular-nums">{savedPapers.length}</span>
            </button>

            {collections.map((col) => {
              const count = savedPapers.filter((p) => p.collection === col).length;
              const active = selectedCollection === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedCollection(col)}
                  className={`flex items-center justify-between px-3 py-2 rounded-md font-label text-[13px] font-medium transition-editorial text-left ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="truncate">{col}</span>
                  <span
                    className={`font-mono text-[12px] tabular-nums ${
                      active ? 'text-on-primary/85' : 'text-on-surface-variant'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-outline flex flex-col gap-2">
            <span className="font-label text-[12px] font-medium text-on-surface-variant tracking-wide px-2">
              Tags
            </span>
            <div className="flex flex-wrap gap-2 px-2">
              {allTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(active ? null : tag)}
                    className={`px-2.5 py-1 rounded-full font-mono text-[11px] border transition-editorial ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container border-outline text-walnut-desk hover:border-primary'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Search, Filters & Table */}
        <section className="lg:col-span-9 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-md bg-surface-container border border-outline focus-within:border-primary">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved papers, authors, or DOIs..."
                aria-label="Search library"
                className="w-full border-0 bg-transparent p-0 text-[14px] text-on-surface focus:outline-none"
              />
            </div>
            <select
              value={readingFilter}
              onChange={(e) => setReadingFilter(e.target.value as 'ALL' | ReadingStatus)}
              aria-label="Filter by reading status"
              className="px-3 py-2 rounded-md bg-surface-container-low border border-outline font-label text-[13px] font-medium text-primary focus:outline-none focus:border-primary"
            >
              <option value="ALL">All Reading Statuses</option>
              <option value="Completed">Completed</option>
              <option value="Reading">Reading</option>
              <option value="To Read">To Read</option>
            </select>
          </div>

          <div className="bg-surface-container border border-outline rounded-[10px] overflow-hidden">
            {filteredPapers.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center gap-2">
                <p className="font-headline text-[22px] font-semibold text-primary">
                  No papers match these filters
                </p>
                <p className="text-[14px] text-on-surface-variant">
                  Adjust your search query, collection, or tag filter to see saved papers.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCollection('ALL');
                    setSelectedTag(null);
                    setReadingFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="mt-2 px-4 py-2 rounded-md border border-primary/30 text-primary text-[13px] font-medium hover:border-primary"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline">
                      <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                        Paper & Collection
                      </th>
                      <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                        Year
                      </th>
                      <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant">
                        Reading Status
                      </th>
                      <th className="py-3 px-4 font-label text-[12px] font-medium text-on-surface-variant text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {filteredPapers.map((paper) => (
                      <tr
                        key={paper.id}
                        className="hover:bg-surface-container-low transition-editorial"
                      >
                        <td className="py-4 px-4">
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenPaper(paper.id)}
                              className="text-left font-title text-[15px] font-semibold text-primary hover:underline"
                            >
                              {paper.title}
                            </button>
                            <span className="font-mono text-[12px] text-on-surface-variant">
                              {paper.authors} · {paper.collection}
                            </span>
                          </div>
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
                            className={`px-2.5 py-1 rounded-full font-label text-[12px] font-medium border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brass-astrolabe ${getStatusBadgeClass(
                              paper.readingStatus
                            )}`}
                          >
                            <option value="Completed">Completed</option>
                            <option value="Reading">Reading</option>
                            <option value="To Read">To Read</option>
                          </select>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyCitation(paper)}
                              title={`Copy ${citationStyle} citation`}
                              aria-label={`Copy citation for ${paper.title}`}
                              className="p-1.5 rounded-md text-on-surface-variant hover:text-primary hover:bg-parchment/60 transition-editorial"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenPaper(paper.id)}
                              className="font-label text-[12px] font-medium text-primary hover:underline whitespace-nowrap"
                            >
                              Open Analysis
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePaper(paper.id)}
                              title="Remove from saved library"
                              aria-label={`Remove ${paper.title} from library`}
                              className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-editorial"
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
            )}
          </div>
          <p className="font-body text-[12px] text-on-surface-variant">
            Citations copy using your default style: <span className="font-medium text-primary">{citationStyle}</span>. Change this in Settings.
          </p>
        </section>
      </div>

      {/* Import PDF / BibTeX Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
        >
          <div className="bg-surface-container-low border border-outline rounded-[12px] max-w-xl w-full p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div className="flex items-center gap-2">
                <FileUp className="w-5 h-5 text-primary" />
                <h2 id="import-modal-title" className="font-headline text-[24px] font-semibold text-primary">
                  Import Paper or BibTeX
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                aria-label="Close import modal"
                className="p-1 rounded-md text-on-surface-variant hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="bibtex-paste" className="font-label text-[12px] font-medium text-on-surface">
                Paste BibTeX Entry (Optional Auto-Fill)
              </label>
              <textarea
                id="bibtex-paste"
                rows={3}
                value={bibtexText}
                onChange={(e) => setBibtexText(e.target.value)}
                placeholder='@article{smith2026, title={...}, author={...}, journal={...}, year={2026}}'
                className="w-full px-3 py-2 rounded-md bg-surface-container border border-outline font-mono text-[12px] focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleParseBibtex}
                className="self-start px-3 py-1.5 rounded-md border border-primary/30 text-primary text-[12px] font-medium hover:border-primary"
              >
                Parse BibTeX Fields
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="flex flex-col gap-3 border-t border-outline pt-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="import-title" className="font-label text-[12px] font-medium text-on-surface">
                  Paper Title *
                </label>
                <input
                  id="import-title"
                  type="text"
                  required
                  value={importTitle}
                  onChange={(e) => setImportTitle(e.target.value)}
                  className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="import-authors" className="font-label text-[12px] font-medium text-on-surface">
                    Authors
                  </label>
                  <input
                    id="import-authors"
                    type="text"
                    value={importAuthors}
                    onChange={(e) => setImportAuthors(e.target.value)}
                    placeholder="A. Smith, B. Jones"
                    className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="import-year" className="font-label text-[12px] font-medium text-on-surface">
                    Year
                  </label>
                  <input
                    id="import-year"
                    type="number"
                    value={importYear}
                    onChange={(e) => setImportYear(e.target.value)}
                    className="px-3 py-2 rounded-md bg-surface-container border border-outline font-mono text-[14px] tabular-nums focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="import-venue" className="font-label text-[12px] font-medium text-on-surface">
                    Journal / Conference
                  </label>
                  <input
                    id="import-venue"
                    type="text"
                    value={importVenue}
                    onChange={(e) => setImportVenue(e.target.value)}
                    placeholder="Nature Digital Medicine"
                    className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="import-doi" className="font-label text-[12px] font-medium text-on-surface">
                    DOI
                  </label>
                  <input
                    id="import-doi"
                    type="text"
                    value={importDoi}
                    onChange={(e) => setImportDoi(e.target.value)}
                    placeholder="10.1038/..."
                    className="px-3 py-2 rounded-md bg-surface-container border border-outline font-mono text-[13px] focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="import-collection" className="font-label text-[12px] font-medium text-on-surface">
                  Target Collection
                </label>
                <select
                  id="import-collection"
                  value={importCollection}
                  onChange={(e) => setImportCollection(e.target.value)}
                  className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                >
                  {collections.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 rounded-md border border-outline text-on-surface text-[14px] font-medium hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-primary text-on-primary text-[14px] font-medium hover:bg-ocean-atlas-hover"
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

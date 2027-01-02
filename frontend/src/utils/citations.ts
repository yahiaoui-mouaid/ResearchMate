import { CitationStyle, Paper } from '../types';

export function formatCitation(paper: Paper, style: CitationStyle): string {
  const cleanDoi = paper.doi.startsWith('http') ? paper.doi : `https://doi.org/${paper.doi}`;
  switch (style) {
    case 'Chicago (Notes & Bibliography)':
      return `${paper.authors}. "${paper.title}." ${paper.venue} (${paper.year}). ${cleanDoi}.`;
    case 'MLA 9th Edition':
      return `${paper.authors}. "${paper.title}." ${paper.venue}, ${paper.year}, ${cleanDoi}.`;
    case 'IEEE':
      return `${paper.authors}, "${paper.title}," in ${paper.venue}, ${paper.year}, doi: ${paper.doi}.`;
    case 'APA 7th Edition':
    default:
      return `${paper.authors} (${paper.year}). ${paper.title}. ${paper.venue}. ${cleanDoi}`;
  }
}

export function getDoiUrl(doi: string): string {
  if (!doi) return '#';
  const trimmed = doi.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const clean = trimmed.replace(/^doi:\s*/i, '');
  if (clean.toLowerCase().startsWith('arxiv:')) {
    return `https://arxiv.org/abs/${clean.slice(6)}`;
  }
  return `https://doi.org/${clean}`;
}

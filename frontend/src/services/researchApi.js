import { authFetch, extractApiError } from './authApi';

async function parseResponse(res, fallbackError) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const msg =
      (data && typeof data.error === 'string' && data.error) ||
      extractApiError(data, fallbackError);
    throw new Error(msg);
  }
  return data;
}

export async function searchResearch(inquiry) {
  const res = await authFetch('/api/research/search', {
    method: 'POST',
    body: JSON.stringify(inquiry),
  });
  return parseResponse(res, 'Could not retrieve academic literature.');
}

export async function analyzeResearchPaper(paper) {
  const res = await authFetch('/api/research/analyze', {
    method: 'POST',
    body: JSON.stringify({ paper }),
  });
  return parseResponse(res, 'Failed to analyze paper.');
}

export async function compareResearchPapers({ topic, papers }) {
  const res = await authFetch('/api/research/compare', {
    method: 'POST',
    body: JSON.stringify({ topic, papers }),
  });
  return parseResponse(res, 'Failed to synthesize paper comparison.');
}

export async function generateResearchReport({
  topic,
  questions,
  papers,
  comparison,
  citationStyle,
}) {
  const res = await authFetch('/api/research/report', {
    method: 'POST',
    body: JSON.stringify({
      topic,
      questions,
      papers,
      comparison,
      citationStyle,
    }),
  });
  return parseResponse(res, 'Failed to generate comprehensive report.');
}

export async function fetchSavedLibrary() {
  const res = await authFetch('/api/research/library/', { method: 'GET' });
  const data = await parseResponse(res, 'Could not load saved library.');
  return Array.isArray(data) ? data : [];
}

export async function savePaperToLibrary(paper, collection = 'General Reading List') {
  const res = await authFetch('/api/research/library/', {
    method: 'POST',
    body: JSON.stringify({
      paper_id: paper.id,
      collection,
      paper: { ...paper, collection },
    }),
  });
  return parseResponse(res, 'Could not save paper to library.');
}

export async function removePaperFromLibrary(paperId) {
  const res = await authFetch(
    `/api/research/library/remove/?paper_id=${encodeURIComponent(paperId)}`,
    { method: 'DELETE' },
  );
  return parseResponse(res, 'Could not remove paper from library.');
}

export async function fetchSavedReports() {
  const res = await authFetch('/api/research/reports/', { method: 'GET' });
  const data = await parseResponse(res, 'Could not load saved reports.');
  return Array.isArray(data) ? data : [];
}

export async function updateSavedReportRecord(recordId, payload) {
  const res = await authFetch(`/api/research/reports/${recordId}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return parseResponse(res, 'Could not update saved report.');
}

export async function createSavedReportRecord(payload) {
  const res = await authFetch('/api/research/reports/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseResponse(res, 'Could not save report.');
}

import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured. Please check your key in Settings > Secrets.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleApiError(res: Response, err: unknown, fallbackMessage: string) {
  console.error(fallbackMessage, err);
  const errorObj = err as { statusCode?: number; status?: number; message?: string };
  const status = errorObj?.statusCode || errorObj?.status || 500;
  const message = errorObj?.message || fallbackMessage;
  if (status === 403 || /PERMISSION_DENIED/i.test(message)) {
    return res.status(403).json({
      error: 'Permission denied by the research service. Please check your API key in Settings > Secrets.',
    });
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
    return res.status(429).json({
      error: 'Rate limit reached. Please wait a moment and try again.',
    });
  }
  return res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

function safeParseJson<T>(raw: string | undefined): T {
  const text = (raw ?? '').trim();
  if (!text) {
    throw new Error('Empty response received from the research synthesis service.');
  }
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  const firstBrace = candidate.indexOf('{');
  const firstBracket = candidate.indexOf('[');
  let start = -1;
  if (firstBrace >= 0 && firstBracket >= 0) {
    start = Math.min(firstBrace, firstBracket);
  } else {
    start = Math.max(firstBrace, firstBracket);
  }
  const cleaned = start > 0 ? candidate.slice(start) : candidate;
  const endObj = cleaned.lastIndexOf('}');
  const endArr = cleaned.lastIndexOf(']');
  const end = Math.max(endObj, endArr);
  const slice = end >= 0 ? cleaned.slice(0, end + 1) : cleaned;
  return JSON.parse(slice) as T;
}

interface SearchRequestBody {
  topic?: string;
  questions?: string;
  keywords?: string[];
  yearFrom?: number;
  yearTo?: number;
  accessFilter?: string;
  disciplines?: string[];
}

interface PaperPayload {
  id: string;
  title: string;
  authors: string;
  affiliations?: string;
  year: number;
  venue: string;
  citations: number;
  accessLabel: string;
  doi?: string;
  matchScore?: number;
  abstract: string;
  summary: string;
  url?: string;
}

app.post('/api/research/search', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as SearchRequestBody;
    const topic = (body.topic ?? '').trim();
    if (!topic) {
      return res.status(400).json({ error: 'Please provide a research topic before searching.' });
    }

    const ai = getGeminiClient();
    const keywords = Array.isArray(body.keywords) ? body.keywords.filter(Boolean).join(', ') : '';
    const disciplines = Array.isArray(body.disciplines) ? body.disciplines.filter(Boolean).join(', ') : '';
    const yearFrom = Number(body.yearFrom) || 2020;
    const yearTo = Number(body.yearTo) || 2026;
    const accessFilter = body.accessFilter || 'Peer-reviewed & Preprints';

    const prompt = [
      `Search for real, peer-reviewed academic papers or scholarly preprints relevant to the research topic below.`,
      `Research Topic: ${topic}`,
      body.questions ? `Core Research Questions:\n${body.questions}` : '',
      keywords ? `Keywords: ${keywords}` : '',
      disciplines ? `Disciplines: ${disciplines}` : '',
      `Publication Year Range: ${yearFrom}-${yearTo}`,
      `Access Filter: ${accessFilter}`,
      ``,
      `Return ONLY valid JSON (no markdown commentary outside JSON) with this exact shape:`,
      `{`,
      `  "totalEstimated": number,`,
      `  "papers": [`,
      `    {`,
      `      "title": "Exact paper title",`,
      `      "authors": "F. Last, S. Last",`,
      `      "affiliations": "Institutions if known",`,
      `      "year": 2024,`,
      `      "venue": "Journal or Conference name",`,
      `      "citations": 42,`,
      `      "accessLabel": "Open Access" | "Peer-Reviewed" | "Preprint",`,
      `      "doi": "DOI string if verified, else empty string",`,
      `      "matchScore": 94,`,
      `      "summary": "One crisp sentence summarizing the paper's contribution.",`,
      `      "abstract": "Concise 2-3 sentence scholarly abstract describing method, corpus, and main finding.",`,
      `      "url": "Direct URL if found from search, else empty string"`,
      `    }`,
      `  ]`,
      `}`,
      `Provide 6 highly relevant papers ordered by relevance. Do not fabricate DOIs if unverified; leave doi as an empty string if uncertain.`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are an expert academic research librarian. Use Google Search to locate real, verifiable scholarly papers matching the inquiry and return clean JSON.',
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const parsed = safeParseJson<{ totalEstimated?: number; papers?: Array<Partial<PaperPayload>> }>(
      interaction.output_text,
    );

    const groundedSources: Array<{ url: string; title?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                groundedSources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    const papers = (parsed.papers ?? []).slice(0, 8).map((p, idx) => ({
      id: `discovered-${Date.now()}-${idx}`,
      title: String(p.title || 'Untitled Study').trim(),
      authors: String(p.authors || 'Authors not listed').trim(),
      affiliations: String(p.affiliations || '').trim(),
      year: Number(p.year) || yearTo,
      venue: String(p.venue || 'Academic Venue').trim(),
      citations: Math.max(0, Math.round(Number(p.citations) || 0)),
      accessLabel:
        p.accessLabel === 'Open Access' || p.accessLabel === 'Peer-Reviewed' || p.accessLabel === 'Preprint'
          ? p.accessLabel
          : 'Peer-Reviewed',
      doi: String(p.doi || '').trim(),
      matchScore: Math.min(99, Math.max(70, Math.round(Number(p.matchScore) || 90 - idx * 3))),
      summary: String(p.summary || p.abstract || '').trim(),
      abstract: String(p.abstract || p.summary || '').trim(),
      url: String(p.url || '').trim(),
    }));

    return res.json({
      totalEstimated: Number(parsed.totalEstimated) || papers.length * 6,
      papers,
      sources: groundedSources.slice(0, 8),
    });
  } catch (err) {
    return handleApiError(res, err, 'Failed to search academic literature.');
  }
});

app.post('/api/research/compare', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as { topic?: string; papers?: PaperPayload[] };
    const papers = Array.isArray(body.papers) ? body.papers : [];
    if (papers.length < 2) {
      return res.status(400).json({ error: 'Select at least 2 papers to generate a comparison.' });
    }

    const ai = getGeminiClient();
    const paperContext = papers
      .map(
        (p, i) =>
          `Paper ${i + 1} (id: ${p.id}):\nTitle: ${p.title}\nAuthors: ${p.authors} (${p.year}, ${p.venue})\nAbstract: ${p.abstract || p.summary}`,
      )
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Research Topic: ${body.topic || 'Academic Literature Comparison'}\n\nCompare these papers side-by-side:\n\n${paperContext}`,
      system_instruction:
        'You are a scholarly synthesis assistant. Produce concise, rigorous, neutral academic prose comparing the supplied papers across Objectives, Methodology, Datasets, Results, and Limitations.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            keySimilarities: { type: 'string' },
            keyDifferences: { type: 'string' },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dimension: { type: 'string' },
                  values: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['dimension', 'values'],
              },
            },
          },
          required: ['keySimilarities', 'keyDifferences', 'rows'],
        },
      },
    });

    const parsed = safeParseJson<{
      keySimilarities: string;
      keyDifferences: string;
      rows: Array<{ dimension: string; values: string[] }>;
    }>(interaction.output_text);

    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err, 'Failed to generate paper comparison.');
  }
});

app.post('/api/research/report', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as {
      topic?: string;
      questions?: string;
      papers?: PaperPayload[];
      comparison?: { keySimilarities?: string; keyDifferences?: string };
      citationStyle?: string;
    };
    const papers = Array.isArray(body.papers) ? body.papers : [];
    if (papers.length === 0) {
      return res.status(400).json({ error: 'Select papers before generating a comprehensive report.' });
    }

    const ai = getGeminiClient();
    const paperContext = papers
      .map(
        (p, i) =>
          `[${i + 1}] ${p.authors} (${p.year}). "${p.title}". ${p.venue}. ${p.doi ? `DOI: ${p.doi}. ` : ''}Abstract: ${p.abstract || p.summary}`,
      )
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        `Topic: ${body.topic || 'Comprehensive Literature Review'}`,
        body.questions ? `Core Questions:\n${body.questions}` : '',
        `Citation Style: ${body.citationStyle || 'APA 7'}`,
        body.comparison?.keySimilarities ? `Similarities: ${body.comparison.keySimilarities}` : '',
        body.comparison?.keyDifferences ? `Differences: ${body.comparison.keyDifferences}` : '',
        `Source Papers:\n${paperContext}`,
        '',
        'Write a crisp, publication-grade structured literature review matching these exact fields:',
        '- title: Concise academic report title',
        '- introduction: One substantive paragraph introducing the problem, evolution of approaches, and scope of the review',
        '- paperOverviews: Array with one concise overview card per supplied paper (citation like "Author et al. (2024)", shortTitle <= 5 words, blurb 1 crisp sentence)',
        '- methodologyComparison: One rich comparative paragraph contrasting the methods side-by-side',
        '- keyFindings: Array of 3 bullet items with bold lead-in label ("lead") and quantitative/specific finding ("text")',
        '- challenges: One substantive paragraph covering benchmark limitations and open validation gaps',
        '- futureDirections: Array of 3 bullet items with bold lead-in label ("lead") and concrete research direction ("text")',
      ]
        .filter(Boolean)
        .join('\n'),
      system_instruction:
        'You are an academic editor writing rigorous literature synthesis reports grounded exclusively in the supplied papers and their claims. Use clear inline citations.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            introduction: { type: 'string' },
            paperOverviews: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  citation: { type: 'string' },
                  shortTitle: { type: 'string' },
                  blurb: { type: 'string' },
                },
                required: ['citation', 'shortTitle', 'blurb'],
              },
            },
            methodologyComparison: { type: 'string' },
            keyFindings: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  lead: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['lead', 'text'],
              },
            },
            challenges: { type: 'string' },
            futureDirections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  lead: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['lead', 'text'],
              },
            },
          },
          required: [
            'title',
            'introduction',
            'paperOverviews',
            'methodologyComparison',
            'keyFindings',
            'challenges',
            'futureDirections',
          ],
        },
      },
    });

    const parsed = safeParseJson<{
      title: string;
      introduction: string;
      paperOverviews: Array<{ citation: string; shortTitle: string; blurb: string }>;
      methodologyComparison: string;
      keyFindings: Array<{ lead: string; text: string }>;
      challenges: string;
      futureDirections: Array<{ lead: string; text: string }>;
    }>(interaction.output_text);

    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err, 'Failed to generate comprehensive report.');
  }
});

app.post('/api/research/analyze', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as { paper?: PaperPayload };
    const paper = body.paper;
    if (!paper?.title) {
      return res.status(400).json({ error: 'Paper details are required for analysis.' });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        `Title: ${paper.title}`,
        `Authors: ${paper.authors} (${paper.year})`,
        `Venue: ${paper.venue}`,
        paper.doi ? `DOI: ${paper.doi}` : '',
        `Abstract: ${paper.abstract || paper.summary}`,
        '',
        'Provide a structured critical reading breakdown of this paper based strictly on its abstract and metadata.',
      ]
        .filter(Boolean)
        .join('\n'),
      system_instruction:
        'You are a careful peer reviewer. Clearly distinguish reported details from open questions that require inspecting the full PDF.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            researchQuestion: { type: 'string' },
            methodology: { type: 'string' },
            keyFindings: { type: 'array', items: { type: 'string' } },
            strengths: { type: 'array', items: { type: 'string' } },
            limitations: { type: 'array', items: { type: 'string' } },
            followUpQuestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['researchQuestion', 'methodology', 'keyFindings', 'strengths', 'limitations', 'followUpQuestions'],
        },
      },
    });

    const parsed = safeParseJson<{
      researchQuestion: string;
      methodology: string;
      keyFindings: string[];
      strengths: string[];
      limitations: string[];
      followUpQuestions: string[];
    }>(interaction.output_text);

    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err, 'Failed to analyze paper.');
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResearchMate server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ResearchMate server:', err);
  process.exit(1);
});

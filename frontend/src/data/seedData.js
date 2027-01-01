export const RESEARCHMATE_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrAFg95QgjfZ0Kjbz3n8loeFDCUImHWrbiHFtSpF9awh4QUIzdpi_JbOqE7OFVWrAKHrDvyFgoVixbssDGPCt_iehxV_wtl_ZAACrV9r7ma79hRxgpwLabVtIJUTDc7fkEumb6oVGbrR13M5uUG6jLIHJOZJ7ZE418R14BKXsNLi7llZYx_eTZ5spVoMLm1MyXXIie_Sm614jn1wfb-M13OFtgno1kv1U5QYbAF7oMt2wNQCPmypGLl6cNU';

export const ALL_DISCIPLINES = [
  'Computer Science & AI',
  'Medical Informatics',
  'Computational Linguistics',
  'Bioethics',
  'Digital Humanities',
  'Biostatistics',
];

export const COLLECTIONS = [
  'Epistemic Uncertainty in Clinical Transformers',
  'Archival Digitization & OCR Benchmarks',
  'General Reading List',
];

export const DEFAULT_USER_PROFILE = {
  name: 'Dr. Clara Lindqvist',
  initials: 'CL',
  institution: 'Oxford Humanities',
  email: 'c.lindqvist@humanities.ox.ac.uk',
  defaultCitationStyle: 'APA 7',
  defaultExportFormat: 'PDF (Scholarly)',
  autoSaveDrafts: true,
};

export const INITIAL_INQUIRY = {
  topic: 'Epistemic Uncertainty in Clinical Language Models',
  questions:
    '1. How do calibration methods compare across clinical NLP benchmarks?\n2. Which datasets evaluate abstention under distribution shift?',
  keywords: ['uncertainty calibration', 'clinical transformers', 'selective prediction'],
  yearFrom: 2021,
  yearTo: 2026,
  accessFilter: 'Peer-reviewed & Preprints',
  disciplines: ['Computer Science & AI', 'Medical Informatics'],
};

export const INITIAL_PAPERS = [
  {
    id: 'paper-1',
    title: 'Calibrated Retrieval-Augmented Generation for Historical & Clinical Corpora',
    authors: 'E. Lindqvist, M. Okafor',
    affiliations: 'University of Oxford, ETH Zürich',
    year: 2026,
    venue: 'ACL Findings',
    citations: 42,
    accessLabel: 'Open Access',
    doi: '10.18653/v1/2026.acl-long.114',
    matchScore: 96,
    summary:
      'We introduce a conformal abstention framework that bounds epistemic error rates when retrieving from heterogeneous archival and clinical records.',
    abstract:
      'Large language models deployed in scholarly and clinical domains frequently exhibit overconfident hallucinations when source evidence is sparse or conflicting. We propose a calibrated retrieval-augmented generation architecture that pairs non-parametric corpus provenance with split-conformal abstention thresholds. Across three benchmarks, our method reduces unsupported claims by 61% while preserving 94% recall on verified citations.',
    collection: 'Epistemic Uncertainty in Clinical Transformers',
    savedAt: '2026-12-28',
  },
  {
    id: 'paper-2',
    title: 'Evaluating Epistemic Uncertainty Under Hospital Cohort Shift',
    authors: 'R. Vance, T. Chen, S. Patel',
    affiliations: 'Johns Hopkins University',
    year: 2025,
    venue: 'Nature Digital Medicine',
    citations: 89,
    accessLabel: 'Peer-Reviewed',
    doi: '10.1038/s41746-025-01482-9',
    matchScore: 91,
    summary:
      'An empirical benchmark across four multi-center cohorts demonstrating where temperature scaling fails under demographic drift.',
    abstract:
      'Clinical prediction models calibrated on single-institution datasets often fail silently when deployed across demographically distinct hospitals. Using four multi-center cohorts totaling 48,200 patient encounters, we evaluate post-hoc temperature scaling, MC dropout, and deep ensembles under temporal and demographic shift. Deep ensembles reduce expected calibration error by 38% relative to single-model baselines, though at substantial inference cost.',
    collection: 'Epistemic Uncertainty in Clinical Transformers',
    savedAt: '2026-12-27',
  },
  {
    id: 'paper-3',
    title: 'Conformal Abstention Thresholds for Medical Question Answering',
    authors: 'A. Haddad, K. Takahashi',
    affiliations: 'McGill University',
    year: 2024,
    venue: 'JAMIA',
    citations: 31,
    accessLabel: 'Open Access',
    doi: '10.1093/jamia/ocae219',
    matchScore: 88,
    summary:
      'Defines risk-controlled abstention thresholds for clinical QA pipelines when token-level entropy exceeds calibrated bounds.',
    abstract:
      'Automated medical question answering requires reliable deferral mechanisms whenever evidence fails to support a safe clinical statement. We derive finite-sample risk-controlled abstention thresholds driven by token-level semantic entropy across open-weight clinical transformers. On MedQA and PubMedQA subsets, calibrated abstention eliminates 54% of high-severity factual errors while retaining 82% automated coverage.',
    collection: 'General Reading List',
  },
  {
    id: 'paper-4',
    title: 'Calibrated Selective Prediction in Clinical Triage Models',
    authors: 'M. Okafor, E. Lindqvist',
    affiliations: 'ETH Zürich, University of Oxford',
    year: 2026,
    venue: 'ACL Findings',
    citations: 27,
    accessLabel: 'Open Access',
    doi: '10.18653/v1/2026.findings-acl.088',
    matchScore: 95,
    summary:
      'Benchmarks selective prediction protocols in emergency department triage note summarization under class imbalance.',
    abstract:
      'Emergency triage language models encounter rare acute presentations where confident misclassifications carry severe consequences. We systematically evaluate selective prediction objectives paired with post-hoc isotonic and Dirichlet calibration on emergency intake narratives. Our findings show that abstention thresholds tuned per acuity stratum outperform global confidence cutoffs by 19% in risk-coverage area.',
    collection: 'Epistemic Uncertainty in Clinical Transformers',
  },
  {
    id: 'paper-5',
    title: 'Provenance-Aware OCR Post-Correction for Nineteenth-Century Parish Registers',
    authors: 'H. Bergström, L. Moreau',
    affiliations: 'Uppsala University, CNRS',
    year: 2024,
    venue: 'Digital Scholarship in the Humanities',
    citations: 19,
    accessLabel: 'Open Access',
    doi: '10.1093/llc/fqae041',
    matchScore: 76,
    summary:
      'Applies character-level confidence intervals to flag uncertain historical transcriptions before archival indexing.',
    abstract:
      'Optical character recognition errors in historical manuscripts propagate quietly into downstream quantitative humanities studies. We combine vision-language transcription models with calibrated uncertainty maps to route ambiguous glyphs for paleographer review, reducing manual correction hours by 43% while documenting residual error rates per archival folio.',
    collection: 'Archival Digitization & OCR Benchmarks',
  },
];

export const INITIAL_COMPARISON = {
  keySimilarities:
    'Both studies evaluate clinical uncertainty without retraining base transformer weights and demonstrate that uncalibrated softmax confidence degrades sharply under hospital cohort shifts.',
  keyDifferences:
    'Lindqvist & Okafor (2026) apply distribution-free conformal abstention to RAG retrieval, whereas Vance et al. (2025) benchmark post-hoc temperature scaling on classification heads.',
  paperIds: ['paper-1', 'paper-2'],
  generatedAt: '2026-12-30T09:15:00Z',
  rows: [
    {
      dimension: 'Objectives',
      values: [
        'Bound unsupported citation claims below 5% via selective abstention.',
        'Measure calibration error across multi-center demographic shifts.',
      ],
    },
    {
      dimension: 'Methodology',
      values: [
        'Split-conformal prediction over hybrid dense/sparse retrieval scores.',
        'Ensemble variance + temperature scaling across 4 hospital cohorts.',
      ],
    },
    {
      dimension: 'Datasets',
      values: ['MIMIC-IV (12.4k), Bodleian QA (4.1k)', 'eICU Multi-Center (48.2k)'],
    },
    {
      dimension: 'Results',
      values: [
        '−61% unsupported claims; 94.2% verified citation recall.',
        'Deep ensembles reduce ECE by 38% over single-model baselines.',
      ],
    },
    {
      dimension: 'Limitations',
      values: [
        'Requires exchangeable calibration split; sensitive to temporal drift.',
        '5× inference compute overhead for deep ensemble evaluation.',
      ],
    },
  ],
};

export const INITIAL_REPORT = {
  id: 'report-1',
  title: 'Epistemic Uncertainty in Clinical Language Models: Methodology & Benchmark Synthesis',
  paperIds: ['paper-1', 'paper-2', 'paper-3'],
  generatedDate: 'Dec 30, 2026',
  lastSavedLabel: 'DRAFT • LAST SAVED 2 MIN AGO',
  updatedAt: '2026-12-30T09:56:00Z',
  status: 'DRAFT',
  saved: true,
  introduction:
    'Clinical language models deployed in triage, medical question answering, and archival record retrieval face high stakes whenever predictions are overconfident or unsupported by evidence. Recent approaches have evolved from uncalibrated softmax scores toward split-conformal abstention, multi-center deep ensembles, and entropy-guided deferral thresholds. This report synthesizes three representative peer-reviewed studies to evaluate methodological trade-offs, benchmark coverage, and real-world deployment readiness.',
  paperOverviews: [
    {
      paperId: 'paper-1',
      citation: 'Lindqvist & Okafor (2026)',
      shortTitle: 'Calibrated RAG Abstention',
      blurb: 'Split-conformal framework bounding unsupported claims in clinical and archival retrieval.',
    },
    {
      paperId: 'paper-2',
      citation: 'Vance et al. (2025)',
      shortTitle: 'Cohort Shift Benchmark',
      blurb: 'Multi-center evaluation of temperature scaling and deep ensembles across 48.2k encounters.',
    },
    {
      paperId: 'paper-3',
      citation: 'Haddad & Takahashi (2024)',
      shortTitle: 'Entropy-Based QA Deferral',
      blurb: 'Risk-controlled abstention thresholds driven by token-level semantic entropy.',
    },
  ],
  methodologyComparison:
    'While Lindqvist & Okafor (2026) apply distribution-free split-conformal prediction over hybrid dense and sparse retrieval scores without modifying base model weights, Vance et al. (2025) benchmark post-hoc temperature scaling, Monte Carlo dropout, and deep ensembles across four hospital cohorts. Conversely, Haddad & Takahashi (2024) operate directly on token-level semantic entropy to establish finite-sample deferral bounds for medical question answering.',
  keyFindings: [
    {
      lead: 'Conformal citation precision',
      text: 'Calibrated RAG reduces unsupported hallucinations by 61% on MIMIC-IV and Bodleian QA while preserving 94.2% recall on verified citations.',
    },
    {
      lead: 'Ensemble stability under drift',
      text: 'Deep ensembles reduce expected calibration error (ECE) by 38% across demographically distinct cohorts, outperforming single-model temperature scaling.',
    },
    {
      lead: 'Entropy-guided QA safety',
      text: 'Risk-controlled abstention thresholds eliminate 54% of high-severity factual errors on MedQA and PubMedQA while retaining 82% automated coverage.',
    },
  ],
  challenges:
    'A recurring limitation across reviewed benchmarks is reliance on exchangeable calibration splits and predominantly English clinical corpora. Consequently, robustness under sustained temporal drift, evolving clinical guidelines, multilingual hospital notes, and rare acute presentations remains under-validated in live clinical workflows.',
  futureDirections: [
    {
      lead: 'Online drift-aware recalibration',
      text: 'Adaptive conformal windows that track guideline updates and seasonal cohort shifts without full retraining.',
    },
    {
      lead: 'Low-compute uncertainty surrogates',
      text: 'Distilling deep ensemble calibration behavior into lightweight single-pass heads practical for point-of-care inference.',
    },
    {
      lead: 'Human-centered abstention UX',
      text: 'Designing transparent deferral warnings that communicate evidence provenance without increasing clinician alert fatigue.',
    },
  ],
  sections: [
    {
      id: 'sec-1',
      title: '1. Introduction',
      paragraphs: [
        'Clinical language models deployed in triage, medical question answering, and archival record retrieval face high stakes whenever predictions are overconfident or unsupported by evidence. This report synthesizes three representative peer-reviewed studies to evaluate methodological trade-offs, benchmark coverage, and deployment readiness.',
      ],
    },
    {
      id: 'sec-2',
      title: '2. Overview of Selected Papers',
      paragraphs: [
        'Lindqvist & Okafor (2026) — Split-conformal framework bounding unsupported claims in clinical and archival retrieval.',
        'Vance et al. (2025) — Multi-center evaluation of temperature scaling and deep ensembles across 48.2k encounters.',
        'Haddad & Takahashi (2024) — Risk-controlled abstention thresholds driven by token-level semantic entropy.',
      ],
    },
    {
      id: 'sec-3',
      title: '3. Methodology Comparison',
      paragraphs: [
        'While Lindqvist & Okafor (2026) apply distribution-free split-conformal prediction over hybrid dense and sparse retrieval scores, Vance et al. (2025) benchmark post-hoc temperature scaling and deep ensembles across four hospital cohorts.',
      ],
    },
    {
      id: 'sec-4',
      title: '4. Key Findings',
      paragraphs: [
        'Conformal citation precision: Calibrated RAG reduces unsupported hallucinations by 61% while preserving 94.2% verified citation recall.',
        'Ensemble stability under drift: Deep ensembles reduce expected calibration error by 38% across multi-center cohorts.',
        'Entropy-guided QA safety: Risk-controlled abstention eliminates 54% of high-severity factual errors while retaining 82% coverage.',
      ],
    },
    {
      id: 'sec-5',
      title: '5. Research Challenges and Limitations',
      paragraphs: [
        'A recurring limitation across reviewed benchmarks is reliance on exchangeable calibration splits and predominantly English clinical corpora.',
      ],
    },
    {
      id: 'sec-6',
      title: '6. Potential Research Directions',
      paragraphs: [
        'Online drift-aware recalibration: Adaptive conformal windows that track guideline updates and seasonal cohort shifts.',
        'Low-compute uncertainty surrogates: Distilling deep ensemble calibration behavior into lightweight single-pass heads.',
        'Human-centered abstention UX: Designing transparent deferral warnings that reduce clinician alert fatigue.',
      ],
    },
  ],
};

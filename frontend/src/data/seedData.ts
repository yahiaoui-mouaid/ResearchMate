import {
  ComparisonSynthesis,
  Paper,
  ResearchProject,
  ResearchReport,
  UserProfile,
} from '../types';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Dr. Clara Lindqvist',
  initials: 'CL',
  institution: 'University of Oxford — Dept. of Humanities',
  sidebarSubtitle: 'Oxford Humanities',
  email: 'clara.lindqvist@ox.ac.uk',
  orcid: '0000-0002-1825-0097',
  citationStyle: 'APA 7th Edition',
  readingSurface: 'parchment',
  notifyAnalysisComplete: true,
  notifyWeeklyDigest: true,
  twoFactorEnabled: true,
};

export const INITIAL_PROJECTS: ResearchProject[] = [
  {
    id: 'proj-epistemic',
    title: 'Epistemic Uncertainty in Clinical Language Models',
    questions:
      '1. How do calibration methods compare across clinical NLP benchmarks?\n2. Which datasets evaluate abstention under distribution shift?',
    keywords: ['uncertainty calibration', 'clinical transformers', 'selective prediction'],
    yearFrom: 2021,
    yearTo: 2026,
    accessFilter: 'Peer-reviewed & Preprints',
    disciplines: ['Computer Science & AI', 'Medical Informatics'],
    dateLabel: 'Dec 31, 2026',
    status: 'Active Synthesis',
    paperCount: 32,
    archived: false,
  },
  {
    id: 'proj-archival',
    title: 'Archival Digitization & Historical OCR Benchmarks',
    questions:
      '1. How do vision-language priors perform on multilingual paleography?\n2. Which error taxonomies best capture degraded manuscript text?',
    keywords: ['historical ocr', 'paleography', 'vision-language models'],
    yearFrom: 2020,
    yearTo: 2026,
    accessFilter: 'Peer-reviewed & Preprints',
    disciplines: ['Computer Science & AI', 'Computational Linguistics'],
    dateLabel: 'Dec 12, 2026',
    status: 'Literature Review',
    paperCount: 19,
    archived: false,
  },
  {
    id: 'proj-causal',
    title: 'Causal Inference in Longitudinal Humanities Cohorts',
    questions:
      '1. How robust are reproducibility claims across multi-decade archival panels?\n2. Which quasi-experimental designs minimize selection bias?',
    keywords: ['causal inference', 'reproducibility', 'longitudinal cohorts'],
    yearFrom: 2019,
    yearTo: 2026,
    accessFilter: 'Peer-reviewed Journals Only',
    disciplines: ['Bioethics', 'Computational Linguistics'],
    dateLabel: 'Nov 29, 2026',
    status: 'Report Drafted',
    paperCount: 31,
    archived: false,
  },
];

export const INITIAL_PAPERS: Paper[] = [
  {
    id: 'paper-selective-triage',
    title: 'Calibrated Selective Prediction in Clinical Triage Models',
    authors: 'M. Okafor, E. Lindqvist',
    year: 2026,
    venue: 'ACL Findings',
    doi: '10.18653/v1/2026.acl-findings.142',
    field: 'Clinical NLP & AI',
    paperType: 'Conference Paper',
    collection: 'Clinical Transformers',
    tags: ['calibration', 'benchmark'],
    matchPercent: 96,
    shortSummary:
      'Proposes a temperature-scaled entropy threshold that enables clinical language models to abstain on ambiguous triage notes while preserving diagnostic recall.',
    abstract:
      'Clinical language models frequently exhibit overconfidence when encountering rare symptom presentations or out-of-distribution hospital notes. We introduce a calibrated selective prediction framework combining post-hoc temperature scaling with semantic entropy thresholds. Evaluated on MIMIC-IV and MedQA-Clin, our approach achieves 94.8% selective accuracy while safely abstaining on 18% of ambiguous cases.',
    references: [
      {
        authors: 'Kuhn, L., Gal, Y., & Farquhar, S.',
        year: 2023,
        title:
          'Semantic Uncertainty: Linguistic Invariances for Uncertainty Estimation in Natural Language Generation.',
        venue: 'ICLR',
      },
      {
        authors: 'Vance, R., Chen, T., & Patel, S.',
        year: 2025,
        title: 'Evaluating Epistemic Uncertainty Under Hospital Cohort Shift.',
        venue: 'Nature Digital Medicine',
      },
      {
        authors: 'Haddad, S., & Takahashi, K.',
        year: 2024,
        title: 'Conformal Prediction Bounds for Automated Radiology Reporting.',
        venue: 'ACM FAccT',
      },
    ],
    totalReferencesCount: 36,
    analysisStatus: 'Analyzed',
    readingStatus: 'Completed',
    saved: true,
    savedAt: 'Dec 29, 2026',
    analysis: {
      summary:
        'By pairing semantic entropy clustering with temperature-scaled logits, this study allows clinical triage LLMs to defer uncertain cases to physicians, cutting high-confidence diagnostic errors by 42%.',
      problem:
        'Standard clinical LLMs produce fluent but overconfident triage recommendations when presented with rare comorbidities or unfamiliar hospital abbreviations.',
      methodology:
        'Applies post-hoc temperature scaling alongside bidirectional entailment clustering to compute semantic entropy for selective abstention.',
      dataset: 'MIMIC-IV (42,000 triage notes) and MedQA-Clin (12,723 clinical vignettes).',
      mainResults:
        'Achieves 94.8% selective accuracy, 0.031 ECE, and 18% safe abstention rate.',
      limitations:
        'Requires 5–10 stochastic forward passes per note, increasing inference latency; evaluated only on English-language EHR records.',
      contributions: [
        'Clinical semantic entropy abstention rule for triage LLMs.',
        '42% reduction in high-confidence misdiagnoses under shift.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Calibrated Selective Prediction',
      shortAuthors: 'Okafor & Lindqvist (2026)',
      objective: 'Enable safe abstention on ambiguous emergency triage notes.',
      methodology: 'Temperature scaling + semantic entropy clustering.',
      dataset: 'MIMIC-IV, MedQA-Clin',
      metrics: 'Selective Accuracy, ECE, Abstention Rate.',
      results: '94.8% selective accuracy at 18% abstention.',
      limitations: 'Multi-sample inference increases triage latency.',
    },
  },
  {
    id: 'paper-cohort-shift',
    title: 'Evaluating Epistemic Uncertainty Under Hospital Cohort Shift',
    authors: 'R. Vance, T. Chen, S. Patel',
    year: 2025,
    venue: 'Nature Digital Medicine',
    doi: '10.1038/s41746-025-01184-2',
    field: 'Medical Informatics',
    paperType: 'Journal Article',
    collection: 'Clinical Transformers',
    tags: ['calibration', 'benchmark'],
    matchPercent: 93,
    shortSummary:
      'Benchmarks deep ensembles and Monte Carlo dropout across multi-center EHR corpora to quantify epistemic uncertainty when patient demographics shift.',
    abstract:
      'Deploying language models across demographically distinct hospital networks exposes severe calibration decay. We systematically evaluate five-model deep ensembles, Monte Carlo dropout, and Laplace approximations across eICU-CRD and three multi-site EHR cohorts. Ensembles yield 0.91 AUROC on error detection and reduce cross-hospital expected calibration error by 38%, though memory requirements pose deployment challenges for edge clinical units.',
    references: [
      {
        authors: 'Lakshminarayanan, B., Pritzel, A., & Blundell, C.',
        year: 2017,
        title: 'Simple and Scalable Predictive Uncertainty Estimation using Deep Ensembles.',
        venue: 'NeurIPS',
      },
      {
        authors: 'Okafor, M., & Lindqvist, E.',
        year: 2026,
        title: 'Calibrated Selective Prediction in Clinical Triage Models.',
        venue: 'ACL Findings',
      },
    ],
    totalReferencesCount: 44,
    analysisStatus: 'Analyzed',
    readingStatus: 'Reading',
    saved: true,
    savedAt: 'Dec 22, 2026',
    analysis: {
      summary:
        'A multi-center benchmark demonstrating that five-model deep ensembles substantially outperform Monte Carlo dropout under real hospital demographic shift, reducing ECE by 38%.',
      problem:
        'Uncertainty estimators validated inside a single hospital system fail silently when transferred to patient populations with different age, comorbidity, and documentation profiles.',
      methodology:
        'Controlled cross-site evaluation comparing 5-model deep ensembles, Monte Carlo dropout, and post-hoc Laplace approximations.',
      dataset: 'eICU-CRD and multi-site longitudinal EHR cohorts across four hospitals.',
      mainResults: '0.91 AUROC on misprediction detection; ensembles reduce shift ECE by 38%.',
      limitations:
        'Five-fold memory footprint and training cost limit deployment in resource-constrained clinics.',
      contributions: [
        'Standardized multi-hospital shift benchmark for clinical uncertainty.',
        'Quantified calibration-memory trade-offs across ensemble sizes.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Hospital Cohort Shift Uncertainty',
      shortAuthors: 'Vance, Chen & Patel (2025)',
      objective: 'Measure calibration decay across demographically distinct hospitals.',
      methodology: '5-model deep ensembles + Monte Carlo dropout.',
      dataset: 'eICU-CRD, Multi-Site EHR',
      metrics: 'AUROC, Brier Score, Shift Gap.',
      results: '0.91 AUROC; ensembles cut shift ECE by 38%.',
      limitations: '5× memory footprint for clinical ensembles.',
    },
  },
  {
    id: 'paper-conformal-radiology',
    title: 'Conformal Prediction Bounds for Automated Radiology Reporting',
    authors: 'S. Haddad, K. Takahashi',
    year: 2024,
    venue: 'ACM FAccT',
    doi: '10.1145/3630106.3658941',
    field: 'Clinical NLP & AI',
    paperType: 'Conference Paper',
    collection: 'Clinical Transformers',
    tags: ['calibration'],
    matchPercent: 89,
    shortSummary:
      'Applies split conformal prediction to radiology language models to provide distribution-free coverage guarantees on generated diagnostic impressions.',
    abstract:
      'Automated radiology reporting requires statistically defensible reliability guarantees prior to clinical adoption. We adapt split conformal prediction over calibrated beam-search candidate sets generated from MIMIC-CXR and CheXpert impressions. At a 95% target guarantee, our method achieves 95.2% empirical coverage with an average set size of 1.8 diagnostic impressions, assuming exchangeability of calibration notes.',
    references: [
      {
        authors: 'Angelopoulos, A., & Bates, S.',
        year: 2023,
        title: 'Conformal Prediction: A Gentle Introduction.',
        venue: 'Foundations and Trends in Machine Learning',
      },
      {
        authors: 'Johnson, A., et al.',
        year: 2019,
        title: 'MIMIC-CXR: A de-identified publicly available database of chest radiographs.',
        venue: 'Scientific Data',
      },
    ],
    totalReferencesCount: 29,
    analysisStatus: 'Analyzed',
    readingStatus: 'To Read',
    saved: false,
    analysis: {
      summary:
        'Adapts split conformal prediction to beam-search outputs for chest radiograph reporting, delivering 95.2% empirical coverage with compact 1.8-item impression sets.',
      problem:
        'Heuristic confidence thresholds in free-text radiology generation offer no finite-sample guarantee that the true clinical impression is retained.',
      methodology:
        'Split conformal calibration applied to semantic equivalence sets drawn from calibrated beam search.',
      dataset: 'MIMIC-CXR and CheXpert chest radiograph impression corpora.',
      mainResults: '95.2% empirical coverage with 1.8 average candidate set size.',
      limitations:
        'Coverage guarantees rely on exchangeability between calibration and test radiology notes, which can break under temporal protocol drift.',
      contributions: [
        'Distribution-free coverage sets for free-text radiology impressions.',
        'Clinician readability study comparing set-based vs single-best drafts.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Conformal Radiology Reporting',
      shortAuthors: 'Haddad & Takahashi (2024)',
      objective: 'Provide distribution-free coverage guarantees for radiology impressions.',
      methodology: 'Split conformal prediction over calibrated beam-search sets.',
      dataset: 'MIMIC-CXR, CheXpert',
      metrics: 'Empirical Coverage, Set Size, F1-Score.',
      results: '95.2% empirical coverage with 1.8 average set size.',
      limitations: 'Assumes exchangeability of calibration notes.',
    },
  },
  {
    id: 'paper-calibrated-rag',
    title: 'Calibrated Retrieval-Augmented Generation for Historical Corpora',
    authors: 'E. Lindqvist, M. Okafor',
    year: 2026,
    venue: 'ACL Findings',
    doi: '10.18653/v1/2026.acl-long.114',
    field: 'Computational Linguistics',
    paperType: 'Conference Paper',
    collection: 'Clinical Transformers',
    tags: ['calibration', 'benchmark'],
    matchPercent: 86,
    shortSummary:
      'Evaluates citation-grounded retrieval calibration for archival humanities and clinical historical texts containing OCR artifacts.',
    abstract:
      'Retrieval-augmented generation frequently inherits noisy OCR spans from historical corpora, amplifying hallucinated attributions. We introduce provenance-weighted retrieval calibration that discounts low-confidence transcriptions prior to synthesis. Experiments on digitized parliamentary records and historical clinical treatises show a 29% reduction in unsupported claims.',
    references: [
      {
        authors: 'Lewis, P., et al.',
        year: 2020,
        title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks.',
        venue: 'NeurIPS',
      },
    ],
    totalReferencesCount: 41,
    analysisStatus: 'Analyzed',
    readingStatus: 'Completed',
    saved: true,
    savedAt: 'Dec 26, 2026',
    analysis: {
      summary:
        'Provenance-weighted RAG downweights uncertain archival OCR spans before generation, cutting unsupported scholarly attributions by 29%.',
      problem:
        'RAG pipelines treat degraded historical OCR snippets as equally reliable as born-digital sources, leading to confident misattributions.',
      methodology:
        'Joint retriever-generator calibration using character-level OCR confidence priors and verifier abstention.',
      dataset: 'Digitized 19th-century parliamentary minutes and historical medical journals.',
      mainResults: '29% decrease in unsupported citations while retaining 92% recall on verified spans.',
      limitations:
        'Requires token-level OCR confidence metadata not always preserved in legacy PDF archives.',
      contributions: [
        'Provenance-aware weighting for archival RAG synthesis.',
        'Annotated benchmark of OCR-induced citation hallucinations.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Calibrated RAG for Corpora',
      shortAuthors: 'Lindqvist & Okafor (2026)',
      objective: 'Prevent OCR noise from causing hallucinated citations in RAG.',
      methodology: 'Provenance-weighted retrieval calibration + verifier abstention.',
      dataset: 'Digitized Parliamentary & Historical Medical Corpora',
      metrics: 'Citation Precision, Recall, Unsupported Claim Rate.',
      results: '29% reduction in unsupported claims at 92% recall.',
      limitations: 'Needs OCR confidence metadata from archival scans.',
    },
  },
  {
    id: 'paper-paleography',
    title: 'Multilingual Paleography Recognition Using Vision-Language Priors',
    authors: 'H. Al-Mansoor, K. Novak',
    year: 2026,
    venue: 'CVPR',
    doi: '10.48550/arXiv.2604.08912',
    field: 'Digital Humanities',
    paperType: 'Conference Paper',
    collection: 'Archival OCR',
    tags: ['paleography', 'benchmark'],
    shortSummary:
      'Leverages multilingual vision-language priors to transcribe degraded medieval Latin, Arabic, and Old Norse manuscripts.',
    abstract:
      'Paleographic transcription remains challenging when manuscripts exhibit ink bleed, damaged folios, or idiosyncratic scribal abbreviations. We fine-tune a multilingual vision-language encoder with synthetic abrasion augmentation across Latin, Arabic, and Old Norse archives. Character error rates fall from 14.2% to 6.8% in low-resource script regimes.',
    references: [
      {
        authors: 'Kiessling, B., et al.',
        year: 2019,
        title: 'eScriptorium: An Open Source Platform for Historical Document Analysis.',
        venue: 'ICDAR',
      },
    ],
    totalReferencesCount: 38,
    analysisStatus: 'Analyzed',
    readingStatus: 'Reading',
    saved: true,
    savedAt: 'Dec 18, 2026',
    analysis: {
      summary:
        'Multilingual vision-language pretraining paired with realistic folio-damage augmentation halves character error rates across three historical scripts.',
      problem:
        'Conventional OCR pipelines fail catastrophically on low-resource medieval scripts with scribal ligatures and physical page degradation.',
      methodology:
        'Vision-language transformer adapted with curriculum abrasion augmentation and cross-script token sharing.',
      dataset: 'Cross-Script Manuscript Corpus (18,400 folio lines in Latin, Arabic, Old Norse).',
      mainResults: 'Reduces CER from 14.2% to 6.8% on unseen low-resource manuscripts.',
      limitations:
        'Struggles with heavily annotated marginalia overlapping main text columns.',
      contributions: [
        'Open multilingual paleography benchmark spanning three scripts.',
        'Physically grounded ink-bleed augmentation pipeline.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Multilingual Paleography VLM',
      shortAuthors: 'Al-Mansoor & Novak (2026)',
      objective: 'Improve transcription accuracy on damaged multilingual manuscripts.',
      methodology: 'Vision-language encoder + synthetic abrasion augmentation.',
      dataset: 'Latin, Arabic, & Old Norse Manuscript Folios',
      metrics: 'CER, WER, Layout F1.',
      results: '6.8% CER down from 14.2% baseline.',
      limitations: 'Marginalia overlap degrades line segmentation.',
    },
  },
  {
    id: 'paper-citation-drift',
    title: 'Citation Graph Drift in Cross-Disciplinary Meta-Analyses',
    authors: 'S. Bhattacharya, R. Vance',
    year: 2025,
    venue: 'Journal of Informetrics',
    doi: '10.1093/joc/mqae042',
    field: 'Scientometrics',
    paperType: 'Journal Article',
    collection: 'Causal Cohorts',
    tags: ['benchmark'],
    shortSummary:
      'Tracks how citation meanings shift when empirical claims migrate across computer science, economics, and medical journals.',
    abstract:
      'Cross-disciplinary meta-analyses often aggregate studies that cite foundational papers for contradictory methodological reasons. Using temporal citation-graph embeddings across 1.2 million records, we quantify semantic drift in citation intent over a ten-year window. Nearly 23% of cross-field citations alter or invert the qualifier scope of the original finding.',
    references: [
      {
        authors: 'Cohan, A., et al.',
        year: 2019,
        title: 'Structural Scaffolds for Citation Intent Classification.',
        venue: 'NAACL',
      },
    ],
    totalReferencesCount: 52,
    analysisStatus: 'In Progress',
    readingStatus: 'To Read',
    saved: true,
    savedAt: 'Dec 09, 2026',
    analysis: {
      summary:
        'Longitudinal analysis of 1.2M records showing that almost a quarter of cross-disciplinary citations narrow, broaden, or invert original claim qualifiers.',
      problem:
        'Automated literature reviews assume citation edges represent faithful endorsement without modeling qualifier drift across disciplines.',
      methodology:
        'Temporal citation-graph embeddings combined with audited intent classification across CS, economics, and medicine.',
      dataset: 'OpenAlex cross-disciplinary citation subgraph (1.2M articles, 2015–2024).',
      mainResults: '23% of cross-field citations exhibit measurable scope or qualifier drift.',
      limitations:
        'Automated intent labels retain 8–11% disagreement with domain-expert annotators on nuanced hedges.',
      contributions: [
        'Large-scale empirical measure of cross-disciplinary citation drift.',
        'Diagnostic checklist for meta-analytic synthesis reviews.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Citation Graph Drift',
      shortAuthors: 'Bhattacharya & Vance (2025)',
      objective: 'Measure how claim qualifiers shift across cross-field citations.',
      methodology: 'Temporal citation-graph embeddings + intent classification.',
      dataset: '1.2M OpenAlex Records (2015–2024)',
      metrics: 'Drift Rate, Inter-Annotator Kappa.',
      results: '23% of cross-field citations alter original qualifier scope.',
      limitations: 'Nuanced scholarly hedging yields moderate annotator variance.',
    },
  },
  {
    id: 'paper-reproducibility-econ',
    title: 'Measuring Reproducibility Claims in Empirical Econometrics',
    authors: 'T. Lindholm, P. Rossi',
    year: 2025,
    venue: 'American Economic Review',
    doi: '10.1257/aer.20241098',
    field: 'Econometrics',
    paperType: 'Journal Article',
    collection: 'Causal Cohorts',
    tags: ['benchmark'],
    shortSummary:
      'Audits replication packages from empirical econometrics papers to measure gap between stated robustness and reproduced estimates.',
    abstract:
      'Despite mandatory data-availability policies, independent replication frequently encounters undocumented preprocessing steps or brittle specification choices. We examine 310 replication packages published between 2020 and 2024 and classify computational versus inferential reproducibility. While 84% reproduce baseline point estimates within tolerance, only 59% withstand minor cohort perturbation tests.',
    references: [
      {
        authors: 'Vilhuber, L.',
        year: 2020,
        title: 'Reproducibility and Replicability in Economics.',
        venue: 'Harvard Data Science Review',
      },
    ],
    totalReferencesCount: 33,
    analysisStatus: 'Needs Review',
    readingStatus: 'To Read',
    saved: true,
    savedAt: 'Nov 30, 2026',
    analysis: {
      summary:
        'An audit of 310 econometrics replication packages finds high baseline computational reproducibility (84%) but weaker stability under cohort perturbations (59%).',
      problem:
        'Published replication badges verify code execution without guaranteeing robustness to modest longitudinal sample revisions.',
      methodology:
        'Structured computational audit plus automated specification-curve and cohort perturbation sensitivity runs.',
      dataset: '310 AER and QJE replication archives (2020–2024).',
      mainResults: '84% baseline reproduction; 59% stability under minor cohort perturbations.',
      limitations:
        'Excludes proprietary administrative microdata archives requiring restricted-access terminals.',
      contributions: [
        'Distinction between computational and inferential reproducibility rates.',
        'Open audit protocol for longitudinal cohort studies.',
      ],
    },
    comparisonProfile: {
      shortTitle: 'Reproducibility in Econometrics',
      shortAuthors: 'Lindholm & Rossi (2025)',
      objective: 'Audit computational vs inferential reproducibility in econometrics.',
      methodology: 'Replication execution audit + cohort perturbation tests.',
      dataset: '310 Replication Archives (2020–2024)',
      metrics: 'Exact Reproduction Rate, Perturbation Stability.',
      results: '84% computational reproduction; 59% perturbation stability.',
      limitations: 'Restricted proprietary datasets excluded from audit.',
    },
  },
];

export const INITIAL_COMPARISON_SYNTHESIS: ComparisonSynthesis = {
  similarities:
    'All three studies quantify epistemic uncertainty in clinical language models, evaluate abstention or coverage under distribution shift, and target safer clinician-in-the-loop deployment.',
  differences:
    'Okafor & Lindqvist (2026) use semantic entropy thresholding, Vance et al. (2025) benchmark deep ensembles across hospitals, while Haddad & Takahashi (2024) apply split conformal prediction bounds.',
  synthesisSummary:
    'Semantic entropy leads in selective triage accuracy (94.8%) with a single model, whereas deep ensembles provide stronger resilience under cross-hospital shift; combining conformal bounds with semantic clustering offers the clearest path forward.',
};

export const INITIAL_REPORTS: ResearchReport[] = [
  {
    id: 'report-epistemic-2026',
    topic: 'Epistemic Uncertainty in Clinical Language Models',
    title:
      'Epistemic Uncertainty in Clinical Language Models: A Comparative Literature Report',
    paperIds: [
      'paper-selective-triage',
      'paper-cohort-shift',
      'paper-conformal-radiology',
    ],
    introduction:
      'Overconfident predictions in clinical decision support pose direct patient safety risks, motivating uncertainty-aware language models that know when to defer to clinicians. Recent calibration, ensemble, and conformal methods enable reliable abstention across triage and diagnostic reporting workflows.',
    overview:
      'This report synthesizes three peer-reviewed studies: Okafor & Lindqvist (2026) on semantic entropy selective prediction, Vance, Chen & Patel (2025) on multi-hospital cohort shift ensembles, and Haddad & Takahashi (2024) on conformal prediction bounds for radiology reporting.',
    methodologyComparison:
      'Semantic entropy clustering detects meaning-level disagreement in a single model, whereas deep ensembles capture parameter uncertainty across hospital sites. Conformal prediction adds finite-sample coverage guarantees on top of calibrated beam-search outputs.',
    keyFindings:
      'Semantic entropy achieves 94.8% selective accuracy on MIMIC-IV and MedQA-Clin at 18% abstention, while deep ensembles reduce cross-hospital calibration error by 38%. Conformal reporting maintains 95.2% empirical coverage on MIMIC-CXR.',
    challenges:
      'Key gaps include multi-pass inference latency in semantic entropy, 5× memory overhead in clinical ensembles, and exchangeability violations when hospital populations shift abruptly.',
    futureDirections:
      'Promising next steps include distilling ensemble uncertainty into single-pass probes, non-exchangeable conformal calibration for temporal EHR drift, and multilingual clinical benchmarks.',
    savedAt: 'Dec 29, 2026',
  },
];

export const INITIAL_COLLECTIONS = [
  'Clinical Transformers',
  'Archival OCR',
  'Causal Cohorts',
];

export const AVAILABLE_DISCIPLINES = [
  'Computer Science & AI',
  'Medical Informatics',
  'Computational Linguistics',
  'Bioethics',
  'Digital Humanities',
  'Econometrics',
];

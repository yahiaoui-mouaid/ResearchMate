import {
  ComparisonSynthesis,
  Paper,
  ResearchProject,
  ResearchReport,
  UserProfile,
} from '../types';

export const RESEARCHMATE_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrAFg95QgjfZ0Kjbz3n8loeFDCUImHWrbiHFtSpF9awh4QUIzdpi_JbOqE7OFVWrAKHrDvyFgoVixbssDGPCt_iehxV_wtl_ZAACrV9r7ma79hRxgpwLabVtIJUTDc7fkEumb6oVGbrR13M5uUG6jLIHJOZJ7ZE418R14BKXsNLi7llZYx_eTZ5spVoMLm1MyXXIie_Sm614jn1wfb-M13OFtgno1kv1U5QYbAF7oMt2wNQCPmypGLl6cNU';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '',
  initials: '',
  institution: '',
  sidebarSubtitle: '',
  email: '',
  orcid: '',
  citationStyle: 'APA 7th Edition',
  readingSurface: 'parchment',
  notifyAnalysisComplete: true,
  notifyWeeklyDigest: false,
  twoFactorEnabled: false,
};

export const EMPTY_PROJECT: ResearchProject = {
  id: 'proj-default',
  title: '',
  questions: '',
  keywords: [],
  yearFrom: 2021,
  yearTo: 2026,
  accessFilter: 'Peer-reviewed & Preprints',
  disciplines: [],
  dateLabel: 'Today',
  status: 'Literature Review',
  paperCount: 0,
  archived: false,
};

export const INITIAL_PROJECTS: ResearchProject[] = [];

export const INITIAL_PAPERS: Paper[] = [];

export const INITIAL_COMPARISON_SYNTHESIS: ComparisonSynthesis = {
  similarities: '',
  differences: '',
  synthesisSummary: '',
};

export const INITIAL_REPORTS: ResearchReport[] = [];

export const INITIAL_COLLECTIONS = ['General Reading List'];

export const AVAILABLE_DISCIPLINES = [
  'Computer Science & AI',
  'Medical Informatics',
  'Computational Linguistics',
  'Bioethics',
  'Digital Humanities',
  'Biostatistics',
  'Machine Learning',
  'Healthcare',
  'Robotics',
];

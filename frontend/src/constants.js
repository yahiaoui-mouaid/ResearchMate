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

export const DEFAULT_COLLECTIONS = ['General Reading List'];

export const EMPTY_USER_PROFILE = {
  id: null,
  first_name: '',
  last_name: '',
  name: '',
  initials: '',
  institution: '',
  email: '',
  role: null,
  is_active: false,
  date_joined: null,
  isAuthenticated: false,
  defaultCitationStyle: 'APA 7',
  defaultExportFormat: 'PDF (Scholarly)',
  autoSaveDrafts: true,
};

export const EMPTY_INQUIRY = {
  topic: '',
  questions: '',
  keywords: [],
  yearFrom: 2021,
  yearTo: 2026,
  accessFilter: 'Peer-reviewed & Preprints',
  disciplines: [],
};

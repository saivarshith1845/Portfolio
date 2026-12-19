/**
 * Everything the site says about Sai. The source for all of it is
 * the single record of what is true: if a fact cannot be backed up, it does not belong here.
 */

export const person = {
  name: 'Sai Varshith',
  role: 'B.Tech CSE student and developer',
  place: 'Hyderabad, India',
  email: 'tannerusaivarshith55@gmail.com',
  github: 'https://github.com/saivarshith1845',
  linkedin: 'https://www.linkedin.com/in/sai-varshith-5282413b5',
};

export const sections = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'contact', label: 'Contact' },
] as const;

export type SectionId = (typeof sections)[number]['id'];

export const skills = [
  { name: 'C', group: 'Programming', text: 'Low-level memory control, structured programming, and algorithmic problem solving.' },
  { name: 'Python', group: 'Programming', text: 'Data workflows, applied AI experimentation, scripting, and rapid backend prototyping.' },
  { name: 'Java', group: 'Programming', text: 'Object-oriented architecture, modular design, and core software engineering patterns.' },
  { name: 'SQL', group: 'Data', text: 'Relational schema modeling, structured querying, and analytical data management.' },
  { name: 'JavaScript', group: 'Programming', text: 'Interactive browser interfaces, asynchronous web logic, and modern frontend craft.' },
  { name: 'Data Structures', group: 'CS fundamentals', text: 'Foundational trees, graphs, sorting, hashing, and complexity-aware computation.' },
] as const;

export interface Project {
  id: string;
  name: string;
  kind: string;
  status: string;
  summary: string;
  detail: string;
  features: string[];
  builtWith: string[];
  note?: string;
  /** Its kite, for the illustrated version of the page. */
  kite: string;
  shot?: { src: string; alt: string };
  links: { label: string; href: string }[];
}

export const projects: Project[] = [
  {
    id: 'studyflow',
    name: 'StudyFlow',
    kind: 'AI and student productivity',
    status: 'In active development',
    summary: 'Turns exam preparation into a personalized daily workflow.',
    detail:
      'StudyFlow is an AI-powered student productivity platform that transforms exam preparation into a personalized daily workflow with intelligent planning, progress analytics, quizzes, study notes, and an AI learning assistant.',
    features: ['Personalized daily study workflow', 'Adaptive quizzes and smart notes', 'Integrated AI learning assistant', 'Progress analytics'],
    builtWith: ['React', 'Vite', 'Supabase', 'Express', 'Gemini', 'Groq'],
    kite: '/images/projects/studyflow-kite.webp',
    links: [{ label: 'GitHub profile', href: 'https://github.com/saivarshith1845' }],
  },
  {
    id: 'time-pilot-aid',
    name: 'Time Pilot Aid',
    kind: 'Emergency assistance',
    status: 'Prototype ready',
    summary: 'Clear first steps when every minute matters.',
    detail:
      'An emergency assistance platform built for rapid response. It pairs clear, immediate first-aid guidance with a map of nearby hospitals.',
    features: ['Immediate emergency guidance', 'Step-by-step first-aid guides', 'Nearby hospitals on a map', 'Emergency profile with blood group'],
    builtWith: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Google Maps'],
    note: 'Built as a team project.',
    kite: '/images/projects/time-pilot-aid-kite.webp',
    links: [
      { label: 'Open the live site', href: 'https://time-pilot-aid.vercel.app' },
      { label: 'View the code', href: 'https://github.com/saivarshith1845/TIME-PILOT-AID' },
    ],
  },
  {
    id: 'averra',
    name: 'Averra',
    kind: 'Travel planning',
    status: 'Live',
    summary: 'Pick a place and dates, and get a plan for each day.',
    detail:
      'Averra is a travel planner. Pick a place and dates, get a plan for each day, then edit, share or print it. Its catalog covers 27 destinations, with every place checked against a second source.',
    features: ['Day-by-day trip plans', 'Optional AI ideas', 'Trips you can edit, share and print', 'Places confirmed by a second source'],
    builtWith: ['React', 'Vite', 'Supabase', 'Gemini'],
    kite: '/images/projects/averra-kite.webp',
    shot: { src: '/images/projects/averra.webp', alt: 'Averra home page: a world map with a route drawn from Marrakech to Santorini' },
    links: [
      { label: 'Open the live site', href: 'https://averra-travelos.vercel.app' },
      { label: 'View the code', href: 'https://github.com/saivarshith1845/Averra-TravelOS' },
    ],
  },
];

export const finathon = {
  name: 'Finathon',
  result: '3rd place',
  hours: 36,
  text: 'A finance-focused hackathon with more than 150 participants. The challenge: an AI-powered bank transaction intelligence solution for Indian SMEs.',
  scope: [
    'Transaction categorization',
    'Matching against known financial records',
    'Review workflows',
    'Fraud alerts for changed beneficiary accounts',
    'Voice-based financial queries',
    'UPI, NEFT, RTGS and IMPS',
  ],
};

export const milestones = [
  { name: 'Smart India Hackathon', when: '2026', text: 'Selected in the college-level internal round.' },
  { name: 'Ignitia', when: '2026', text: 'Joined the challenge to build a website-based solution around a given real-world problem.' },
  { name: 'Zignasa', when: '2025', text: 'Picked a problem statement and turned the idea into a working website during the hackathon.' },
];

export const certificates = [
  { name: 'Python Essentials 2', by: 'Cisco Networking Academy', when: 'April 2026' },
  { name: 'C Essentials 2', by: 'MLRIT and Cisco Networking Academy', when: 'December 2025' },
];

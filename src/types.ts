export type NavScreen = 'home' | 'about' | 'skills' | 'projects' | 'journey' | 'contact';

export interface Project {
  id: string;
  number: string;
  badge: string;
  category: 'ai' | 'systems';
  title: string;
  headline: string;
  description: string;
  fullDescription?: string;
  tags: string[];
  metrics?: string[];
  githubUrl?: string;
  liveUrl?: string;
  /** Optional path to an authentic screenshot, e.g. '/projects/studyflow/preview.png' */
  imageUrl?: string;
  /** Optional list of authentic screenshots under /public/projects/<slug>/ */
  screenshots?: string[];
  systemStatus?: string;
  categoryLabel?: string;
}

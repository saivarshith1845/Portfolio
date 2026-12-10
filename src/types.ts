export type NavSection = 'home' | 'about' | 'skills' | 'projects' | 'journey' | 'contact';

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
  imageUrl?: string;
  systemStatus?: string;
  categoryLabel?: string;
}

import { Project } from '../types';

/**
 * Add authentic application screenshots by placing images in
 * `/public/projects/<project-id>/` and setting `imageUrl` (or `screenshots`).
 */
export const PROJECTS: Project[] = [
  {
    id: 'studyflow',
    number: '01 // FEATURED WORK',
    badge: 'AI & PRODUCTIVITY',
    category: 'ai',
    title: 'STUDYFLOW',
    headline: 'STUDYFLOW',
    description:
      'StudyFlow is an AI-powered student productivity platform that transforms exam preparation into a personalized daily workflow with intelligent planning, progress analytics, quizzes, study notes, and an AI learning assistant.',
    fullDescription:
      'StudyFlow is an AI-powered student productivity platform that transforms exam preparation into a personalized daily workflow. Built with intelligent study scheduling, progress analytics, adaptive quizzes, structured study notes, and an integrated AI learning assistant.',
    tags: ['AI', 'Student Productivity', 'Web Application', 'Analytics'],
    metrics: [
      'Personalized daily study workflow',
      'Adaptive quizzes & smart notes',
      'Integrated AI learning assistant',
    ],
    systemStatus: 'ACTIVE DEVELOPMENT',
    categoryLabel: 'AI & Productivity',
    githubUrl: 'https://github.com/saivarshith1845',
  },
  {
    id: 'time-pilot',
    number: '02 // FEATURED WORK',
    badge: 'EMERGENCY SYSTEM',
    category: 'systems',
    title: 'TIME PILOT AID',
    headline: 'TIME PILOT AID',
    description:
      'Emergency assistance platform focused on immediate guidance and nearby blood donor discovery.',
    fullDescription:
      'Time Pilot Aid is an emergency assistance platform designed for rapid response — pairing clear, immediate emergency guidance with streamlined nearby blood donor discovery when every minute matters.',
    tags: ['Emergency Assistance', 'Web Application', 'Blood Donor Discovery'],
    metrics: [
      'Immediate emergency guidance flow',
      'Nearby blood donor discovery',
      'Clean high-contrast response UI',
    ],
    systemStatus: 'PROTOTYPE READY',
    categoryLabel: 'Emergency Systems',
    githubUrl: 'https://github.com/saivarshith1845',
  },
];

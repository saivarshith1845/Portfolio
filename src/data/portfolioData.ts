import { Project, TimelineItem, Specialization } from '../types';

export const PORTRAIT_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBVLwi_1qxHC75dk63vycJkuaGL0ol4-jhJqg00asCfVDTTD5LDNTao0jUjXdNiSf3ZrUq_qerR8_c7PfsH_kFiJL6s3XoG5QeV3t3mc3U5Oc4vUW4XhCghTA7tnC2YRPTsHlfwgsF1QIwipYEsQGJvUE9smo9w-xrHMw_zZS8omDzG-68RMFYsUmtKMq4DpbEm3Z4vXrSsxl2vCrC5lJ3R-akfFbtNM8Z8NCj__18zu1eAElXI5Y9e';

export const AI_PROJECT_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBXmKPtfhD-GE77RLAqJ-m7R99gHgkrmq9qsq1z9kL_Nqz2WEP1mC3jtOytS8kVHOZdaPEk87Y_d3WO6cO7Ey8gOf1Aw2GZeTT6sUHOmIf9zydv_XI3BJJWSqhi4keWmUJsjWfhRveBCVWEVWACfRkjxx9RYG-4Pl-ZUzqiEUmZwZQl9owe14QTuF6voW29azadMDgBFQ-f4yDumqp_DNNzXCi4B8CPAA6SIyODGzqI-dLLJxR20j-O';

export const PROJECTS: Project[] = [
  {
    id: 'finathon',
    number: 'FEATURED // HACKATHON WINNER',
    badge: '3RD PLACE WINNER',
    category: 'ai',
    title: 'AI-Powered Bank Transaction Intelligence for Indian SMEs',
    headline: 'FINATHON // 3RD PLACE WINNER',
    description:
      'Secured 3rd place in Finathon, a 36-hour finance-focused hackathon with over 150 participants. An AI-focused fintech prototype exploring automated transaction categorization, intelligent financial-record matching, fraud alerts, and voice-based financial queries.',
    fullDescription:
      'Secured 3rd place in Finathon, a 36-hour finance-focused hackathon with over 150 participants. Worked on an AI-powered bank transaction intelligence solution designed to help Indian SMEs automate transaction categorization, streamline financial workflows, and identify potentially fraudulent payments. Technical focus: AI-assisted classification, financial automation, transaction matching, and fraud detection. Explores problem statement capabilities including bank transaction categorization, intelligent record matching, review workflows, fraud alerts for recently changed beneficiary accounts, voice queries, and Indian payment rails (UPI, NEFT, RTGS, IMPS).',
    tags: ['FinTech', 'AI', 'Financial Automation', 'UPI / NEFT / RTGS', 'Fraud Detection'],
    metrics: ['3rd Place Winner', '150+ Participants', '36-Hour Hackathon'],
    categoryLabel: 'FinTech Intelligence',
  },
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
    metrics: ['Personalized daily study workflow', 'Adaptive quizzes & smart notes', 'Integrated AI learning assistant'],
    imageUrl: '/studyflow_mockup.jpg',
    systemStatus: 'STATUS: ACTIVE DEVELOPMENT',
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
    metrics: ['Immediate emergency guidance flow', 'Nearby blood donor discovery', 'Clean high-contrast response UI'],
    imageUrl: '/timepilot_mockup.jpg',
    systemStatus: 'STATUS: PROTOTYPE READY',
    categoryLabel: 'Emergency Systems',
    githubUrl: 'https://github.com/saivarshith1845',
  },
  {
    id: 'neural-kernel',
    number: '03 // KERNEL LAB',
    badge: 'RESEARCH EXPERIMENT',
    category: 'ai',
    title: 'NEURAL KERNEL SANDBOX',
    headline: 'NEURAL KERNEL SANDBOX',
    description:
      'Low-level tensor computation notebook and visualization framework built to inspect hidden state activation vectors in small transformer models.',
    fullDescription:
      'Low-level tensor computation playground designed to experiment with weight matrix sparsity and custom activation functions without heavy framework overhead.',
    tags: ['Python', 'PyTorch', 'NumPy'],
    metrics: ['12x faster matrix prototyping', 'Custom CUDA bindings test'],
    categoryLabel: 'Deep Learning',
    githubUrl: 'https://github.com',
  },
  {
    id: 'neural-visualizer',
    number: '01 / 03',
    badge: 'FEATURED PROJECT',
    category: 'ai',
    title: 'Neural Architecture Visualizer',
    headline: 'Neural Architecture Visualizer',
    description:
      'An interactive web tool designed to parse deep learning layers in real-time, built with PyTorch and high-performance WebGL rendering.',
    fullDescription:
      'An interactive WebGL-accelerated visualization engine that renders multi-head attention weights, tensor manifolds, and layer activations directly in browser frames with 60fps precision.',
    tags: ['PyTorch', 'WebGL', 'Python'],
    metrics: ['60 FPS WebGL Rendering', 'Realtime attention maps', 'PyTorch ONNX export'],
    categoryLabel: 'AI & WebGL',
    githubUrl: 'https://github.com',
  },
];

export const TIMELINE_ITEMS: TimelineItem[] = [
  {
    id: 'step-finathon',
    step: 'Featured Achievement',
    label: 'Hackathon Winner',
    title: 'FINATHON — 3rd Place Winner',
    description:
      'Secured 3rd place in Finathon, a 36-hour finance-focused hackathon with over 150 participants. Developed an AI-powered bank transaction intelligence solution for Indian SMEs.',
    status: '3rd Place Winner',
    statusType: 'milestone',
  },
  {
    id: 'step-sih',
    step: 'Innovation Challenge',
    label: 'College-Level Round',
    title: 'SMART INDIA HACKATHON (SIH) 2026',
    description:
      'Participated in Smart India Hackathon 2026 and was selected in the college-level internal round.',
    status: 'Selected in College-Level Internal Round',
    statusType: 'milestone',
  },
  {
    id: 'step-3',
    step: 'Innovation Showcase',
    label: 'Innovation Showcase',
    title: 'ZIGNASA 2025',
    description:
      'Selected a problem statement and turned the idea into a working website during the hackathon.',
    status: 'Milestone',
    statusType: 'milestone',
  },
  {
    id: 'step-4',
    step: 'Competitive Edge',
    label: 'Competitive Edge',
    title: 'IGNITIA 2026',
    description:
      'Joined the challenge to build a website-based solution around a given real-world problem statement.',
    status: 'Upcoming / Active',
    statusType: 'upcoming',
  },
  {
    id: 'step-1',
    step: '01 — Foundation',
    label: 'Foundation',
    title: 'Sri Chaitanya',
    description:
      'Intensive foundational academics emphasizing analytical rigor, mathematics, and core computational principles.',
    status: 'Completed',
    statusType: 'completed',
  },
  {
    id: 'step-2',
    step: '02 — Engineering',
    label: 'Engineering',
    title: 'MLRIT — B.Tech CSE (Data Science)',
    description:
      'Specialized curriculum focusing on machine learning algorithms, big data architectures, neural networks, and scalable software systems.',
    status: 'Ongoing',
    statusType: 'ongoing',
  },
  {
    id: 'step-5',
    step: 'Present Horizon',
    label: 'Present Horizon',
    title: 'AI Student Platform',
    description:
      'Architecting a centralized, intelligent ecosystem empowering students with real-time analytics, automated study engines, and collaborative tooling.',
    status: 'Current Focus',
    statusType: 'current',
  },
];

export const SPECIALIZATIONS: Specialization[] = [
  {
    title: 'Web Applications',
    description:
      'Building blazing-fast, responsive web interfaces backed by robust serverless architectures and high-performance APIs.',
    icon: 'web',
    tags: ['React / Next.js', 'Tailwind CSS', 'Node.js'],
  },
  {
    title: 'Artificial Intelligence',
    description:
      'Deploying machine learning pipelines, fine-tuning LLMs, and crafting autonomous reasoning loops for real-world automation.',
    icon: 'psychology',
    tags: ['PyTorch', 'Scikit-Learn', 'LangChain'],
  },
  {
    title: 'Data + Software',
    description:
      'Bridging raw data extraction with clean software engineering patterns to build maintainable, high-throughput analytical systems.',
    icon: 'terminal',
    tags: ['Python / SQL', 'Docker', 'Git CI/CD'],
  },
];

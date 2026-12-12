import React, { useEffect } from 'react';
import { X, Code2, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Project } from '../types';
import { PROJECTS } from '../data/portfolioData';

interface ProjectModalProps {
  project: Project | null;
  onSelectProject?: (project: Project) => void;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  onSelectProject,
  onClose,
}) => {
  const currentIndex = project ? PROJECTS.findIndex((p) => p.id === project.id) : -1;
  const hasMultiple = PROJECTS.length > 1 && currentIndex !== -1 && Boolean(onSelectProject);

  const goPrev = () => {
    if (!hasMultiple || !onSelectProject) return;
    const prevIdx = (currentIndex - 1 + PROJECTS.length) % PROJECTS.length;
    onSelectProject(PROJECTS[prevIdx]);
  };

  const goNext = () => {
    if (!hasMultiple || !onSelectProject) return;
    const nextIdx = (currentIndex + 1) % PROJECTS.length;
    onSelectProject(PROJECTS[nextIdx]);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    if (project) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, currentIndex]);

  if (!project) return null;

  const hasLiveUrl = Boolean(project.liveUrl && project.liveUrl !== '#');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      data-lenis-prevent
      className="fixed inset-0 bg-[#080808]/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#111111] border border-[#262626] max-w-2xl w-full p-6 sm:p-8 relative my-8 text-[#F5F5F5] animate-panel-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close project modal"
          className="absolute top-4 right-4 text-[#999999] hover:text-[#CCFF00] transition-colors p-2 border border-transparent hover:border-[#262626] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Metadata */}
        <div className="flex flex-wrap items-center gap-3 mb-4 pr-10">
          <span className="inline-block px-2.5 py-1 bg-[#CCFF00] text-[#080808] font-mono font-bold text-[10px] tracking-[0.2em] uppercase">
            {project.badge}
          </span>
          <span className="text-[11px] font-mono text-[#999999] tracking-[0.2em] uppercase">
            {project.number}
          </span>
        </div>

        {/* Title */}
        <h3 className="font-syne text-2xl sm:text-4xl text-[#F5F5F5] font-extrabold mb-5 tracking-tight uppercase">
          {project.title}
        </h3>

        {/* Authentic Application Screenshot(s) if available */}
        {(project.imageUrl || (project.screenshots && project.screenshots.length > 0)) && (
          <div className="mb-6 space-y-3">
            {project.imageUrl && (
              <div className="relative overflow-hidden border border-[#262626] bg-[#080808]">
                <img
                  src={project.imageUrl}
                  alt={`${project.title} screenshot`}
                  className="w-full h-52 sm:h-64 object-cover object-center"
                />
                {project.systemStatus && (
                  <div className="absolute top-3 left-3 bg-[#080808]/95 px-3 py-1 border border-[#262626] text-[10px] font-mono text-[#CCFF00] tracking-widest flex items-center gap-2 uppercase">
                    <span className="w-1.5 h-1.5 bg-[#CCFF00]" />
                    {project.systemStatus}
                  </div>
                )}
              </div>
            )}
            {project.screenshots && project.screenshots.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {project.screenshots.map((src, i) => (
                  <div key={src} className="overflow-hidden border border-[#262626] bg-[#080808]">
                    <img
                      src={src}
                      alt={`${project.title} screenshot ${i + 1}`}
                      className="w-full h-40 object-cover object-center"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Description */}
        <p className="font-sans text-sm sm:text-base text-[#F5F5F5]/85 mb-6 leading-relaxed">
          {project.fullDescription || project.description}
        </p>

        {/* Key Metrics / Highlights */}
        {project.metrics && project.metrics.length > 0 && (
          <div className="mb-6 bg-[#080808] p-4 border border-[#262626]">
            <h4 className="text-[10px] font-mono text-[#CCFF00] tracking-[0.22em] uppercase mb-3">
              KEY HIGHLIGHTS
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-sans text-[#F5F5F5]">
              {project.metrics.map((metric, idx) => (
                <li key={idx} className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 bg-[#CCFF00] shrink-0" />
                  <span>{metric}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tech Stack */}
        <div className="mb-8">
          <h4 className="text-[10px] font-mono text-[#999999] tracking-[0.22em] uppercase mb-3">
            STACK &amp; FOCUS
          </h4>
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1.5 bg-[#080808] text-[#F5F5F5] border border-[#262626] text-[11px] font-mono tracking-wider uppercase"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Footer Actions + Prev/Next Case Study Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#262626]">
          {hasMultiple ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous project"
                className="p-2 border border-[#262626] hover:border-[#CCFF00] text-[#999999] hover:text-[#CCFF00] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-[10px] text-[#999999] tracking-[0.2em] px-1">
                0{currentIndex + 1} / 0{PROJECTS.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next project"
                className="p-2 border border-[#262626] hover:border-[#CCFF00] text-[#999999] hover:text-[#CCFF00] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-mono text-[#999999] hover:text-[#F5F5F5] transition-colors uppercase cursor-pointer"
            >
              Close
            </button>
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 border border-[#262626] hover:border-[#CCFF00] text-xs font-syne font-bold text-[#F5F5F5] hover:text-[#CCFF00] transition-colors flex items-center gap-2 uppercase"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>GitHub</span>
              </a>
            )}
            {hasLiveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#F5F5F5] text-[#080808] font-syne text-xs font-extrabold tracking-wider transition-colors flex items-center gap-1.5 uppercase"
              >
                <span>Open Live</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

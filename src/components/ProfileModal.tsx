import React, { useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContactClick: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, onContactClick }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sai Varshith profile"
      data-lenis-prevent
      className="fixed inset-0 bg-[#080808]/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#111111] border border-[#262626] max-w-lg w-full p-6 sm:p-8 relative text-[#F5F5F5] animate-panel-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close profile card"
          className="absolute top-4 right-4 text-[#999999] hover:text-[#CCFF00] transition-colors p-2 border border-transparent hover:border-[#262626] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-[#262626]">
          <img
            src="/images/sai-varshith.jpg"
            alt="Sai Varshith"
            className="w-16 h-16 object-cover object-top border border-[#CCFF00]"
          />
          <div>
            <span className="text-[10px] font-mono text-[#CCFF00] tracking-[0.22em] block mb-1 uppercase">
              DATA SCIENCE &amp; CSE BUILDER
            </span>
            <h3 className="font-syne text-2xl text-[#F5F5F5] font-extrabold tracking-tight uppercase">
              Sai Varshith
            </h3>
            <p className="text-xs text-[#999999] font-sans mt-0.5">
              MLRIT Hyderabad, India • 2nd Year B.Tech
            </p>
          </div>
        </div>

        <div className="space-y-4 text-sm text-[#F5F5F5]/90 mb-6 leading-relaxed font-sans">
          <p className="text-[#999999]">
            B.Tech CSE (Data Science) student interested in building web applications and interactive
            digital experiences, combining clean design with thoughtful engineering details.
          </p>

          <div className="bg-[#080808] border border-[#262626] divide-y divide-[#262626] text-xs font-mono">
            <div className="flex justify-between p-3">
              <span className="text-[#999999] uppercase">Current Focus</span>
              <span className="text-[#CCFF00] font-semibold">StudyFlow / AI Platform</span>
            </div>
            <div className="flex justify-between p-3">
              <span className="text-[#999999] uppercase">Availability</span>
              <span className="text-[#F5F5F5]">Open for Collaborations</span>
            </div>
            <div className="flex justify-between p-3">
              <span className="text-[#999999] uppercase">Location</span>
              <span className="text-[#F5F5F5]">Hyderabad, India</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#262626]">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-mono text-[#999999] hover:text-[#F5F5F5] transition-colors uppercase cursor-pointer"
          >
            Dismiss
          </button>
          <button
            onClick={() => {
              onClose();
              onContactClick();
            }}
            className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#F5F5F5] text-[#080808] font-syne text-xs font-extrabold tracking-wider transition-colors uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Send Inquiry</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

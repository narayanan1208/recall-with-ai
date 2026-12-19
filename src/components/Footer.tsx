import { Brain } from 'lucide-react';
import type { AppView } from '../types/quiz';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
      <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => onNavigate('home', 'top')}
          className="inline-flex items-center gap-gutter-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-full px-1"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-primary text-light-on-primary">
            <Brain className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-headline text-title-md text-light-on-surface">RecallAI</span>
        </button>

        <div className="flex flex-wrap items-center gap-gutter-lg">
          <button
            type="button"
            onClick={() => onNavigate('home', 'how-it-works')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'quiz-studio')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Live Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'explanations')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Answer Review
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Saved &amp; History
          </button>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            © 2026 RecallAI
          </span>
        </div>
      </div>
    </footer>
  );
}

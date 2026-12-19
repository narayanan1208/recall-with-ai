import { useState } from 'react';
import { Brain, Menu, X } from 'lucide-react';
import type { AppView } from '../types/quiz';

interface NavbarProps {
  activeView: AppView;
  historyCount: number;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Navbar({ activeView, historyCount, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-6xl mx-auto px-page-margin h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleNav('home', 'top')}
          className="inline-flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-full px-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary shrink-0">
            <Brain className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="font-headline text-title-lg text-light-on-surface">RecallAI</span>
        </button>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          <button
            type="button"
            onClick={() => handleNav('home', 'how-it-works')}
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm px-1"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => handleNav('create')}
            className={`font-label text-label-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm px-1 ${
              activeView === 'create'
                ? 'text-light-primary underline underline-offset-8 decoration-2'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Create Quiz
          </button>
          <button
            type="button"
            onClick={() => handleNav('history')}
            className={`font-label text-label-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm px-1 ${
              activeView === 'history'
                ? 'text-light-primary underline underline-offset-8 decoration-2'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Saved &amp; History
            {historyCount > 0 ? (
              <span className="ml-1.5 font-mono text-label-sm tabular-nums text-light-on-surface-variant">
                ({historyCount})
              </span>
            ) : null}
          </button>
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => handleNav('create')}
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg transition-colors hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create a Quiz
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-light-outline-variant bg-light-surface px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleNav('home', 'how-it-works')}
            className="text-left py-2.5 px-3 rounded-md font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => handleNav('create')}
            className={`text-left py-2.5 px-3 rounded-md font-label text-label-lg cursor-pointer ${
              activeView === 'create'
                ? 'bg-light-surface-variant text-light-primary'
                : 'text-light-on-surface hover:bg-light-surface-container-low'
            }`}
          >
            Create Quiz
          </button>
          <button
            type="button"
            onClick={() => handleNav('history')}
            className={`text-left py-2.5 px-3 rounded-md font-label text-label-lg cursor-pointer ${
              activeView === 'history'
                ? 'bg-light-surface-variant text-light-primary'
                : 'text-light-on-surface hover:bg-light-surface-container-low'
            }`}
          >
            Saved &amp; History{historyCount > 0 ? ` (${historyCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => handleNav('create')}
            className="mt-1 inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-5 py-3 font-label text-label-lg hover:bg-light-primary-container cursor-pointer"
          >
            Create a Quiz
          </button>
        </div>
      )}
    </header>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreateQuizView } from './components/CreateQuizView';
import { Footer } from './components/Footer';
import { HistoryView } from './components/HistoryView';
import { LandingView } from './components/LandingView';
import { Navbar } from './components/Navbar';
import {
  clearAllHistory,
  loadAttemptHistory,
  loadSavedQuizzes,
  recordAttempt,
  removeAttempt,
  removeSavedQuiz,
  saveQuizToLibrary,
} from './lib/storage';
import type {
  AppView,
  GeneratedQuiz,
  QuizAttempt,
  SavedQuiz,
  StudioLaunchConfig,
} from './types/quiz';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [history, setHistory] = useState<QuizAttempt[]>(() => loadAttemptHistory());
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuiz[]>(() => loadSavedQuizzes());
  const [launchConfig, setLaunchConfig] = useState<StudioLaunchConfig | null>(null);

  const savedQuizIds = useMemo(
    () => new Set(savedQuizzes.map((q) => q.id)),
    [savedQuizzes],
  );

  // Smooth scroll helper after navigating back to home sections
  const scrollToSection = useCallback((sectionId?: string) => {
    if (!sectionId || sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavigate = useCallback(
    (view: AppView, sectionId?: string) => {
      if (view === activeView) {
        scrollToSection(sectionId);
        return;
      }
      setActiveView(view);
      if (view === 'home' && sectionId && sectionId !== 'top') {
        window.setTimeout(() => scrollToSection(sectionId), 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activeView, scrollToSection],
  );

  const handleSelectSampleTopic = useCallback((topic: string) => {
    setLaunchConfig({
      mode: 'topic',
      topic,
      nonce: Date.now(),
    });
  }, []);

  const handleAttemptComplete = useCallback((attempt: QuizAttempt) => {
    const result = recordAttempt(attempt);
    setHistory(result.history);
    setSavedQuizzes(result.saved);
  }, []);

  const handleSaveQuiz = useCallback((quiz: GeneratedQuiz, scorePercent?: number) => {
    setSavedQuizzes(saveQuizToLibrary(quiz, scorePercent));
  }, []);

  const handleRemoveSavedQuiz = useCallback((quizId: string) => {
    setSavedQuizzes(removeSavedQuiz(quizId));
  }, []);

  const handleDeleteAttempt = useCallback((attemptId: string) => {
    setHistory(removeAttempt(attemptId));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory(clearAllHistory());
  }, []);

  const handleRetakeQuiz = useCallback((quiz: GeneratedQuiz) => {
    setActiveView('create');
    setLaunchConfig({
      mode: quiz.sourceType,
      quizToStart: quiz,
      nonce: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Keep local state in sync if another tab modifies storage
  useEffect(() => {
    const onStorage = () => {
      setHistory(loadAttemptHistory());
      setSavedQuizzes(loadSavedQuizzes());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar
        activeView={activeView}
        historyCount={history.length}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <LandingView
            launchConfig={launchConfig}
            savedQuizIds={savedQuizIds}
            onSelectSampleTopic={handleSelectSampleTopic}
            onAttemptComplete={handleAttemptComplete}
            onSaveQuiz={handleSaveQuiz}
            onRemoveSavedQuiz={handleRemoveSavedQuiz}
            onScrollToStudio={() => scrollToSection('quiz-studio')}
          />
        )}

        {activeView === 'create' && (
          <CreateQuizView
            launchConfig={launchConfig}
            savedQuizIds={savedQuizIds}
            onAttemptComplete={handleAttemptComplete}
            onSaveQuiz={handleSaveQuiz}
            onRemoveSavedQuiz={handleRemoveSavedQuiz}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            history={history}
            savedQuizzes={savedQuizzes}
            onRetakeQuiz={handleRetakeQuiz}
            onDeleteAttempt={handleDeleteAttempt}
            onDeleteSaved={handleRemoveSavedQuiz}
            onClearHistory={handleClearHistory}
            onGoCreate={() => handleNavigate('create')}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

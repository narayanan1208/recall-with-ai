import { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Play,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatRelativeDate, formatTime } from '../lib/sampleBank';
import type { GeneratedQuiz, QuizAttempt, SavedQuiz } from '../types/quiz';

type HistoryTab = 'attempts' | 'saved';

interface HistoryViewProps {
  history: QuizAttempt[];
  savedQuizzes: SavedQuiz[];
  onRetakeQuiz: (quiz: GeneratedQuiz) => void;
  onDeleteAttempt: (id: string) => void;
  onDeleteSaved: (id: string) => void;
  onClearHistory: () => void;
  onGoCreate: () => void;
}

export function HistoryView({
  history,
  savedQuizzes,
  onRetakeQuiz,
  onDeleteAttempt,
  onDeleteSaved,
  onClearHistory,
  onGoCreate,
}: HistoryViewProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>('attempts');
  const [query, setQuery] = useState('');
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredAttempts = useMemo(() => {
    if (!normalizedQuery) return history;
    return history.filter(
      (a) =>
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.sourceLabel.toLowerCase().includes(normalizedQuery) ||
        a.difficulty.toLowerCase().includes(normalizedQuery),
    );
  }, [history, normalizedQuery]);

  const filteredSaved = useMemo(() => {
    if (!normalizedQuery) return savedQuizzes;
    return savedQuizzes.filter(
      (q) =>
        q.title.toLowerCase().includes(normalizedQuery) ||
        q.sourceLabel.toLowerCase().includes(normalizedQuery) ||
        q.difficulty.toLowerCase().includes(normalizedQuery),
    );
  }, [savedQuizzes, normalizedQuery]);

  const stats = useMemo(() => {
    if (history.length === 0) {
      return { totalAttempts: 0, avgScore: null as number | null, totalQuestions: 0 };
    }
    const totalAttempts = history.length;
    const avgScore = Math.round(
      history.reduce((sum, item) => sum + item.scorePercent, 0) / totalAttempts,
    );
    const totalQuestions = history.reduce((sum, item) => sum + item.totalQuestions, 0);
    return { totalAttempts, avgScore, totalQuestions };
  }, [history]);

  return (
    <section className="max-w-5xl mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-xl">
          <p className="font-label text-label-sm text-light-secondary">Library &amp; Progress</p>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
            Saved Quizzes &amp; History
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Review past attempts, inspect answer explanations, and retake your saved quizzes anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoCreate}
          className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Quiz
        </button>
      </div>

      {/* Quiet Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md py-gutter-md border-y border-light-outline-variant">
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Quizzes completed
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
            {stats.totalAttempts}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Average score
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
            {stats.avgScore !== null ? `${stats.avgScore}%` : '—'}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Saved in library
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
            {savedQuizzes.length}
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          role="tablist"
          aria-label="Library view"
          className="inline-flex items-center gap-1 rounded-full bg-light-surface-container p-1 border border-light-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'attempts'}
            onClick={() => setActiveTab('attempts')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'attempts'
                ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <History className="w-4 h-4" aria-hidden="true" />
            Attempt History ({history.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'saved'}
            onClick={() => setActiveTab('saved')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            Saved Quizzes ({savedQuizzes.length})
          </button>
        </div>

        <div className="flex items-center gap-gutter-sm flex-1 sm:flex-initial justify-end">
          <div className="relative flex items-center w-full sm:w-64">
            <Search
              className="w-4 h-4 absolute left-3 text-light-on-surface-variant pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by topic or difficulty..."
              className="w-full rounded-full bg-light-surface-container-lowest border border-light-outline-variant pl-9 pr-4 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </div>

          {activeTab === 'attempts' && history.length > 0 && (
            confirmClear ? (
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-full bg-light-error text-light-on-error px-3 py-1.5 font-label text-label-sm cursor-pointer whitespace-nowrap"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-error transition-colors whitespace-nowrap shrink-0 cursor-pointer px-2"
              >
                Clear history
              </button>
            )
          )}
        </div>
      </div>

      {/* Attempts List */}
      {activeTab === 'attempts' && (
        filteredAttempts.length === 0 ? (
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant">
              <History className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-title text-title-lg text-light-on-surface">
                {history.length === 0 ? 'No quiz attempts yet' : 'No matching attempts'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {history.length === 0
                  ? 'Complete your first timed quiz to see your score history and review explanations here.'
                  : 'Try clearing or changing your search filter.'}
              </p>
            </div>
            {history.length === 0 && (
              <button
                type="button"
                onClick={onGoCreate}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                Create your first quiz
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {filteredAttempts.map((attempt) => {
              const isExpanded = expandedAttemptId === attempt.id;
              const quizFromAttempt: GeneratedQuiz = {
                id: attempt.quizId,
                title: attempt.title,
                difficulty: attempt.difficulty,
                sourceType: attempt.sourceType,
                sourceLabel: attempt.sourceLabel,
                questions: attempt.questions,
                secondsPerQuestion:
                  attempt.totalSeconds > 0
                    ? Math.round(attempt.totalSeconds / attempt.totalQuestions)
                    : 0,
                createdAt: attempt.completedAt,
              };

              return (
                <article
                  key={attempt.id}
                  className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                    <div className="flex flex-col gap-1 min-w-0">
                      <h2 className="font-title text-title-lg text-light-on-surface truncate">
                        {attempt.title}
                      </h2>
                      <p className="font-body text-label-sm text-light-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                        <span>{attempt.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{attempt.sourceLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(attempt.completedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{formatTime(attempt.elapsedSeconds)}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
                      <span
                        className={`font-mono text-title-md tabular-nums mr-2 ${
                          attempt.scorePercent >= 70 ? 'text-success' : 'text-light-primary'
                        }`}
                      >
                        {attempt.correctCount}/{attempt.totalQuestions} · {attempt.scorePercent}%
                      </span>

                      <button
                        type="button"
                        onClick={() => onRetakeQuiz(quizFromAttempt)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        Retake
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedAttemptId(isExpanded ? null : attempt.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isExpanded ? 'Hide review' : 'Review'}
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteAttempt(attempt.id)}
                        aria-label={`Delete attempt for ${attempt.title}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                      {attempt.questions.map((q, idx) => {
                        const picked = attempt.userAnswers[idx];
                        const isCorrect = picked === q.answer;
                        const pickedText =
                          picked !== null && picked !== undefined
                            ? q.options[picked]
                            : 'No answer selected';
                        return (
                          <div
                            key={idx}
                            className="rounded-md bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs"
                          >
                            <div className="flex items-start justify-between gap-gutter-sm">
                              <span className="font-title text-title-md text-light-on-surface">
                                {idx + 1}. {q.q}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 shrink-0 font-label text-label-sm ${
                                  isCorrect ? 'text-success' : 'text-light-error'
                                }`}
                              >
                                {isCorrect ? (
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <XCircle className="w-4 h-4" aria-hidden="true" />
                                )}
                                {isCorrect ? 'Correct' : 'Review'}
                              </span>
                            </div>
                            {!isCorrect && (
                              <p className="font-body text-body-md text-light-error">
                                Your answer: {pickedText}
                              </p>
                            )}
                            <p className="font-label text-label-lg text-success">
                              Correct answer: {q.options[q.answer]}
                            </p>
                            <p className="font-body text-body-md text-light-on-surface-variant">
                              {q.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Saved Quizzes List */}
      {activeTab === 'saved' && (
        filteredSaved.length === 0 ? (
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant">
              <Bookmark className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-title text-title-lg text-light-on-surface">
                {savedQuizzes.length === 0 ? 'No saved quizzes yet' : 'No matching saved quizzes'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {savedQuizzes.length === 0
                  ? 'Click "Save Quiz" on any results screen to bookmark it for quick retakes.'
                  : 'Try adjusting your search filter.'}
              </p>
            </div>
            {savedQuizzes.length === 0 && (
              <button
                type="button"
                onClick={onGoCreate}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                Create a Quiz
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {filteredSaved.map((saved) => (
              <article
                key={saved.id}
                className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-title text-title-lg text-light-on-surface">{saved.title}</h2>
                  <p className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                    {saved.questions.length} Qs · {saved.difficulty} · {saved.sourceLabel}
                  </p>
                  <p className="font-mono text-label-sm tabular-nums text-light-on-surface-variant mt-1">
                    {saved.bestScorePercent !== null
                      ? `Best score: ${saved.bestScorePercent}% · ${saved.attemptCount} ${
                          saved.attemptCount === 1 ? 'attempt' : 'attempts'
                        }`
                      : `Saved ${formatRelativeDate(saved.savedAt)}`}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => onRetakeQuiz(saved)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Start Quiz
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSaved(saved.id)}
                    aria-label={`Remove saved quiz ${saved.title}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      )}
    </section>
  );
}

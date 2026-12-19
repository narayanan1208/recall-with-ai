import type { GeneratedQuiz, QuizAttempt, SavedQuiz } from '../types/quiz';

const SAVED_KEY = 'recallai.saved_quizzes.v1';
const HISTORY_KEY = 'recallai.attempts_history.v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSavedQuizzes(): SavedQuiz[] {
  return readJson<SavedQuiz[]>(SAVED_KEY, []);
}

export function loadAttemptHistory(): QuizAttempt[] {
  return readJson<QuizAttempt[]>(HISTORY_KEY, []);
}

export function saveQuizToLibrary(quiz: GeneratedQuiz, scorePercent?: number): SavedQuiz[] {
  const current = loadSavedQuizzes();
  const existingIdx = current.findIndex((item) => item.id === quiz.id);
  const now = new Date().toISOString();

  if (existingIdx >= 0) {
    const existing = current[existingIdx];
    const nextBest =
      typeof scorePercent === 'number'
        ? Math.max(existing.bestScorePercent ?? 0, scorePercent)
        : existing.bestScorePercent;
    const updated: SavedQuiz = {
      ...existing,
      ...quiz,
      bestScorePercent: nextBest,
      savedAt: existing.savedAt || now,
    };
    const next = [updated, ...current.filter((_, idx) => idx !== existingIdx)];
    writeJson(SAVED_KEY, next);
    return next;
  }

  const entry: SavedQuiz = {
    ...quiz,
    savedAt: now,
    attemptCount: typeof scorePercent === 'number' ? 1 : 0,
    bestScorePercent: typeof scorePercent === 'number' ? scorePercent : null,
  };
  const next = [entry, ...current].slice(0, 100);
  writeJson(SAVED_KEY, next);
  return next;
}

export function removeSavedQuiz(id: string): SavedQuiz[] {
  const next = loadSavedQuizzes().filter((q) => q.id !== id);
  writeJson(SAVED_KEY, next);
  return next;
}

export function recordAttempt(attempt: QuizAttempt): {
  history: QuizAttempt[];
  saved: SavedQuiz[];
} {
  const currentHistory = loadAttemptHistory();
  const nextHistory = [attempt, ...currentHistory].slice(0, 100);
  writeJson(HISTORY_KEY, nextHistory);

  // If the quiz is already saved in the library, update its best score and attempt count
  const currentSaved = loadSavedQuizzes();
  const idx = currentSaved.findIndex((q) => q.id === attempt.quizId);
  let nextSaved = currentSaved;
  if (idx >= 0) {
    nextSaved = currentSaved.map((item, i) =>
      i === idx
        ? {
            ...item,
            attemptCount: item.attemptCount + 1,
            bestScorePercent: Math.max(item.bestScorePercent ?? 0, attempt.scorePercent),
          }
        : item,
    );
    writeJson(SAVED_KEY, nextSaved);
  }

  return { history: nextHistory, saved: nextSaved };
}

export function removeAttempt(id: string): QuizAttempt[] {
  const next = loadAttemptHistory().filter((a) => a.id !== id);
  writeJson(HISTORY_KEY, next);
  return next;
}

export function clearAllHistory(): QuizAttempt[] {
  writeJson(HISTORY_KEY, []);
  return [];
}

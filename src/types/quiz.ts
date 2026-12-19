export type QuizSourceMode = 'topic' | 'paste' | 'upload';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type QuestionCount = 3 | 5 | 10;

export type AppView = 'home' | 'create' | 'history';

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface UploadedDoc {
  name: string;
  size: number;
  mimeType: string;
  base64: string;
}

export interface GeneratedQuiz {
  id: string;
  title: string;
  difficulty: Difficulty;
  sourceType: QuizSourceMode;
  sourceLabel: string;
  questions: QuizQuestion[];
  secondsPerQuestion: number;
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  title: string;
  difficulty: Difficulty;
  sourceType: QuizSourceMode;
  sourceLabel: string;
  questions: QuizQuestion[];
  userAnswers: Array<number | null>;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  elapsedSeconds: number;
  totalSeconds: number;
  completedAt: string;
}

export interface SavedQuiz extends GeneratedQuiz {
  savedAt: string;
  attemptCount: number;
  bestScorePercent: number | null;
}

export interface StudioLaunchConfig {
  mode: QuizSourceMode;
  topic?: string;
  text?: string;
  difficulty?: Difficulty;
  questionCount?: QuestionCount;
  quizToStart?: GeneratedQuiz;
  nonce: number;
}

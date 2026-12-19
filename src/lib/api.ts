import type {
  Difficulty,
  GeneratedQuiz,
  QuestionCount,
  QuizSourceMode,
  UploadedDoc,
} from '../types/quiz';

export interface GenerateQuizParams {
  mode: QuizSourceMode;
  topic?: string;
  text?: string;
  focus?: string;
  difficulty: Difficulty;
  questionCount: QuestionCount;
  secondsPerQuestion: number;
  file?: UploadedDoc | null;
  signal?: AbortSignal;
}

const REQUEST_TIMEOUT_MS = 50_000;

export async function generateQuiz(params: GenerateQuizParams): Promise<GeneratedQuiz> {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (params.signal) {
    if (params.signal.aborted) {
      controller.abort();
    } else {
      params.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch('/api/quizzes/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        mode: params.mode,
        topic: params.topic,
        text: params.text,
        focus: params.focus,
        difficulty: params.difficulty,
        questionCount: params.questionCount,
        file: params.file
          ? {
              name: params.file.name,
              mimeType: params.file.mimeType,
              data: params.file.base64,
            }
          : undefined,
      }),
    });
  } catch (err) {
    if (timedOut) {
      throw new Error(
        'Quiz generation timed out after 50 seconds. Try fewer questions or a shorter source and retry.',
      );
    }
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new Error('Quiz generation was cancelled.');
    }
    throw new Error('Network error while contacting the quiz generator. Please try again.');
  } finally {
    window.clearTimeout(timeoutId);
    params.signal?.removeEventListener('abort', onExternalAbort);
  }

  let payload: {
    error?: string;
    title?: string;
    difficulty?: Difficulty;
    sourceType?: QuizSourceMode;
    sourceLabel?: string;
    questions?: GeneratedQuiz['questions'];
  } = {};

  try {
    payload = await response.json();
  } catch {
    throw new Error('Unexpected server response while generating quiz.');
  }

  if (!response.ok) {
    throw new Error(payload.error || `Failed to generate quiz (HTTP ${response.status}).`);
  }

  if (!payload.questions || payload.questions.length === 0) {
    throw new Error('No questions were returned. Please try adjusting your topic or text.');
  }

  return {
    id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: payload.title || params.topic || 'Generated Quiz',
    difficulty: payload.difficulty || params.difficulty,
    sourceType: payload.sourceType || params.mode,
    sourceLabel: payload.sourceLabel || params.topic || 'Study source',
    questions: payload.questions,
    secondsPerQuestion: params.secondsPerQuestion,
    createdAt: new Date().toISOString(),
  };
}

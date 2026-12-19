import { FileText, Keyboard, Timer, Upload } from 'lucide-react';
import type { GeneratedQuiz, QuizAttempt, StudioLaunchConfig } from '../types/quiz';
import { QuizStudio } from './QuizStudio';

interface CreateQuizViewProps {
  launchConfig: StudioLaunchConfig | null;
  savedQuizIds: Set<string>;
  onAttemptComplete: (attempt: QuizAttempt) => void;
  onSaveQuiz: (quiz: GeneratedQuiz, scorePercent?: number) => void;
  onRemoveSavedQuiz: (quizId: string) => void;
}

export function CreateQuizView({
  launchConfig,
  savedQuizIds,
  onAttemptComplete,
  onSaveQuiz,
  onRemoveSavedQuiz,
}: CreateQuizViewProps) {
  return (
    <section className="max-w-4xl mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-sm max-w-2xl">
        <p className="font-label text-label-sm text-light-secondary">Quiz Setup</p>
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
          Build a custom quiz from your own material.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Paste full lecture notes, upload a PDF or DOCX syllabus, adjust timer pacing, and add an
          optional focus instruction to target the exact concepts you want to drill.
        </p>
      </div>

      <QuizStudio
        expanded
        launchConfig={launchConfig}
        savedQuizIds={savedQuizIds}
        onAttemptComplete={onAttemptComplete}
        onSaveQuiz={onSaveQuiz}
        onRemoveSavedQuiz={onRemoveSavedQuiz}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant">
        <div className="flex items-start gap-gutter-sm">
          <Upload className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">Supported documents</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Upload PDF, DOCX, TXT, MD, or CSV files up to 10 MB for grounded question generation.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-gutter-sm">
          <Timer className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">Flexible pacing</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Choose 20, 30, or 45 seconds per question, or switch to untimed mode for study review.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-gutter-sm">
          <Keyboard className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">Keyboard shortcuts</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Press 1–4 to pick an answer choice and arrow keys or Enter to move through questions.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-center gap-gutter-sm text-light-on-surface-variant">
        <FileText className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
        <p className="font-body text-body-md">
          Completed quizzes are recorded automatically in Saved &amp; History on this browser so you
          can revisit explanations or retake any saved quiz anytime.
        </p>
      </div>
    </section>
  );
}

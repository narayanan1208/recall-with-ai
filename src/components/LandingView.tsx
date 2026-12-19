import {
  ArrowUp,
  BadgeCheck,
  Check,
  CheckCircle2,
  Code2,
  FileCheck2,
  Microscope,
  ScrollText,
  SlidersHorizontal,
  Timer,
  Upload,
} from 'lucide-react';
import { SAMPLE_REVIEW_QUESTION, SAMPLE_TOPIC_PRESETS } from '../lib/sampleBank';
import type { GeneratedQuiz, QuizAttempt, StudioLaunchConfig } from '../types/quiz';
import { QuizStudio } from './QuizStudio';

interface LandingViewProps {
  launchConfig: StudioLaunchConfig | null;
  savedQuizIds: Set<string>;
  onSelectSampleTopic: (topic: string) => void;
  onAttemptComplete: (attempt: QuizAttempt) => void;
  onSaveQuiz: (quiz: GeneratedQuiz, scorePercent?: number) => void;
  onRemoveSavedQuiz: (quizId: string) => void;
  onScrollToStudio: () => void;
}

const FEATURES = [
  {
    title: 'Any source input',
    description:
      'Type a topic, paste lecture notes, or upload a PDF or DOCX syllabus to ground every question.',
    icon: Upload,
    iconBg: 'bg-light-surface-variant text-light-primary',
  },
  {
    title: 'Calibrated difficulty',
    description:
      'Choose Easy, Medium, or Hard and set your exact question count before generating.',
    icon: SlidersHorizontal,
    iconBg: 'bg-light-surface-variant text-light-primary',
  },
  {
    title: 'Timed quiz mode',
    description:
      'Practice with a live countdown timer and clean, distraction-free question pacing.',
    icon: Timer,
    iconBg: 'bg-light-secondary-container text-light-on-secondary-container',
  },
  {
    title: 'Score & explanations',
    description:
      'See your final score, compare your picks against correct answers, and read clear rationales.',
    icon: FileCheck2,
    iconBg: 'bg-success-container text-on-success-container',
  },
];

export function LandingView({
  launchConfig,
  savedQuizIds,
  onSelectSampleTopic,
  onAttemptComplete,
  onSaveQuiz,
  onRemoveSavedQuiz,
  onScrollToStudio,
}: LandingViewProps) {
  return (
    <>
      {/* Split Hero + Interactive Quiz Studio */}
      <section id="quiz-studio" className="max-w-6xl mx-auto px-page-margin py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left Column: Editorial Value Proposition */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg pt-2">
            <p className="font-label text-label-sm text-light-secondary">
              Interactive AI Quiz Generator
            </p>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              Turn any source into a timed quiz in seconds.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
              Enter a topic, paste lecture notes, or upload a document. Pick your difficulty and
              question count, race the timer, and review every answer with clear explanations.
            </p>

            {/* Quick Sample Topic Presets */}
            <div className="flex flex-col gap-gutter-sm pt-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Try a sample topic in the studio:
              </span>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {SAMPLE_TOPIC_PRESETS.map((preset) => {
                  const Icon =
                    preset.icon === 'biotech'
                      ? Microscope
                      : preset.icon === 'history'
                        ? ScrollText
                        : Code2;
                  return (
                    <button
                      key={preset.topic}
                      type="button"
                      onClick={() => onSelectSampleTopic(preset.topic)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-3.5 py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      <Icon className={`w-4 h-4 ${preset.accentClass}`} aria-hidden="true" />
                      {preset.topic}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quiet Educator Metadata */}
            <div className="flex flex-wrap items-center gap-gutter-lg pt-4 border-t border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <Timer className="w-5 h-5 text-light-secondary" aria-hidden="true" />
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Built-in countdown timer
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <BadgeCheck className="w-5 h-5 text-success" aria-hidden="true" />
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Instant answer explanations
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Quiz Studio */}
          <div className="lg:col-span-7">
            <QuizStudio
              launchConfig={launchConfig}
              savedQuizIds={savedQuizIds}
              onAttemptComplete={onAttemptComplete}
              onSaveQuiz={onSaveQuiz}
              onRemoveSavedQuiz={onRemoveSavedQuiz}
            />
          </div>
        </div>
      </section>

      {/* How It Works: 4 Core Features */}
      <section
        id="how-it-works"
        className="bg-light-surface-container-low border-y border-light-outline-variant py-section scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm max-w-2xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              From raw material to mastery in four steps.
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Built for educators preparing class drills and learners testing retention under real
              time pressure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md h-full"
                >
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${feature.iconBg}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {feature.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {feature.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sample Explanation & Answer Review Showcase */}
      <section
        id="explanations"
        className="max-w-6xl mx-auto px-page-margin py-section scroll-mt-16"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              Every answer includes the why, not just the key.
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Once the timer stops, RecallAI breaks down your score question by
              question—highlighting what you selected, revealing the correct answer, and explaining
              the underlying concept.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onScrollToStudio}
                className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-5 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
              >
                Test it in the Live Studio
                <ArrowUp className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-md">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Sample Review · Question 2 of 5
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-success">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Correct
                </span>
              </div>

              <h3 className="font-title text-title-lg text-light-on-surface">
                {SAMPLE_REVIEW_QUESTION.q}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-4 py-3 flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    A. {SAMPLE_REVIEW_QUESTION.options[0]}
                  </span>
                </div>
                <div className="rounded-md bg-success-container border border-success px-4 py-3 flex items-center justify-between gap-2">
                  <span className="font-label text-label-lg text-on-success-container">
                    B. {SAMPLE_REVIEW_QUESTION.options[1]}
                  </span>
                  <Check className="w-4 h-4 text-on-success-container shrink-0" aria-hidden="true" />
                </div>
              </div>

              <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-primary">Explanation</span>
                <p className="font-body text-body-md text-light-on-surface">
                  {SAMPLE_REVIEW_QUESTION.explanation}
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}

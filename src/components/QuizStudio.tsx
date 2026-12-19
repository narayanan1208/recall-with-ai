import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  CloudUpload,
  FileText,
  Lightbulb,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Timer,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { generateQuiz } from '../lib/api';
import { ACCEPTED_EXTENSIONS, readFileAsUploadedDoc } from '../lib/fileUtils';
import { DEFAULT_PASTE_SAMPLE, formatFileSize, formatTime } from '../lib/sampleBank';
import type {
  Difficulty,
  GeneratedQuiz,
  QuestionCount,
  QuizAttempt,
  QuizSourceMode,
  StudioLaunchConfig,
  UploadedDoc,
} from '../types/quiz';

type StudioStage = 'configure' | 'quiz' | 'results';
type ResultsFilter = 'all' | 'review' | 'correct';

interface QuizStudioProps {
  expanded?: boolean;
  launchConfig?: StudioLaunchConfig | null;
  savedQuizIds: Set<string>;
  onAttemptComplete: (attempt: QuizAttempt) => void;
  onSaveQuiz: (quiz: GeneratedQuiz, scorePercent?: number) => void;
  onRemoveSavedQuiz: (quizId: string) => void;
}

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
const QUESTION_COUNTS: QuestionCount[] = [3, 5, 10];
const PACE_OPTIONS = [
  { label: '20s / Q', value: 20 },
  { label: '30s / Q', value: 30 },
  { label: '45s / Q', value: 45 },
  { label: 'Untimed', value: 0 },
];
const LETTERS = ['A', 'B', 'C', 'D'];

export function QuizStudio({
  expanded = false,
  launchConfig,
  savedQuizIds,
  onAttemptComplete,
  onSaveQuiz,
  onRemoveSavedQuiz,
}: QuizStudioProps) {
  const [stage, setStage] = useState<StudioStage>('configure');
  const [activeTab, setActiveTab] = useState<QuizSourceMode>('topic');
  const [topic, setTopic] = useState('Cellular Respiration');
  const [pasteText, setPasteText] = useState(DEFAULT_PASTE_SAMPLE);
  const [uploadedDoc, setUploadedDoc] = useState<UploadedDoc | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [focusNote, setFocusNote] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [questionCount, setQuestionCount] = useState<QuestionCount>(3);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState(30);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<GeneratedQuiz | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([]);
  const [totalSeconds, setTotalSeconds] = useState(90);
  const [remainingSeconds, setRemainingSeconds] = useState(90);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [resultsFilter, setResultsFilter] = useState<ResultsFilter>('all');
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);

  const topicInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const generateAbortRef = useRef<AbortController | null>(null);
  const quizStartTimestampRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      generateAbortRef.current?.abort();
    };
  }, []);

  const startWithQuiz = useCallback((quiz: GeneratedQuiz) => {
    finishedRef.current = false;
    setErrorMsg(null);
    setActiveQuiz(quiz);
    setCurrentIndex(0);
    setUserAnswers(new Array(quiz.questions.length).fill(null));
    const total = quiz.secondsPerQuestion > 0 ? quiz.questions.length * quiz.secondsPerQuestion : 0;
    setTotalSeconds(total);
    setRemainingSeconds(total);
    setElapsedSeconds(0);
    setLatestAttempt(null);
    setResultsFilter('all');
    quizStartTimestampRef.current = Date.now();
    setStage('quiz');
  }, []);

  // Respond to external launch configs (e.g., clicking a sample topic preset or retaking a saved quiz)
  useEffect(() => {
    if (!launchConfig) return;
    if (launchConfig.quizToStart) {
      startWithQuiz(launchConfig.quizToStart);
      return;
    }
    setActiveTab(launchConfig.mode);
    if (launchConfig.topic !== undefined) setTopic(launchConfig.topic);
    if (launchConfig.text !== undefined) setPasteText(launchConfig.text);
    if (launchConfig.difficulty) setDifficulty(launchConfig.difficulty);
    if (launchConfig.questionCount) setQuestionCount(launchConfig.questionCount);
    setErrorMsg(null);
    if (stage !== 'configure') {
      setStage('configure');
    } else if (launchConfig.mode === 'topic') {
      topicInputRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchConfig?.nonce]);

  const finishQuiz = useCallback(() => {
    if (!activeQuiz || finishedRef.current) return;
    finishedRef.current = true;

    const correctCount = activeQuiz.questions.reduce(
      (sum, q, idx) => (userAnswers[idx] === q.answer ? sum + 1 : sum),
      0,
    );
    const totalQuestions = activeQuiz.questions.length;
    const scorePercent = Math.round((correctCount / totalQuestions) * 100);
    const elapsed =
      totalSeconds > 0
        ? Math.max(1, totalSeconds - remainingSeconds)
        : Math.max(1, Math.round((Date.now() - quizStartTimestampRef.current) / 1000));

    setElapsedSeconds(elapsed);

    const attempt: QuizAttempt = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      quizId: activeQuiz.id,
      title: activeQuiz.title,
      difficulty: activeQuiz.difficulty,
      sourceType: activeQuiz.sourceType,
      sourceLabel: activeQuiz.sourceLabel,
      questions: activeQuiz.questions,
      userAnswers: [...userAnswers],
      correctCount,
      totalQuestions,
      scorePercent,
      elapsedSeconds: elapsed,
      totalSeconds,
      completedAt: new Date().toISOString(),
    };

    setLatestAttempt(attempt);
    onAttemptComplete(attempt);
    setStage('results');
  }, [activeQuiz, userAnswers, totalSeconds, remainingSeconds, onAttemptComplete]);

  // Live countdown timer during active quiz
  useEffect(() => {
    if (stage !== 'quiz' || !activeQuiz) return;
    if (totalSeconds <= 0) {
      const interval = window.setInterval(() => {
        setElapsedSeconds(Math.max(0, Math.round((Date.now() - quizStartTimestampRef.current) / 1000)));
      }, 1000);
      return () => window.clearInterval(interval);
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [stage, activeQuiz, totalSeconds]);

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (stage === 'quiz' && totalSeconds > 0 && remainingSeconds === 0) {
      finishQuiz();
    }
  }, [stage, totalSeconds, remainingSeconds, finishQuiz]);

  // Keyboard shortcuts while taking a quiz (1-4 selects option, Enter advances)
  useEffect(() => {
    if (stage !== 'quiz' || !activeQuiz) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const optionIdx = Number(e.key) - 1;
        setUserAnswers((prev) => {
          const copy = [...prev];
          copy[currentIndex] = optionIdx;
          return copy;
        });
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (currentIndex < activeQuiz.questions.length - 1) {
          setCurrentIndex((i) => i + 1);
        }
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, activeQuiz, currentIndex]);

  const handleFilePicked = async (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const doc = await readFileAsUploadedDoc(file);
      setUploadedDoc(doc);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to read that file.');
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFilePicked(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFilePicked(e.dataTransfer.files?.[0]);
  };

  const handleCancelGenerate = () => {
    generateAbortRef.current?.abort();
    generateAbortRef.current = null;
  };

  const handleStartGenerate = async () => {
    setErrorMsg(null);

    if (activeTab === 'topic' && !topic.trim()) {
      setErrorMsg('Please enter a topic before starting the quiz.');
      topicInputRef.current?.focus();
      return;
    }
    if (activeTab === 'paste' && pasteText.trim().length < 20) {
      setErrorMsg('Please paste at least a short paragraph of notes (20+ characters).');
      return;
    }
    if (activeTab === 'upload' && !uploadedDoc) {
      setErrorMsg('Please upload a PDF, DOCX, TXT, MD, or CSV document first.');
      return;
    }

    generateAbortRef.current?.abort();
    const controller = new AbortController();
    generateAbortRef.current = controller;

    setIsGenerating(true);
    try {
      const generated = await generateQuiz({
        mode: activeTab,
        topic: topic.trim(),
        text: pasteText.trim(),
        focus: focusNote.trim(),
        difficulty,
        questionCount,
        secondsPerQuestion,
        file: uploadedDoc,
        signal: controller.signal,
      });
      startWithQuiz(generated);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not generate your quiz. Please try again.',
      );
    } finally {
      if (generateAbortRef.current === controller) {
        generateAbortRef.current = null;
      }
      setIsGenerating(false);
    }
  };

  const resetToSetup = () => {
    finishedRef.current = false;
    setErrorMsg(null);
    setStage('configure');
  };

  const handleSelectOption = (optionIdx: number) => {
    setUserAnswers((prev) => {
      const copy = [...prev];
      copy[currentIndex] = optionIdx;
      return copy;
    });
  };

  const answeredCount = useMemo(
    () => userAnswers.filter((a) => a !== null && a !== undefined).length,
    [userAnswers],
  );

  const previewDuration = secondsPerQuestion > 0 ? questionCount * secondsPerQuestion : 0;
  const isSaved = activeQuiz ? savedQuizIds.has(activeQuiz.id) : false;

  const currentQuestion = activeQuiz?.questions[currentIndex];
  const progressRatio = activeQuiz
    ? Math.min(1, (currentIndex + 1) / activeQuiz.questions.length)
    : 0;
  const isLowTime = totalSeconds > 0 && remainingSeconds <= 20;

  const filteredBreakdown = useMemo(() => {
    if (!activeQuiz) return [];
    return activeQuiz.questions
      .map((q, idx) => {
        const picked = userAnswers[idx];
        const isCorrect = picked === q.answer;
        return { q, idx, picked, isCorrect };
      })
      .filter((item) => {
        if (resultsFilter === 'correct') return item.isCorrect;
        if (resultsFilter === 'review') return !item.isCorrect;
        return true;
      });
  }, [activeQuiz, userAnswers, resultsFilter]);

  const stageLabel =
    stage === 'configure' ? 'Step 1 of 3' : stage === 'quiz' ? 'Step 2 of 3' : 'Step 3 of 3';
  const studioSubtitle =
    stage === 'configure'
      ? 'Configure your source, difficulty, and timer'
      : stage === 'quiz'
        ? activeQuiz?.title || 'Timed quiz in progress'
        : 'Score summary, correct answers, and explanations';

  return (
    <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
      {/* Studio Header */}
      <header className="flex items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-variant text-light-primary shrink-0">
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-title text-title-lg text-light-on-surface leading-tight">
              Quiz Studio
            </h2>
            <p className="font-label text-label-sm text-light-on-surface-variant truncate">
              {studioSubtitle}
            </p>
          </div>
        </div>
        <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant whitespace-nowrap shrink-0">
          {stageLabel}
        </span>
      </header>

      {/* STAGE 1: Configure & Generate */}
      {stage === 'configure' && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Source Input Tabs */}
          <div className="w-full">
            <div
              role="tablist"
              aria-label="Quiz input source"
              className="inline-flex flex-wrap items-center gap-1 rounded-full bg-light-surface-container p-1 border border-light-outline-variant"
            >
              <button
                type="button"
                role="tab"
                id="tab-source-topic"
                aria-selected={activeTab === 'topic'}
                aria-controls="panel-source-topic"
                onClick={() => {
                  setActiveTab('topic');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'topic'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <Lightbulb className="w-4 h-4" aria-hidden="true" />
                Topic
              </button>
              <button
                type="button"
                role="tab"
                id="tab-source-paste"
                aria-selected={activeTab === 'paste'}
                aria-controls="panel-source-paste"
                onClick={() => {
                  setActiveTab('paste');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                Paste Text
              </button>
              <button
                type="button"
                role="tab"
                id="tab-source-upload"
                aria-selected={activeTab === 'upload'}
                aria-controls="panel-source-upload"
                onClick={() => {
                  setActiveTab('upload');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Upload Doc
              </button>
            </div>

            {/* Panel 1: Enter Topic */}
            {activeTab === 'topic' && (
              <div
                role="tabpanel"
                id="panel-source-topic"
                aria-labelledby="tab-source-topic"
                className="mt-4"
              >
                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Enter a topic or concept
                  </span>
                  <div className="relative flex items-center">
                    <Search
                      className="w-5 h-5 absolute left-3.5 text-light-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={topicInputRef}
                      type="text"
                      value={topic}
                      onChange={(e) => {
                        setTopic(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !isGenerating) handleStartGenerate();
                      }}
                      placeholder="e.g., Cellular Respiration, Constitutional Law, Python Asyncio"
                      className="w-full rounded-md bg-light-surface-container-low border border-light-outline-variant pl-11 pr-4 py-3 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                    />
                  </div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Generates calibrated multiple-choice questions tailored to your prompt
                  </span>
                </label>
              </div>
            )}

            {/* Panel 2: Paste Text */}
            {activeTab === 'paste' && (
              <div
                role="tabpanel"
                id="panel-source-paste"
                aria-labelledby="tab-source-paste"
                className="mt-4"
              >
                <label className="flex flex-col gap-gutter-xs w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Paste lecture notes or article text
                    </span>
                    <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant">
                      {pasteText.length.toLocaleString()} / 20,000
                    </span>
                  </div>
                  <textarea
                    rows={expanded ? 8 : 4}
                    maxLength={20000}
                    value={pasteText}
                    onChange={(e) => {
                      setPasteText(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Paste any study guide, transcript, or textbook excerpt..."
                    className="w-full rounded-md bg-light-surface-container-low border border-light-outline-variant p-3.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none resize-y"
                  />
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Questions and explanations are strictly grounded in your pasted material
                  </span>
                </label>
              </div>
            )}

            {/* Panel 3: Upload Document */}
            {activeTab === 'upload' && (
              <div
                role="tabpanel"
                id="panel-source-upload"
                aria-labelledby="tab-source-upload"
                className="mt-4 flex flex-col gap-gutter-sm"
              >
                <span className="font-label text-label-lg text-light-on-surface">
                  Upload a study document
                </span>
                <label
                  htmlFor="doc-file-input"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center gap-gutter-sm rounded-md border-2 border-dashed p-gutter-lg text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-light-primary bg-light-surface-variant/40'
                      : 'border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container'
                  }`}
                >
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary">
                    <CloudUpload className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-label text-label-lg text-light-on-surface">
                      Drop PDF, DOCX, TXT, or MD here, or browse
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      Max 10 MB · Extracts text and key sections automatically
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    id="doc-file-input"
                    type="file"
                    accept={ACCEPTED_EXTENSIONS.join(',')}
                    onChange={handleFileInputChange}
                    className="sr-only"
                  />
                </label>

                {uploadedDoc && (
                  <div className="flex items-center justify-between gap-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant px-3.5 py-2.5">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <FileText className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
                      <span className="font-label text-label-lg text-light-on-surface truncate">
                        {uploadedDoc.name}
                      </span>
                      <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant shrink-0">
                        {formatFileSize(uploadedDoc.size)}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-sm shrink-0">
                      <span className="inline-flex items-center gap-1 font-label text-label-sm text-success">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Ready
                      </span>
                      <button
                        type="button"
                        onClick={() => setUploadedDoc(null)}
                        aria-label="Remove uploaded document"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Difficulty & Question Count Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg pt-1">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-lg text-light-on-surface">Difficulty</span>
              <div
                className="grid grid-cols-3 gap-gutter-xs rounded-full bg-light-surface-container p-1 border border-light-outline-variant"
                role="group"
                aria-label="Difficulty"
              >
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    aria-pressed={difficulty === level}
                    className={`rounded-full py-2 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                      difficulty === level
                        ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-lg text-light-on-surface">
                Number of questions
              </span>
              <div
                className="grid grid-cols-3 gap-gutter-xs rounded-full bg-light-surface-container p-1 border border-light-outline-variant"
                role="group"
                aria-label="Number of questions"
              >
                {QUESTION_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    aria-pressed={questionCount === count}
                    className={`rounded-full py-2 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                      questionCount === count
                        ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {count} Qs
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Expanded Studio Options (dedicated Create Quiz page) */}
          {expanded && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg pt-1">
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-lg text-light-on-surface">Timer pacing</span>
                <div
                  className="grid grid-cols-4 gap-gutter-xs rounded-full bg-light-surface-container p-1 border border-light-outline-variant"
                  role="group"
                  aria-label="Timer pacing"
                >
                  {PACE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSecondsPerQuestion(opt.value)}
                      aria-pressed={secondsPerQuestion === opt.value}
                      className={`rounded-full py-2 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                        secondsPerQuestion === opt.value
                          ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Focus instruction <span className="font-normal text-light-on-surface-variant">(optional)</span>
                </span>
                <input
                  type="text"
                  maxLength={400}
                  value={focusNote}
                  onChange={(e) => setFocusNote(e.target.value)}
                  placeholder="e.g., Focus on ATP yields and enzymatic regulation"
                  className="w-full rounded-md bg-light-surface-container-low border border-light-outline-variant px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>
            </div>
          )}

          {/* Error Feedback */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container border border-light-error/30 px-4 py-3 flex items-start gap-gutter-sm text-light-on-error-container"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-light-error" aria-hidden="true" />
              <p className="font-body text-body-md flex-1">{errorMsg}</p>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <Clock className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                {previewDuration > 0
                  ? `Timer: ${formatTime(previewDuration)} · ${difficulty}`
                  : `Untimed · ${difficulty}`}
              </span>
            </div>

            <div className="flex items-center gap-gutter-sm shrink-0">
              {isGenerating && (
                <button
                  type="button"
                  onClick={handleCancelGenerate}
                  className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-3 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleStartGenerate}
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg transition-colors hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    Start Timed Quiz
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: Live Timed Quiz */}
      {stage === 'quiz' && activeQuiz && currentQuestion && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Status & Countdown Bar */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant px-4 py-3">
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-label text-label-lg text-light-on-surface tabular-nums">
                Question {currentIndex + 1} of {activeQuiz.questions.length}
              </span>
              <span aria-hidden="true" className="text-light-outline">
                ·
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {activeQuiz.difficulty}
              </span>
              <span aria-hidden="true" className="text-light-outline">
                ·
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                {answeredCount} answered
              </span>
            </div>

            <div
              className={`flex items-center gap-gutter-xs font-mono text-mono-md tabular-nums ${
                isLowTime ? 'text-light-error' : 'text-light-secondary'
              }`}
              aria-live={isLowTime ? 'polite' : 'off'}
            >
              <Timer className="w-4 h-4" aria-hidden="true" />
              <span>{totalSeconds > 0 ? formatTime(remainingSeconds) : formatTime(elapsedSeconds)}</span>
              {isLowTime && (
                <span className="ml-1 font-label text-label-sm text-light-error">Low time</span>
              )}
            </div>
          </div>

          {/* Progress Track (compositor scaleX) */}
          <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden">
            <div
              className="h-full w-full origin-left bg-light-primary transition-transform duration-200 ease-out"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>

          {/* Question Prompt */}
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-headline text-headline-sm text-light-on-surface text-balance">
              {currentQuestion.q}
            </h3>
          </div>

          {/* Answer Choices */}
          <div className="grid grid-cols-1 gap-gutter-sm" role="radiogroup" aria-label="Answer options">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = userAnswers[currentIndex] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left rounded-md px-4 py-3.5 flex items-center gap-gutter-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    isSelected
                      ? 'bg-light-surface-variant border-2 border-light-primary'
                      : 'bg-light-surface-container-low border border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-mono text-mono-md shrink-0 ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
                    }`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Question Jump Bar */}
          {activeQuiz.questions.length > 3 && (
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Question navigator">
              {activeQuiz.questions.map((_, idx) => {
                const answered = userAnswers[idx] !== null && userAnswers[idx] !== undefined;
                const active = idx === currentIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Jump to question ${idx + 1}${answered ? ' (answered)' : ''}`}
                    className={`w-8 h-8 rounded-full font-mono text-label-sm tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : answered
                          ? 'bg-light-surface-variant text-light-primary border border-light-primary/30'
                          : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          )}

          {/* Quiz Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={resetToSetup}
                className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
              >
                Back to Setup
              </button>
              {currentIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Prev
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (currentIndex < activeQuiz.questions.length - 1) {
                  setCurrentIndex((i) => i + 1);
                } else {
                  finishQuiz();
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-6 py-2.5 font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
            >
              {currentIndex === activeQuiz.questions.length - 1 ? 'Finish & Score' : 'Next Question'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: Score, Correct Answers & Explanations */}
      {stage === 'results' && activeQuiz && latestAttempt && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Quiz Complete · {activeQuiz.difficulty}
              </span>
              <div className="flex flex-wrap items-baseline gap-gutter-sm">
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                  {latestAttempt.correctCount} / {latestAttempt.totalQuestions} ·{' '}
                  {latestAttempt.scorePercent}%
                </span>
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  in {formatTime(elapsedSeconds)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  if (isSaved) {
                    onRemoveSavedQuiz(activeQuiz.id);
                  } else {
                    onSaveQuiz(activeQuiz, latestAttempt.scorePercent);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                  isSaved
                    ? 'bg-success-container border-success/40 text-on-success-container'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    Save Quiz
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => startWithQuiz(activeQuiz)}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-4 py-2.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Retake
              </button>

              <button
                type="button"
                onClick={resetToSetup}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                New Quiz
              </button>
            </div>
          </div>

          {/* Breakdown Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-title text-title-md text-light-on-surface">
              Answer breakdown
            </span>
            <div className="inline-flex items-center gap-1 rounded-full bg-light-surface-container p-1 border border-light-outline-variant">
              {(
                [
                  { id: 'all', label: `All (${activeQuiz.questions.length})` },
                  {
                    id: 'review',
                    label: `Needs Review (${latestAttempt.totalQuestions - latestAttempt.correctCount})`,
                  },
                  { id: 'correct', label: `Correct (${latestAttempt.correctCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setResultsFilter(tab.id)}
                  className={`rounded-full px-3 py-1 font-label text-label-sm transition-colors whitespace-nowrap cursor-pointer ${
                    resultsFilter === tab.id
                      ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Per-Question Breakdown & Explanations */}
          <div className="flex flex-col gap-gutter-md max-h-[440px] overflow-y-auto pr-1 recall-scroll">
            {filteredBreakdown.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant py-gutter-lg text-center">
                No questions match this filter.
              </p>
            ) : (
              filteredBreakdown.map(({ q, idx, picked, isCorrect }) => {
                const pickedText =
                  picked !== null && picked !== undefined
                    ? q.options[picked]
                    : 'No answer selected';
                const correctText = q.options[q.answer];
                return (
                  <div
                    key={idx}
                    className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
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

                    <div className="flex flex-col gap-gutter-xs">
                      {!isCorrect && (
                        <p className="font-body text-body-md text-light-error">
                          Your answer: {pickedText}
                        </p>
                      )}
                      <p className="font-label text-label-lg text-success">
                        Correct answer: {correctText}
                      </p>
                    </div>

                    <p className="font-body text-body-md text-light-on-surface-variant bg-light-surface-container-lowest rounded-sm p-gutter-sm border border-light-outline-variant">
                      {q.explanation}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </article>
  );
}

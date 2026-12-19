import type { QuizQuestion } from '../types/quiz';

export const DEFAULT_PASTE_SAMPLE =
  'Cellular respiration converts biochemical energy from nutrients into ATP. Glycolysis occurs in the cytosol, producing pyruvate and a net gain of 2 ATP. The citric acid cycle takes place in the mitochondrial matrix, generating NADH and FADH2 for the electron transport chain.';

export interface SampleTopicPreset {
  topic: string;
  icon: 'biotech' | 'history' | 'code';
  accentClass: string;
}

export const SAMPLE_TOPIC_PRESETS: SampleTopicPreset[] = [
  {
    topic: 'Cellular Respiration',
    icon: 'biotech',
    accentClass: 'text-light-primary',
  },
  {
    topic: 'World War II Causes',
    icon: 'history',
    accentClass: 'text-light-secondary',
  },
  {
    topic: 'Python Asyncio',
    icon: 'code',
    accentClass: 'text-light-primary',
  },
];

// Preserved from the Stitch design reference for optional instant previewing on the Sample Showcase
export const SAMPLE_REVIEW_QUESTION: QuizQuestion = {
  q: 'Where does glycolysis take place inside a eukaryotic cell?',
  options: [
    'Mitochondrial matrix',
    'Cytosol (Cytoplasm)',
    'Inner mitochondrial membrane',
    'Nucleus',
  ],
  answer: 1,
  explanation:
    'Glycolysis is an anaerobic pathway that breaks glucose into two pyruvate molecules directly in the cytosol, before pyruvate enters the mitochondria for the citric acid cycle.',
};

export function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

dotenv.config({ path: ['.env.local', '.env'] });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const GEMINI_TIMEOUT_MS = 45_000;

let cachedAiKey: string | null = null;
let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: GEMINI_TIMEOUT_MS,
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const ALLOWED_COUNTS = new Set([3, 5, 10]);
const MAX_TEXT_LENGTH = 20000;
const MAX_BASE64_LENGTH = 14_000_000; // ~10MB binary decoded

interface GenerateQuizRequest {
  mode?: string;
  topic?: string;
  text?: string;
  focus?: string;
  difficulty?: string;
  questionCount?: number;
  file?: {
    name?: string;
    mimeType?: string;
    data?: string;
  };
}

interface RawQuizQuestion {
  q?: string;
  options?: string[];
  answer?: number;
  explanation?: string;
}

interface RawQuizPayload {
  title?: string;
  questions?: RawQuizQuestion[];
}

function parseJsonSafe(rawText: string): RawQuizPayload {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced) as RawQuizPayload;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { name?: string; status?: number; statusCode?: number; message?: string } | null;
  const rawMessage = anyErr?.message || 'Unable to generate quiz right now. Please try again.';
  const status = anyErr?.status || anyErr?.statusCode || 500;

  if (
    anyErr?.name === 'AbortError' ||
    anyErr?.name === 'TimeoutError' ||
    anyErr?.name === 'ContinuationInterruptedError' ||
    /timed? ?out|abort/i.test(rawMessage)
  ) {
    return {
      status: 504,
      message:
        'Quiz generation timed out waiting for the AI service. Please try again with fewer questions or a shorter source.',
    };
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|api key/i.test(rawMessage) || status === 403) {
    return {
      status: 403,
      message:
        'Your Gemini API key could not be verified. Please check your key in the Settings > Secrets panel and try again.',
    };
  }
  if (/RESOURCE_EXHAUSTED|quota|429/i.test(rawMessage) || status === 429) {
    return {
      status: 429,
      message:
        'Quiz generation hit a rate limit. Please wait a few seconds and try again, or check your API quota in Settings > Secrets.',
    };
  }
  if (/NOT_FOUND|404/i.test(rawMessage) || status === 404) {
    return {
      status: 404,
      message: 'The configured AI model is currently unavailable. Please try again shortly.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

const app = express();
app.use(express.json({ limit: '16mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/quizzes/generate', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error:
          'GEMINI_API_KEY is not configured. Please add your API key in the Settings > Secrets panel to generate quizzes.',
      });
      return;
    }

    const body = (req.body || {}) as GenerateQuizRequest;
    const mode = body.mode === 'paste' || body.mode === 'upload' ? body.mode : 'topic';
    const difficulty =
      typeof body.difficulty === 'string' && ALLOWED_DIFFICULTIES.has(body.difficulty)
        ? body.difficulty
        : 'Medium';
    const requestedCount = Number(body.questionCount);
    const questionCount = ALLOWED_COUNTS.has(requestedCount) ? requestedCount : 3;
    const focusNote = typeof body.focus === 'string' ? body.focus.trim().slice(0, 400) : '';

    const systemInstruction = [
      'You are RecallAI, an expert educator and assessment designer.',
      'Generate accurate, unambiguous, well-calibrated multiple-choice questions strictly grounded in the provided topic, pasted text, or uploaded document.',
      `Create EXACTLY ${questionCount} questions at a ${difficulty} difficulty level.`,
      'Each question must have EXACTLY 4 distinct, plausible answer options, a single correct zero-based index (0 to 3), and a concise, clear explanation stating why the correct answer is right (and briefly clarifying the concept).',
      'Vary the position of the correct answer across options 0, 1, 2, and 3.',
      'Avoid trick wording, meta-references like "according to the prompt", or duplicate concepts across questions.',
    ].join(' ');

    const difficultyGuide: Record<string, string> = {
      Easy: 'Focus on foundational definitions, key facts, and direct recall.',
      Medium: 'Focus on conceptual understanding, relationships, and straightforward application.',
      Hard: 'Focus on multi-step reasoning, nuanced distinctions, edge cases, and deeper synthesis.',
    };

    const focusClause = focusNote ? `\nLearner focus instruction: ${focusNote}` : '';
    let sourceLabel = '';
    let input:
      | string
      | Array<
          | { type: 'text'; text: string }
          | { type: 'document'; mime_type: string; data: string }
        >;

    if (mode === 'topic') {
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 200) : '';
      if (!topic) {
        res.status(400).json({ error: 'Please enter a topic before starting the quiz.' });
        return;
      }
      sourceLabel = topic;
      input = `Generate a ${questionCount}-question ${difficulty} multiple-choice quiz about: "${topic}".\n${difficultyGuide[difficulty]}${focusClause}`;
    } else if (mode === 'paste') {
      const pasted = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT_LENGTH) : '';
      if (pasted.length < 20) {
        res.status(400).json({
          error: 'Please paste at least a short paragraph of notes (20+ characters) to generate questions.',
        });
        return;
      }
      sourceLabel = 'Pasted notes';
      input = `Generate a ${questionCount}-question ${difficulty} multiple-choice quiz strictly grounded in the following study notes.\n${difficultyGuide[difficulty]}${focusClause}\n\nStudy Notes:\n"""\n${pasted}\n"""`;
    } else {
      const file = body.file;
      if (!file || !file.name || !file.data) {
        res.status(400).json({
          error: 'Please upload a PDF, DOCX, TXT, or MD file before generating a quiz.',
        });
        return;
      }
      const safeName = path.basename(String(file.name)).slice(0, 140);
      const mimeType = String(file.mimeType || '').toLowerCase();
      const lowerName = safeName.toLowerCase();
      sourceLabel = safeName;

      if (file.data.length > MAX_BASE64_LENGTH) {
        res.status(400).json({ error: 'File is too large to process. Please upload a file under 10 MB.' });
        return;
      }

      if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
        input = [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: file.data,
          },
          {
            type: 'text',
            text: `Generate a ${questionCount}-question ${difficulty} multiple-choice quiz strictly grounded in the attached PDF document "${safeName}".\n${difficultyGuide[difficulty]}${focusClause}`,
          },
        ];
      } else if (
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        lowerName.endsWith('.docx')
      ) {
        const buffer = Buffer.from(file.data, 'base64');
        const extracted = await mammoth.extractRawText({ buffer });
        const docText = (extracted.value || '').trim().slice(0, MAX_TEXT_LENGTH);
        if (docText.length < 20) {
          res.status(400).json({
            error: 'Could not extract enough readable text from this DOCX file. Try pasting the notes directly.',
          });
          return;
        }
        input = `Generate a ${questionCount}-question ${difficulty} multiple-choice quiz strictly grounded in the following document "${safeName}".\n${difficultyGuide[difficulty]}${focusClause}\n\nDocument Content:\n"""\n${docText}\n"""`;
      } else {
        // Plain text / markdown / csv
        const decoded = Buffer.from(file.data, 'base64').toString('utf8').trim().slice(0, MAX_TEXT_LENGTH);
        if (decoded.length < 20) {
          res.status(400).json({
            error: 'The uploaded text file appears to be too short. Please include at least a short paragraph.',
          });
          return;
        }
        input = `Generate a ${questionCount}-question ${difficulty} multiple-choice quiz strictly grounded in the following document "${safeName}".\n${difficultyGuide[difficulty]}${focusClause}\n\nDocument Content:\n"""\n${decoded}\n"""`;
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const ai = getAiClient(apiKey);
    const requestController = new AbortController();
    const timeoutId = setTimeout(() => requestController.abort(), GEMINI_TIMEOUT_MS);
    const onClientClose = () => {
      if (!res.writableEnded) {
        requestController.abort();
      }
    };
    res.on('close', onClientClose);

    const startedAt = Date.now();
    console.log(
      `[api/quizzes/generate] Starting (${mode}, ${difficulty}, ${questionCount} Qs): "${sourceLabel}"`,
    );

    let interaction;
    try {
      interaction = await ai.interactions.create(
        {
          model: 'gemini-helium',
          input,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: {
                  type: 'string',
                  description: 'Concise 2-6 word quiz title describing the subject.',
                },
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      q: {
                        type: 'string',
                        description: 'Clear multiple-choice question prompt.',
                      },
                      options: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'Exactly 4 distinct answer choices.',
                      },
                      answer: {
                        type: 'integer',
                        description: 'Zero-based index (0, 1, 2, or 3) of the correct option.',
                      },
                      explanation: {
                        type: 'string',
                        description: 'Concise explanation of why the correct answer is right.',
                      },
                    },
                    required: ['q', 'options', 'answer', 'explanation'],
                  },
                },
              },
              required: ['title', 'questions'],
            },
          },
        },
        {
          timeout_ms: GEMINI_TIMEOUT_MS,
          maxRetries: 1,
          signal: requestController.signal,
        },
      );
      console.log(
        `[api/quizzes/generate] Completed in ${Date.now() - startedAt}ms for "${sourceLabel}"`,
      );
    } finally {
      clearTimeout(timeoutId);
      res.off('close', onClientClose);
    }

    if (res.writableEnded || requestController.signal.aborted) {
      return;
    }

    const rawOutput = interaction.output_text;
    if (!rawOutput) {
      res.status(502).json({
        error: 'The AI returned an empty response. Please try again.',
      });
      return;
    }

    const parsed = parseJsonSafe(rawOutput);
    const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
    const cleanedQuestions = rawQuestions
      .map((item) => {
        const q = typeof item.q === 'string' ? item.q.trim() : '';
        const options = Array.isArray(item.options)
          ? item.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 4)
          : [];
        const answer = Number.isInteger(item.answer) ? Number(item.answer) : 0;
        const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
        if (!q || options.length !== 4 || answer < 0 || answer > 3 || !explanation) {
          return null;
        }
        return { q, options, answer, explanation };
      })
      .filter((item): item is { q: string; options: string[]; answer: number; explanation: string } => item !== null)
      .slice(0, questionCount);

    if (cleanedQuestions.length === 0) {
      res.status(502).json({
        error: 'Could not construct valid multiple-choice questions from that input. Please try refining your prompt.',
      });
      return;
    }

    res.json({
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim().slice(0, 100)
          : sourceLabel,
      difficulty,
      sourceType: mode,
      sourceLabel,
      questions: cleanedQuestions,
    });
  } catch (err) {
    console.error('[api/quizzes/generate] Error:', err);
    if (res.headersSent || res.writableEnded) {
      return;
    }
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RecallAI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

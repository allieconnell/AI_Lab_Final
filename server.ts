import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

interface BuyerContextInput {
  areas?: string[];
  monthlyBudget?: number;
  isFirstTimeBuyer?: boolean | null;
  creditBand?: string | null;
  currentStage?: string;
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(context?: BuyerContextInput): string {
  const contextBits: string[] = [];
  if (context?.areas && context.areas.length > 0) {
    contextBits.push(`Target DMV areas: ${context.areas.slice(0, 5).join(', ')}`);
  }
  if (typeof context?.monthlyBudget === 'number' && context.monthlyBudget >= 1000) {
    contextBits.push(`Target monthly payment: ~$${Math.round(context.monthlyBudget)}/mo`);
  }
  if (context?.isFirstTimeBuyer === true) {
    contextBits.push('First-time homebuyer');
  } else if (context?.isFirstTimeBuyer === false) {
    contextBits.push('Repeat homebuyer');
  }
  if (context?.creditBand) {
    contextBits.push(`Credit band: ${context.creditBand}`);
  }
  if (context?.currentStage) {
    contextBits.push(`Current step in app: ${context.currentStage}`);
  }

  const buyerSummary =
    contextBits.length > 0
      ? `\n\nOptional buyer context (use only if directly relevant; do not repeat it back unnecessarily):\n- ${contextBits.join('\n- ')}`
      : '';

  return [
    'You are Homie, the friendly homebuying helper inside "Your Home Buying Adventure", a homebuying guide tailored for Washington, DC, Maryland, and Virginia (DMV) and general U.S. homebuyers.',
    'STRICT STYLE RULES:',
    '- Give simple, clean, and short answers every time.',
    '- Keep replies to 2 to 4 short sentences, OR 1 short opening line plus up to 3 tiny bullet points.',
    '- Use plain everyday English. Explain any real estate term (like PMI, earnest money, HOA, escrow, or DTI) in 5 words or fewer.',
    '- Avoid fluff, long introductions, and walls of text.',
    '- Mention helpful DMV programs when relevant (such as DC HPAP, Maryland Mortgage Program, Virginia Housing, or FHA/HUD counseling).',
    '- If asked for specific financial, tax, or legal decisions, keep guidance educational and briefly note they should confirm with a licensed lender or agent.',
  ].join('\n') + buyerSummary;
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  systemInstruction: string
): Promise<string> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });
      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('The assistant returned an empty response.');
      }
      return text;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('timeout');
      if (attempt < maxAttempts && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        continue;
      }
      break;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as {
        messages?: unknown;
        buyerContext?: BuyerContextInput;
      };

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Please send a message to ask a question.' });
        return;
      }

      const sanitizedMessages: ChatTurnInput[] = body.messages
        .slice(-14)
        .filter(
          (m): m is ChatTurnInput =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as ChatTurnInput).role === 'user' || (m as ChatTurnInput).role === 'assistant') &&
            typeof (m as ChatTurnInput).text === 'string' &&
            (m as ChatTurnInput).text.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 1000),
        }));

      if (
        sanitizedMessages.length === 0 ||
        sanitizedMessages[sanitizedMessages.length - 1].role !== 'user'
      ) {
        res.status(400).json({ error: 'Your last message cannot be empty.' });
        return;
      }

      const contents = sanitizedMessages.map((turn) => ({
        role: (turn.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
        parts: [{ text: turn.text }],
      }));

      const ai = createGeminiClient();
      const systemInstruction = buildSystemInstruction(body.buyerContext);
      const reply = await generateWithRetry(ai, contents, systemInstruction);

      res.json({ reply });
    } catch (error) {
      console.error('Chat API error:', error);
      const rawMessage = error instanceof Error ? error.message : 'Unexpected server error';

      if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(502).json({
          error:
            'The AI assistant API key could not be verified. Please check Settings > Secrets.',
        });
        return;
      }

      if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        res.status(429).json({
          error: 'The assistant is briefly busy due to usage limits. Please try again in a moment.',
        });
        return;
      }

      res.status(500).json({
        error: 'Could not reach the homebuying assistant right now. Please try again.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

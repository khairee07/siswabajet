import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.');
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

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  return 'Unexpected server error occurred.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.post('/api/ai/insights', async (req, res) => {
    try {
      const ai = createGeminiClient();
      const { lang = 'en', summary } = req.body as {
        lang?: 'en' | 'bm';
        summary?: {
          monthlyIncome: number;
          commitments: number;
          savingsGoal: number;
          savedThisMonth: number;
          spentThisMonth: number;
          dailySafeToSpend: number;
          daysLeft: number;
          categoryTotals: Record<string, number>;
          recentExpenses: Array<{ description: string; amount: number; category: string }>;
          totalOwed: number;
        };
      };

      const languageLabel = lang === 'bm' ? 'Bahasa Melayu (with natural Malaysian campus terms)' : 'English (with light natural Malaysian campus context)';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate exactly 3 practical, encouraging, and concrete campus budget insights for a Malaysian university student based on this live monthly financial snapshot:
${JSON.stringify(summary ?? {}, null, 2)}

Requirements:
- Write in ${languageLabel}.
- Be specific to the numbers provided (use RM amounts).
- Keep each title under 45 characters and each description under 140 characters.
- Choose an appropriate Material Symbol icon from: skillet, directions_car, savings, restaurant, shopping_cart, bolt, receipt_long, school.
- badgeTone must be one of: "success", "warning", "primary".
- badge should be a concise metric label like "+RM 65/mo", "+18%", or "RM 100 Goal".`,
        config: {
          systemInstruction:
            'You are SiswaBajet AI, a calm, judgment-free personal finance mentor for Malaysian university students (UiTM, UM, UTM, UKM). Give realistic, actionable Malaysian campus advice.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                icon: { type: Type.STRING },
                badge: { type: Type.STRING },
                badgeTone: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['icon', 'badge', 'badgeTone', 'title', 'description'],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const tips = JSON.parse(rawText);
      res.json({ tips: Array.isArray(tips) ? tips.slice(0, 3) : [] });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const ai = createGeminiClient();
      const { message, history = [], lang = 'en', context } = req.body as {
        message: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        lang?: 'en' | 'bm';
        context?: Record<string, unknown>;
      };

      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const historyText = history
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Student' : 'SiswaBajet AI'}: ${m.text}`)
        .join('\n');

      const languageRule =
        lang === 'bm'
          ? 'Reply naturally in Bahasa Melayu (friendly student tone).'
          : 'Reply naturally in clear English (friendly Malaysian campus tone).';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Student Financial Snapshot:
${JSON.stringify(context ?? {}, null, 2)}

Recent Conversation:
${historyText || 'None'}

Student Question: ${message}`,
        config: {
          systemInstruction: `You are SiswaBajet AI, a calm and practical campus budgeting assistant for Malaysian university students. ${languageRule} Always ground your advice in the student's actual RM numbers, safe-to-spend balance, commitments, and housemate group splits. Keep answers concise (3-5 sentences or short bullet points) and encouraging.`,
        },
      });

      res.json({ reply: response.text?.trim() || 'Unable to generate a response right now.' });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  app.post('/api/ai/scan-receipt', async (req, res) => {
    try {
      const ai = createGeminiClient();
      const { imageBase64, mimeType = 'image/jpeg', lang = 'en' } = req.body as {
        imageBase64: string;
        mimeType?: string;
        lang?: 'en' | 'bm';
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Receipt image data is required.' });
        return;
      }

      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: `Extract the Malaysian receipt details in JSON format. Use language=${lang} for notes.
Categorize strictly into one of: "Food & Drink", "Groceries", "Transport", "Utilities".
Detect paymentMethod if visible ("DuitNow QR", "TNG eWallet", "Cash", or "Debit Card"), defaulting to "DuitNow QR".
Extract subtotal, serviceCharge (10% if listed else 0), sst (6% if listed else 0), and total in RM.`,
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a precise Malaysian receipt OCR parser. Extract merchant name, individual line items, subtotal, SST (6%), Service Charge (10%), and grand total in MYR.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              merchant: { type: Type.STRING },
              category: { type: Type.STRING },
              paymentMethod: { type: Type.STRING },
              subtotal: { type: Type.NUMBER },
              serviceCharge: { type: Type.NUMBER },
              sst: { type: Type.NUMBER },
              total: { type: Type.NUMBER },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    amount: { type: Type.NUMBER },
                  },
                  required: ['name', 'amount'],
                },
              },
              notes: { type: Type.STRING },
            },
            required: ['merchant', 'category', 'paymentMethod', 'subtotal', 'serviceCharge', 'sst', 'total', 'items'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ receipt: parsed });
    } catch (err) {
      res.status(500).json({ error: getErrorMessage(err) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SiswaBajet server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import { GoogleGenAI } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

function parseBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return body as Record<string, unknown>;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const { message, history = [], lang = 'en', context } = parseBody(req.body) as {
      message?: string;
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

    res.status(200).json({
      reply: response.text?.trim() || 'Unable to generate a response right now.',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected server error occurred.',
    });
  }
}

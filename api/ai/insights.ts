import { GoogleGenAI, Type } from '@google/genai';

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
    const { lang = 'en', summary } = parseBody(req.body) as {
      lang?: 'en' | 'bm';
      summary?: Record<string, unknown>;
    };

    const languageLabel =
      lang === 'bm'
        ? 'Bahasa Melayu (with natural Malaysian campus terms)'
        : 'English (with light natural Malaysian campus context)';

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
    res.status(200).json({ tips: Array.isArray(tips) ? tips.slice(0, 3) : [] });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected server error occurred.',
    });
  }
}

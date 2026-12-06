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
    const { imageBase64, mimeType = 'image/jpeg', lang = 'en' } = parseBody(req.body) as {
      imageBase64?: string;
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
    res.status(200).json({ receipt: parsed });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected server error occurred.',
    });
  }
}

import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-bill', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const templateHint = typeof req.body?.templateId === 'string' ? req.body.templateId : 'gst-tax-invoice';

      if (!prompt) {
        return res.status(400).json({ error: 'Please enter a description of the bill or invoice to draft.' });
      }
      if (prompt.length > 2500) {
        return res.status(400).json({ error: 'Prompt is too long. Please keep it under 2500 characters.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured. Add your key in Settings > Secrets to use AI bill drafting.',
        });
      }

      const systemInstruction = `You are an expert Indian Chartered Accountant and GST Billing specialist.
Convert the user's natural-language request into a realistic, accurate Indian bill/invoice JSON payload.
Rules:
- Use authentic Indian business names, GSTIN format (15 chars like 27AABCU9603R1ZM), PAN (10 chars), Indian addresses, PIN codes, and Indian State names (e.g., Maharashtra, Karnataka, Delhi, Gujarat, Tamil Nadu, Telangana, Uttar Pradesh, West Bengal, Rajasthan).
- Choose realistic 4-to-8 digit HSN codes (for goods) or 6-digit SAC codes (for services).
- Use realistic Indian GST slabs: 0, 5, 12, 18, or 28.
- If the user implies B2C retail, pharmacy, restaurant, or rent receipt, adapt documentTitle, line items, and tax rates appropriately.
- Keep currency values in INR (numbers only, no currency symbols).
- Today's template context is "${templateHint}".`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentTitle: { type: Type.STRING },
              invoiceNumber: { type: Type.STRING },
              invoiceDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
              dueDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
              placeOfSupply: { type: Type.STRING, description: 'Indian State name' },
              reverseCharge: { type: Type.BOOLEAN },
              seller: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  tagline: { type: Type.STRING },
                  gstin: { type: Type.STRING },
                  pan: { type: Type.STRING },
                  address: { type: Type.STRING },
                  city: { type: Type.STRING },
                  state: { type: Type.STRING },
                  pincode: { type: Type.STRING },
                  phone: { type: Type.STRING },
                  email: { type: Type.STRING },
                },
              },
              buyer: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  gstin: { type: Type.STRING },
                  address: { type: Type.STRING },
                  city: { type: Type.STRING },
                  state: { type: Type.STRING },
                  pincode: { type: Type.STRING },
                  phone: { type: Type.STRING },
                  email: { type: Type.STRING },
                },
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    hsnSac: { type: Type.STRING },
                    qty: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    rate: { type: Type.NUMBER },
                    discountPct: { type: Type.NUMBER },
                    gstRate: { type: Type.NUMBER },
                  },
                },
              },
              notes: { type: Type.STRING },
              terms: { type: Type.STRING },
              bankName: { type: Type.STRING },
              accountNumber: { type: Type.STRING },
              ifsc: { type: Type.STRING },
              upiId: { type: Type.STRING },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      return res.json({ bill: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate bill with Gemini.';
      console.error('Gemini bill generation error:', err);
      return res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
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
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LekhaBill Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

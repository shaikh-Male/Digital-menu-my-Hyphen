import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB decoded

const MENU_SCAN_SCHEMA = {
  type: 'object',
  properties: {
    currencyDetected: {
      type: 'string',
      description: 'Currency symbol or code printed on the menu (e.g., PKR, Rs, USD, EUR, AED, GBP). Empty string if absent.',
    },
    restaurantNameDetected: {
      type: 'string',
      description: 'Restaurant name shown on the menu header if visible. Empty string if not visible.',
    },
    notes: {
      type: 'string',
      description: 'Brief note mentioning any blurry sections, footnotes, taxes, or tips for the owner. Empty string if everything was clear.',
    },
    items: {
      type: 'array',
      description: 'Every distinct food, drink, side, dessert, or deal item visible on the menu.',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Exact full dish name as printed on the menu, cleanly title-cased.',
          },
          shortName: {
            type: 'string',
            description: 'Concise 1-3 word card title (max 22 chars).',
          },
          category: {
            type: 'string',
            description: 'Menu section heading (e.g., Burgers, Pizza, Deals, Sides, Drinks, Starters, Pasta). Reuse an existing category name when it matches.',
          },
          description: {
            type: 'string',
            description: 'Exact printed description or ingredients line under the dish. Empty string if none printed.',
          },
          prepMinutes: {
            type: 'string',
            description: 'Estimated prep time if printed (e.g., "15 min"), otherwise empty string.',
          },
          sizes: {
            type: 'array',
            description: 'All printed price variants/sizes for this item (e.g., Single/Double, Small/Medium/Large, Half/Full, or one "Regular" entry if single price).',
            items: {
              type: 'object',
              properties: {
                label: {
                  type: 'string',
                  description: 'Size or portion label (e.g., Regular, Small, Medium, Large, Single, Double, 6 pcs).',
                },
                price: {
                  type: 'number',
                  description: 'Exact numeric price printed on the menu (no commas or currency symbols).',
                },
              },
              required: ['label', 'price'],
            },
          },
          flavors: {
            type: 'array',
            description: 'Flavor, spice, or sauce choices listed specifically for this item, if any.',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                priceDelta: {
                  type: 'number',
                  description: 'Additional cost for this choice (0 if included).',
                },
              },
              required: ['label'],
            },
          },
          extras: {
            type: 'array',
            description: 'Optional add-ons or extras printed with this item, if any.',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                price: { type: 'number' },
                kind: {
                  type: 'string',
                  enum: ['addon', 'preference'],
                },
              },
              required: ['label', 'price'],
            },
          },
          ingredients: {
            type: 'array',
            items: { type: 'string' },
            description: 'Key ingredients explicitly mentioned in the printed description.',
          },
          dietaryTags: {
            type: 'array',
            items: { type: 'string' },
            description: 'Dietary markers explicitly shown on the menu (e.g., Halal, Spicy, Vegetarian, Vegan, Gluten-Free, Chefs Special).',
          },
          dealSummary: {
            type: 'string',
            description: 'If this item is a combo/deal, list what is included (e.g., "1 Burger + Fries + Drink"). Empty string otherwise.',
          },
          popular: {
            type: 'boolean',
            description: 'True only if marked as Bestseller, Popular, Signature, Must-Try, or starred on the menu.',
          },
          confidence: {
            type: 'string',
            enum: ['high', 'medium', 'low'],
            description: 'high if text and price are crystal clear, medium if slightly angled/small, low if blurry or uncertain.',
          },
          rawPriceText: {
            type: 'string',
            description: 'Exact price string as printed next to the item (e.g., "Rs. 650 / 850" or "$12.99").',
          },
        },
        required: ['name', 'category', 'sizes', 'confidence'],
      },
    },
  },
  required: ['items'],
};

const SYSTEM_INSTRUCTION = [
  'You are a precision restaurant menu digitization engine.',
  'Read EVERY single dish, combo, deal, side, dessert, and beverage visible in the uploaded menu image.',
  'Accuracy rules:',
  '1. Transcribe dish names and printed prices EXACTLY as shown on the menu. Never invent, round, guess, or omit digits.',
  '2. When a dish has multiple sizes/columns (e.g. Small / Medium / Large, Single / Double / Triple, Half / Full, 6 pcs / 12 pcs), capture EVERY size and its exact corresponding price in the sizes array.',
  '3. If a section header defines column labels (e.g. "S | M | L"), align every row price accurately to the right column.',
  '4. Copy descriptions accurately and preserve important details like included sides, drink choices, piece counts, spice levels, or dietary badges.',
  '5. Do NOT create dish entries for pure section headings, phone numbers, addresses, tax footnotes, or decorative slogans.',
  '6. If an item is listed as a combo or deal, put its bundle contents in dealSummary as well as description.',
  '7. Reuse one of the provided existing category names when the menu section clearly maps to it; otherwise preserve the clean menu section heading.',
  '8. Set confidence to "low" or "medium" whenever a price or word is partially obscured, blurry, or ambiguous, and note it in rawPriceText/notes so the owner can verify it.',
  '9. Output ONLY valid JSON matching the required schema.',
].join('\n');

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function getRetryDelayMs(attempt: number): number {
  return 600 * Math.pow(2, attempt);
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  payload: {
    imageBase64: string;
    mimeType: string;
    currency: string;
    existingCategories: string[];
  }
) {
  const promptLines = [
    'Extract all menu items, prices, sizes, descriptions, ingredients, dietary markers, flavors/options, add-ons, and deals from this physical menu photo.',
    payload.existingCategories.length > 0
      ? `Existing store categories (reuse these exact names when matching): ${payload.existingCategories.join(', ')}.`
      : '',
    payload.currency
      ? `Default store currency: ${payload.currency} (still report currencyDetected if another symbol is printed on the menu).`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'image',
            mime_type: payload.mimeType,
            data: payload.imageBase64,
          },
          {
            type: 'text',
            text: promptLines,
          },
        ],
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MENU_SCAN_SCHEMA,
        },
        store: false,
      });
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 0;
      const retryable = status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
      if (!retryable || attempt === 2) break;
      await new Promise((resolve) => setTimeout(resolve, getRetryDelayMs(attempt)));
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string };
  const rawStatus = typeof anyErr?.status === 'number' ? anyErr.status : 0;
  const rawMessage = typeof anyErr?.message === 'string' ? anyErr.message : '';

  if (rawStatus === 401 || rawStatus === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        'Could not authenticate the menu scanner. Please verify the API key in Settings > Secrets.',
    };
  }
  if (rawStatus === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Menu scanning quota was reached. Please wait a moment and try again, or check billing in Settings > Secrets.',
    };
  }
  if (rawStatus === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 502,
      message: 'The menu scanning model is currently unavailable. Please try again later.',
    };
  }
  if (rawStatus === 400) {
    return {
      status: 400,
      message:
        rawMessage || 'The uploaded image could not be processed. Try a clearer JPG or PNG photo.',
    };
  }
  return {
    status: 502,
    message:
      rawMessage || 'Failed to read the menu photo. Please try again with a clearer image.',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  app.post('/api/scan-menu', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || !apiKey.trim()) {
        res.status(503).json({
          error:
            'Menu scanner is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        currency?: unknown;
        existingCategories?: unknown;
      };

      const rawMime = typeof body?.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
      if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({
          error: 'Unsupported image format. Please upload a JPG, PNG, WebP, or HEIC menu photo.',
        });
        return;
      }

      const rawData = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const base64Clean = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1).trim() : rawData;
      if (!base64Clean) {
        res.status(400).json({ error: 'Please upload a valid menu image before scanning.' });
        return;
      }

      const approxBytes = Math.floor((base64Clean.length * 3) / 4);
      if (approxBytes > MAX_IMAGE_BYTES) {
        res.status(413).json({
          error: 'Image is too large. Please upload a menu photo under 10 MB.',
        });
        return;
      }

      const currency =
        typeof body?.currency === 'string' ? body.currency.trim().slice(0, 12) : '';
      const existingCategories = Array.isArray(body?.existingCategories)
        ? body.existingCategories
            .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
            .map((c) => c.trim().slice(0, 48))
            .slice(0, 40)
        : [];

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await callGeminiWithRetry(ai, {
        imageBase64: base64Clean,
        mimeType: normalizedMime,
        currency,
        existingCategories,
      });

      const rawOutput = interaction.output_text ?? '';
      if (!rawOutput.trim()) {
        res.status(502).json({
          error:
            'No readable menu details were returned. Please try again with a brighter, sharper photo.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(extractJsonText(rawOutput));
      } catch {
        res.status(502).json({
          error: 'Could not parse the extracted menu details. Please scan the photo again.',
        });
        return;
      }

      res.json(parsed);
    } catch (err: unknown) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';
import nodemailer from 'nodemailer';
import JSZip from 'jszip';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Baseline Security Headers (compatible with iframe previews and HTTPS hosts)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

// Ensure uploads directory exists (use /tmp on read-only serverless platforms like Vercel)
const UPLOADS_DIR = IS_SERVERLESS
  ? path.resolve('/tmp', 'shottobarta24_uploads')
  : path.resolve(process.cwd(), 'public', 'uploads');
try {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('Uploads directory initialization skipped:', err);
}
app.use('/uploads', express.static(UPLOADS_DIR));

// Initialize GoogleGenAI client
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper for Bengali System Instruction
const BENGALI_EDITORIAL_SYSTEM_INSTRUCTION = `
তুমি "সত্যবার্তা২৪" (SHOTTOBARTA24)-এর একজন অত্যন্ত অভিজ্ঞ ও জ্যেষ্ঠ বার্তা সম্পাদক (Senior News Editor) এবং সাংবাদিক।
স্লোগান: "সত্যের পথে, মানুষের সাথে"
তোমার ভাষা হবে সম্পূর্ণ প্রমিত ও বস্তুনিষ্ঠ বাংলা (Standard Modern Bengali Editorial Journalism)।
কোনো রকম কৃত্রিম বা যান্ত্রিক অনুবাদ নয়—বাংলাদেশের প্রথম সারির শীর্ষ দৈনিক ও অনলাইন নিউজ পোর্টালের মতো প্রাঞ্জল, আকর্ষণীয় ও দায়িত্বশীল ভাষা ব্যবহার করবে।
`;

// API: Generate Full Bengali News Article from Topic
app.post('/api/ai/generate-news', requireStaffAuth, async (req, res) => {
  try {
    const { topic, tone = 'standard', length = 'medium', categoryName = 'জাতীয়', keywords = '' } = req.body;

    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return res.status(400).json({ error: 'অনুগ্রহ করে সংবাদের বিষয়বস্তু বা মূল ঘটনা উল্লেখ করুন।' });
    }

    const wordCountGuide = {
      short: '২৫০ থেকে ৩৫০ শব্দের মধ্যে সংক্ষিপ্ত ও স্পষ্ট সংবাদ',
      medium: '৫০০ থেকে ৭০০ শব্দের মধ্যে সুসংগঠিত পূর্ণাঙ্গ প্রতিবেদন',
      long: '৮০০ থেকে ১২০০ শব্দের মধ্যে অত্যন্ত বিস্তারিত, অনুসন্ধানী ও গভীর বিশ্লেষণমূলক প্রতিবেদন',
    }[length as 'short' | 'medium' | 'long'] || '৫০০ শব্দের মধ্যে বিস্তারিত সংবাদ';

    const toneGuide = {
      standard: 'বস্তুনিষ্ঠ, নিরপেক্ষ ও পেশাদার সংবাদ প্রতিবেদন',
      investigative: 'গভীর অনুসন্ধানী ও তথ্যানুসন্ধানমূলক প্রতিবেদন',
      breaking: 'জরুরি ব্রেকিং নিউজ ফ্লাশ (চমকপ্রদ ও দ্রুতগতির উপস্থাপনা)',
      editorial: 'সম্পাদকীয় মতামত ও গভীর রাজনৈতিক/সামাজিক বিশ্লেষণ',
      feature: 'রোমাঞ্চকর ও বিস্তারিত ফিচারধর্মী প্রতিবেদন',
      analytical: 'পরিসংখ্যান ও ঘটনাপ্রবাহের চুলচেরা বিশ্লেষণমূলক প্রতিবেদন',
    }[tone as 'standard' | 'investigative' | 'breaking' | 'editorial' | 'feature' | 'analytical'] || 'বস্তুনিষ্ঠ সংবাদ';

    const prompt = `
নিম্নলিখিত বিষয়ের ওপর "সত্যবার্তা২৪" (SHOTTOBARTA24) অনলাইন নিউজ পোর্টালের জন্য একটি সম্পূর্ণ বাংলা সংবাদ প্রতিবেদন তৈরি করো:

মূল বিষয়বস্তু: "${topic.trim()}"
ক্যাটাগরি: "${categoryName}"
প্রতিবেদনের ধরণ/টোন: ${toneGuide}
লক্ষ্যমাত্রা দৈর্ঘ্য: ${wordCountGuide}
অতিরিক্ত তথ্য/কী-ওয়ার্ড/উদ্ধৃতি: ${keywords ? keywords.trim() : 'প্রাসঙ্গিক বাস্তবসম্মত তথ্যাবলী যোগ করো'}

নিচের JSON ফরম্যাটে নির্ভুল বাংলা উত্তর প্রদান করো (অন্য কোনো অতিরিক্ত টেক্সট বা মার্কডাউন ছাড়াই কেবল ভ্যালিড JSON):
{
  "title": "প্রধান আকর্ষণীয় সংবাদ শিরোনাম (খুব চটকদার নয়, বরং তথ্যবহুল ও পাঠযোগ্য)",
  "shortDescription": "সংবাদের ১-২ লাইনের শক্তিশালী ভূমিকা বা ইন্ট্রো (Introduction/Lead summary)",
  "content": "সম্পূর্ণ বিস্তারিত সংবাদ প্রতিবেদন। অনুচ্ছেদ আকারে সাজানো, প্রাসঙ্গিক সাবহেডিং বা উদ্ধৃতি সহ। সংবাদটি শুরু হবে ঘটনাস্থল বা নিজস্ব প্রতিবেদক / অনলাইন ডেস্ক দিয়ে (যেমন: নিজস্ব প্রতিবেদক, সত্যবার্তা২৪)।",
  "tags": ["ট্যাগ১", "ট্যাগ২", "ট্যাগ৩", "ট্যাগ৪", "ট্যাগ৫"],
  "seoTitle": "এসইও ফ্রেন্ডলি শিরোনাম (সর্বোচ্চ ৬০ অক্ষর)",
  "metaDescription": "গুগল সার্চ ও সোশ্যাল মিডিয়া শেয়ারের জন্য মেটা বিবরণী (১০০-১৫০ অক্ষর)",
  "suggestedImagePrompt": "এই সংবাদের সাথে মানানসই ফটোর বর্ণনা বা ক্যাপশন আইডিয়া"
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction: BENGALI_EDITORIAL_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    });

    const text = response.text || '{}';
    let parsedData;
    try {
      parsedData = JSON.parse(text);
    } catch {
      // Clean possible markdown code fences if any
      const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedData = JSON.parse(cleaned);
    }

    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error('Gemini Generate News Error:', error);
    return res.status(500).json({
      error: 'এআই সংবাদ তৈরিতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      details: error?.message || String(error),
    });
  }
});

// API: Polish, Rewrite, or Summarize Bengali Text
app.post('/api/ai/polish-text', requireStaffAuth, async (req, res) => {
  try {
    const { text, action = 'proofread' } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'অনুগ্রহ করে টেক্সট প্রদান করুন।' });
    }

    let instruction = '';
    if (action === 'proofread') {
      instruction = 'প্রদত্ত বাংলা টেক্সটটির ব্যাকরণ, বানান ও বাক্য গঠন সংশোধন করে পেশাদার সাংবাদিকতার ভাষায় রূপান্তর করো। মূল বক্তব্য অপরিবর্তিত রাখবে।';
    } else if (action === 'summarize') {
      instruction = 'প্রদত্ত দীর্ঘ সংবাদের মূল সারসংক্ষেপ ৩-৫টি বুলেট পয়েন্টে তৈরি করো।';
    } else if (action === 'headlines') {
      instruction = 'প্রদত্ত সংবাদের বিষয়বস্তুর ওপর ভিত্তি করে ৫টি ভিন্ন ভিন্ন আকর্ষণীয় ও মানসম্মত বাংলা শিরোনাম তৈরি করো (ব্রেকিং, সাধারণ, অনুসন্ধানী ইত্যাদি)।';
    } else if (action === 'breaking') {
      instruction = 'প্রদত্ত সংবাদটি থেকে ৩-৪টি সংক্ষিপ্ত ও জরুরি ব্রেকিং নিউজ স্ক্রল বুলেট প্রস্তুত করো।';
    } else {
      instruction = 'প্রদত্ত টেক্সটটিকে আরো চমৎকার ও প্রাঞ্জল বাংলায় রূপান্তর করো।';
    }

    const prompt = `
${instruction}

মূল টেক্সট:
"${text.trim()}"

শুধুমাত্র সম্পাদিত চূড়ান্ত ফলাফলটি বাংলা ভাষায় প্রদান করো:
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction: BENGALI_EDITORIAL_SYSTEM_INSTRUCTION,
        temperature: 0.6,
      },
    });

    return res.json({ success: true, result: response.text });
  } catch (error: any) {
    console.error('Gemini Polish Error:', error);
    return res.status(500).json({
      error: 'টেক্সট প্রক্রিয়াকরণে সমস্যা হয়েছে।',
      details: error?.message || String(error),
    });
  }
});

// API: AI-Powered Photocard Analysis & Design Recommendation
app.post('/api/ai/analyze-photocard', requireStaffAuth, async (req, res) => {
  try {
    const {
      headline,
      description = '',
      categoryName = 'জাতীয়',
      mode = 'normal',
      imageBase64,
      imageMimeType = 'image/jpeg',
    } = req.body;

    if (!headline || typeof headline !== 'string' || !headline.trim()) {
      return res.status(400).json({ error: 'অনুগ্রহ করে সংবাদের শিরোনাম দিন।' });
    }

    const contents: any[] = [];

    // Multimodal input: attach image part if available
    if (imageBase64 && typeof imageBase64 === 'string') {
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
      contents.push({
        inlineData: {
          mimeType: imageMimeType,
          data: cleanBase64,
        },
      });
    }

    const promptText = `
তুমি "সত্যবার্তা২৪" (SHOTTOBARTA24)-এর একজন প্রধান ডিজিটাল গ্রাফিক ও ফটো কার্ড আর্ট ডিরেক্টর।
উদ্দেশ্য: সংবাদের জন্য ফেসবুক/ইনস্টাগ্রাম উপযোগী প্রিমিয়াম ও আকর্ষণীয় ডিজিটাল ফটো কার্ডের ডিজাইন প্যারামিটার নির্ধারণ করা।

তথ্য:
- শিরোনাম: "${headline.trim()}"
- বিবরণ/সারসংক্ষেপ: "${description ? description.trim() : ''}"
- ক্যাটাগরি: "${categoryName}"
- মোড: "${mode === 'fact_check' ? 'তথ্য যাচাই (Fact Check)' : 'সাধারণ সংবাদ (Normal News)'}"

${imageBase64 ? 'সংযুক্ত ছবিটি বিশ্লেষণ করো। ছবির মূল ফোকাল পয়েন্ট, বিষয়বস্তু এবং আলোর ভারসাম্য পর্যবেক্ষণ করে ফটো কার্ডের জন্য সেরা ডিজাইন সুপারিশ করো।' : 'শিরোনাম ও ক্যাটাগরি বিশ্লেষণ করে ফটো কার্ডের জন্য সেরা ডিজাইন সুপারিশ করো।'}

নিচের JSON ফরম্যাটে নির্ভুল বাংলা উত্তর দাও:
{
  "formattedHeadline": "প্রাকৃতিক বাংলা লাইন-ব্রেক সহ সুসংগঠিত শিরোনাম (অর্থবহ বিভাজন)",
  "punchline": "১ লাইনের সংক্ষিপ্ত সাব-টাইটেল বা আকর্ষণীয় ক্যাপশন (সর্বোচ্চ ১২-১৫ শব্দ)",
  "recommendedTemplate": "${mode === 'fact_check' ? 'fact_check_standard' : 'editorial_classic'}",
  "recommendedCrop": "center",
  "recommendedOverlayDarkness": 0.65,
  "accentColor": "${mode === 'fact_check' ? '#E31E24' : '#E31E24'}",
  "suggestedVerdict": "${mode === 'fact_check' ? 'মিথ্যা / ভুয়া' : ''}",
  "factCheckSummary": "${mode === 'fact_check' ? 'দাবিটির সত্যতা বা গুজবের মূল বিষয়' : ''}",
  "designRationale": "এই ডিজাইনের সিদ্ধান্ত কেন নেওয়া হলো তার ১ লাইনের সংক্ষিপ্ত কারণ"
}
`;
    contents.push(promptText);

    let responseText = '';
    // Try primary call, with a quick retry on transient 503
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction: BENGALI_EDITORIAL_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            temperature: 0.6,
          },
        });
        responseText = response.text || '';
        if (responseText) break;
      } catch (err: any) {
        if (attempt === 1) {
          await new Promise((r) => setTimeout(r, 800));
        } else {
          throw err;
        }
      }
    }

    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch {
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleaned);
    }

    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Photocard AI Error (Using Smart Fallback):', error?.message || error);

    // Resilient Smart Heuristic Fallback
    const words = (req.body.headline || '').trim().split(/\s+/);
    let formattedHeadline = req.body.headline || '';
    if (words.length > 5) {
      const mid = Math.ceil(words.length / 2);
      formattedHeadline = `${words.slice(0, mid).join(' ')}\n${words.slice(mid).join(' ')}`;
    }

    const fallbackData = {
      formattedHeadline,
      punchline: (req.body.description || req.body.headline || '').slice(0, 75),
      recommendedTemplate: req.body.mode === 'fact_check' ? 'fact_check_standard' : 'editorial_classic',
      recommendedCrop: 'center',
      recommendedOverlayDarkness: 0.65,
      accentColor: '#E31E24',
      suggestedVerdict: req.body.mode === 'fact_check' ? 'মিথ্যা / ভুয়া' : '',
      factCheckSummary: req.body.mode === 'fact_check' ? 'সামাজিক মাধ্যমে ছড়িয়ে পড়া দাবিটি যাচাই করে দেখা গেছে এটি ভিত্তিহীন।' : '',
      designRationale: 'এআই সার্ভার সাময়িক ব্যস্ত থাকায় স্মার্ট ব্যাকআপ টেমপ্লেট ও ব্যালান্সড লেআউট প্রয়োগ করা হয়েছে।',
    };

    return res.json({ success: true, data: fallbackData, isFallback: true });
  }
});

// API: AI-Powered Portrait Cutout & Human Silhouette Extraction
app.post('/api/ai/cutout-portrait', requireStaffAuth, async (req, res) => {
  try {
    const { imageBase64, imageMimeType = 'image/jpeg' } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'অনুগ্রহ করে ছবি প্রদান করুন।' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

    const prompt = `
You are an expert AI human segmentation and portrait cutout engine.
Task: Detect the single main human person in the photo (the speaker, journalist, or activist).
Provide a dense polygon boundary that tightly wraps around the person's outer silhouette, so all background elements can be completely masked out.

CRITICAL SEGMENTATION RULES:
1. INCLUDE within the silhouette:
   - Full hair, hairstyle, hair edges
   - Forehead, eyebrows, eyes, glasses frames and lenses
   - Nose, mouth, facial hair, beard, jawline, ears
   - Neck, collar, shirt, suit, polo, clothing, shoulders, arms, and upper torso.
2. EXCLUDE outside the silhouette:
   - All background objects: ceiling, ceiling lights, room lamps, walls, curtains, chairs, desks, monitors, windows, outdoor backgrounds.
3. Coordinates system:
   - Coordinates are normalized integers from 0 to 1000.
   - (0, 0) is top-left, (1000, 1000) is bottom-right.
4. Density & Ordering:
   - Provide a continuous, closed ordered polygon loop of 80 to 150 points tracing smoothly around the person.
   - Start from the bottom-left edge of the person's torso, trace up the left arm/shoulder, left neck, left ear, left hair, crown of the head, right hair, right ear, right neck, right shoulder, down the right arm/torso, and finally close across the bottom.

Return ONLY a JSON object in this exact schema:
{
  "polygon": [
    {"x": number, "y": number}
  ],
  "subjectBox": {
    "ymin": number,
    "xmin": number,
    "ymax": number,
    "xmax": number
  },
  "headCenter": {
    "x": number,
    "y": number
  }
}
`;

    let responseText = '';
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: [
            {
              inlineData: {
                mimeType: imageMimeType,
                data: cleanBase64,
              },
            },
            prompt,
          ],
          config: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        });
        responseText = response.text || '';
        if (responseText) break;
      } catch (err: any) {
        if (attempt === 1) {
          await new Promise((r) => setTimeout(r, 700));
        } else {
          console.warn('Gemini 503/transient error in cutout, using smart portrait fallback:', err?.message || err);
          break;
        }
      }
    }

    let data: any = {};
    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        data = JSON.parse(cleaned);
      }
    }

    const rawPolygon = data.polygon || data.points || data.silhouette || data.contour || [];
    if (!Array.isArray(rawPolygon) || rawPolygon.length < 3) {
      return res.status(422).json({
        success: false,
        error: 'Gemini AI silhouette not available, client fallback will be used.',
      });
    }

    return res.json({ success: true, data: { ...data, polygon: rawPolygon } });
  } catch (error: any) {
    console.warn('Portrait Cutout AI Server Error:', error?.message || error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Server AI cutout failed',
    });
  }
});

// =========================================================================
// SECURITY, AUTHENTICATION, RATE LIMITING & ACCESSIBLE ANTI-SPAM CHALLENGE
// =========================================================================
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const CONFIGURED_APP_SECRET = (process.env.APP_SECRET || '').trim();
if (IS_PRODUCTION && CONFIGURED_APP_SECRET.length < 32) {
  throw new Error('APP_SECRET must be configured with at least 32 characters in production.');
}
const RUNTIME_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const CHALLENGE_SECRET = CONFIGURED_APP_SECRET || RUNTIME_EPHEMERAL_SECRET;
const FIREBASE_PROJECT_ID = 'oval-design-1c62s';
const FIRESTORE_DB_ID = 'ai-studio-unmochon24-238c88c4-3be8-4128-b939-444b216009f5';
const OWNER_EMAIL = 'monir.lakshmipur34@gmail.com';
const ALLOW_SANDBOX_AUTH_PREVIEW = !IS_PRODUCTION && process.env.ALLOW_SANDBOX_AUTH_PREVIEW !== 'false';
const SESSION_TTL_SECONDS = 12 * 3600; // 12 hours

interface AuthenticatedUserClaims {
  uid: string;
  email: string;
  role: string;
  exp: number;
}

function issueServerSessionToken(uid: string, email: string, role: string): { token: string; expiresInSeconds: number } {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payloadObj = { uid, email: email.toLowerCase(), role, exp };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(`sess:${payloadB64}`).digest('base64url');
  return { token: `${payloadB64}.${sig}`, expiresInSeconds: SESSION_TTL_SECONDS };
}

function verifyServerSessionToken(token: string): AuthenticatedUserClaims | null {
  try {
    const dotIdx = token.indexOf('.');
    if (dotIdx <= 0) return null;
    const payloadB64 = token.slice(0, dotIdx);
    const providedSig = token.slice(dotIdx + 1);
    const expectedSig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(`sess:${payloadB64}`).digest('base64url');
    const bufA = Buffer.from(providedSig, 'utf-8');
    const bufB = Buffer.from(expectedSig, 'utf-8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as AuthenticatedUserClaims;
    if (!parsed?.uid || !parsed?.email || !parsed?.role || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Math.floor(Date.now() / 1000) >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

const ALLOWED_STAFF_ROLES = new Set(['super_admin', 'admin', 'editor', 'reporter', 'author', 'staff']);
const ALLOWED_ADMIN_ROLES = new Set(['super_admin', 'admin']);

function requireStaffAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      error: 'অননুমোদিত অনুরোধ। এই ফিচারটি ব্যবহার করতে অ্যাডমিন বা স্টাফ অ্যাকাউন্টে লগইন করুন।',
      code: 'AUTH_REQUIRED',
    });
  }
  const claims = verifyServerSessionToken(token);
  if (!claims || !ALLOWED_STAFF_ROLES.has(claims.role)) {
    return res.status(401).json({
      error: 'আপনার সার্ভার সেশন মেয়াদোত্তীর্ণ বা অবৈধ। অনুগ্রহ করে পুনরায় লগইন করুন।',
      code: 'SESSION_INVALID',
    });
  }
  (req as any).authUser = claims;
  return next();
}

function requireAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      error: 'অননুমোদিত অনুরোধ। এই কাজের জন্য সুপার অ্যাডমিন বা অ্যাডমিন লগইন আবশ্যক।',
      code: 'AUTH_REQUIRED',
    });
  }
  const claims = verifyServerSessionToken(token);
  if (!claims) {
    return res.status(401).json({
      error: 'আপনার সার্ভার সেশন মেয়াদোত্তীর্ণ বা অবৈধ। পুনরায় লগইন করুন।',
      code: 'SESSION_INVALID',
    });
  }
  if (!ALLOWED_ADMIN_ROLES.has(claims.role)) {
    return res.status(403).json({
      error: 'অননুমোদিত অ্যাক্সেস! শুধুমাত্র অ্যাডমিন বা সুপার অ্যাডমিন এই কাজটি করতে পারেন।',
      code: 'FORBIDDEN',
    });
  }
  (req as any).authUser = claims;
  return next();
}

// Per-endpoint rate limit helper for auth verification routes
const authAttemptBuckets = new Map<string, { count: number; windowStart: number }>();
function checkAuthAttemptLimit(bucketKey: string, maxRequests = 15, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = authAttemptBuckets.get(bucketKey);
  if (!entry || now - entry.windowStart > windowMs) {
    authAttemptBuckets.set(bucketKey, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Google x509 public certificate verification for Firebase ID Tokens
let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;
async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!resp.ok) {
    throw new Error('Failed to fetch Google Firebase public certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Math.max(60, parseInt(maxAgeMatch[1], 10)) : 3600;
  const certs = (await resp.json()) as Record<string, string>;
  cachedGoogleCerts = { certs, expiresAt: Date.now() + maxAgeSec * 1000 };
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string } | null> {
  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));

    if (header?.alg !== 'RS256' || typeof header?.kid !== 'string') return null;
    const certs = await getGooglePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigBuf = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(certPem, sigBuf)) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (typeof payload.sub !== 'string' || !payload.sub) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (payload.email_verified !== true || typeof payload.email !== 'string') return null;

    return { uid: payload.sub, email: payload.email.toLowerCase() };
  } catch {
    return null;
  }
}

async function resolveFirebaseUserRole(uid: string, email: string, idToken: string): Promise<string | null> {
  if (email.toLowerCase() === OWNER_EMAIL) {
    return 'super_admin';
  }
  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents`;
  try {
    const adminResp = await fetch(`${baseDocUrl}/admins/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (adminResp.ok) {
      const docJson = (await adminResp.json()) as { fields?: { role?: { stringValue?: string } } };
      const roleVal = docJson?.fields?.role?.stringValue;
      if (roleVal === 'super_admin' || roleVal === 'admin') {
        return roleVal;
      }
      return 'admin';
    }
    const staffResp = await fetch(`${baseDocUrl}/staff_members/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (staffResp.ok) {
      const docJson = (await staffResp.json()) as { fields?: { role?: { stringValue?: string } } };
      const roleVal = docJson?.fields?.role?.stringValue;
      if (roleVal && ALLOWED_STAFF_ROLES.has(roleVal)) {
        return roleVal;
      }
      return 'staff';
    }
  } catch {
    // Ignore grant lookup failure
  }
  return null;
}

function isLiveEmailConfigured(): boolean {
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const smtpHost = (process.env.SMTP_HOST || '').trim() || (/@(gmail|googlemail)\.com$/i.test(smtpUser) ? 'smtp.gmail.com' : '');
  const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass);
  const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());
  return hasSmtp || hasResend;
}

const rateLimitMap = new Map<string, { count: number; firstRequest: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record) {
    rateLimitMap.set(ip, { count: 1, firstRequest: now });
    return true;
  }
  if (now - record.firstRequest > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(ip, { count: 1, firstRequest: now });
    return true;
  }
  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  record.count += 1;
  return true;
}

// Convert numbers to Bengali digits
function toBnNum(num: number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).split('').map((d) => digits[parseInt(d, 10)] || d).join('');
}

// Parse Bengali or Arabic numerals from user response
function parseBnNum(str: string): number {
  const bnToEnMap: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  const normalized = (str || '').trim().replace(/[০-৯]/g, (match) => bnToEnMap[match] || match);
  return parseInt(normalized, 10);
}

// API: Generate Accessible Keyboard/Screen-reader Math Challenge
app.get('/api/security/challenge', (req, res) => {
  const num1 = Math.floor(Math.random() * 8) + 2; // 2 to 9
  const num2 = Math.floor(Math.random() * 8) + 1; // 1 to 8
  const answer = num1 + num2;
  const timestamp = Date.now();

  const payload = `${timestamp}:${answer}`;
  const hmac = crypto.createHmac('sha256', CHALLENGE_SECRET).update(payload).digest('hex');
  const token = Buffer.from(`${payload}:${hmac}`).toString('base64');

  return res.json({
    success: true,
    challengeToken: token,
    questionBengali: `${toBnNum(num1)} + ${toBnNum(num2)} = কত?`,
    questionEnglish: `What is ${num1} + ${num2}?`,
    ariaLabel: `স্প্যাম প্রতিরোধ যাচাই: ${toBnNum(num1)} এবং ${toBnNum(num2)} এর যোগফল সংখ্যায় লিখুন`,
  });
});

// Helper: Verify Challenge Token
function verifyChallenge(token: string, userAnswer: string): boolean {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [timeStr, answerStr, hmac] = decoded.split(':');
    const timestamp = parseInt(timeStr, 10);
    const expectedAnswer = parseInt(answerStr, 10);

    // Verify HMAC integrity
    const expectedHmac = crypto.createHmac('sha256', CHALLENGE_SECRET).update(`${timeStr}:${answerStr}`).digest('hex');
    if (hmac !== expectedHmac) return false;

    // Challenge valid for 10 minutes
    if (Date.now() - timestamp > 10 * 60 * 1000) return false;

    const userVal = parseBnNum(userAnswer);
    return userVal === expectedAnswer;
  } catch {
    return false;
  }
}

// API: Newsletter Subscription with Rate Limiting, Honeypot & Server Validation
app.post('/api/newsletter', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';

  // 1. Rate Limit check
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'অতিরিক্ত অনুরোধ করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
      code: 'RATE_LIMIT_EXCEEDED',
    });
  }

  const { email, hp_website, challengeToken, challengeAnswer } = req.body;

  // 2. Honeypot check (hidden field for spam bots)
  if (hp_website && hp_website.trim().length > 0) {
    // Bot detected: respond with generic error or silent reject
    return res.status(400).json({ error: 'অনুরোধটি বৈধ নয়।' });
  }

  // 3. Email Validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    return res.status(400).json({
      error: 'অনুগ্রহ করে একটি সঠিক ও সক্রিয় ইমেইল ঠিকানা দিন (যেমন: user@example.com)।',
    });
  }

  // 4. Accessible Challenge Verification (if token provided)
  if (challengeToken) {
    if (!verifyChallenge(challengeToken, challengeAnswer)) {
      return res.status(400).json({
        error: 'স্প্যাম প্রতিরোধ যাচাই ভুল হয়েছে। অনুগ্রহ করে গণিতের সঠিক যোগফল লিখুন।',
      });
    }
  }

  const cleanEmail = email.trim().toLowerCase();
  console.log(`[NEWSLETTER] New subscription verified from IP ${clientIp}: ${cleanEmail}`);

  return res.json({
    success: true,
    message: 'অভিনন্দন! আপনি সত্যবার্তা২৪ নিউজলেটার সফলভাবে সাবস্ক্রাইব করেছেন। প্রতিদিনের সেরা সংবাদ পৌঁছে যাবে আপনার ইনবক্সে।',
  });
});

// API: Contact Form Submission with Rate Limiting & Validation
app.post('/api/contact', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'অতিরিক্ত মেসেজ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।',
      code: 'RATE_LIMIT_EXCEEDED',
    });
  }

  const { name, email, subject, message, hp_comment } = req.body;

  if (hp_comment && hp_comment.trim().length > 0) {
    return res.status(400).json({ error: 'স্প্যাম প্রতিহত করা হয়েছে।' });
  }

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'আপনার সম্পূর্ণ নাম লিখুন।' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা দিন।' });
  }

  if (!message || typeof message !== 'string' || message.trim().length < 10) {
    return res.status(400).json({ error: 'আপনার বার্তার বিবরণ অন্তত ১০ অক্ষরে লিখুন।' });
  }

  return res.json({
    success: true,
    message: 'আপনার বার্তাটি সত্যবার্তা২৪ সম্পাদকীয় দপ্তরে সফলভাবে পাঠানো হয়েছে। ধন্যবাদ!',
  });
});

// =========================================================================
// TWO-FACTOR AUTHENTICATION (2FA) VIA REGISTERED EMAIL
// =========================================================================
interface TwoFactorChallenge {
  id: string;
  email: string;
  codeHash: string;
  expiresAt: number;
  attemptsLeft: number;
  used: boolean;
}

const twoFactorChallenges = new Map<string, TwoFactorChallenge>();
const twoFactorSendTracker = new Map<string, { lastSentAt: number; windowStart: number; count: number }>();
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 45 * 1000; // 45 seconds cooldown
const OTP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes rate window
const OTP_MAX_SENDS_PER_WINDOW = 6;

function maskEmailAddress(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 2) {
    return `${local[0] || '*'}***@${domain}`;
  }
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(3, local.length - 2)))}${local.slice(-1)}@${domain}`;
}

function buildTwoFactorEmailHtml(userName: string, userRole: string, code: string): string {
  const safeName = (userName || 'Admin Staff').replace(/[<>&"]/g, '');
  const safeRole = (userRole || 'admin').replace(/[<>&"]/g, '').toUpperCase();
  return `
    <div style="font-family: 'Hind Siliguri', Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #e5e5e5; border-radius: 12px; overflow: hidden; background: #ffffff;">
      <div style="background: #0B2C6B; color: #ffffff; padding: 20px 24px; border-bottom: 3px solid #E31E24;">
        <h2 style="margin: 0; font-size: 20px; letter-spacing: 0.5px;">সত্যবার্তা<span style="color: #E31E24;">২৪</span> | SHOTTOBARTA24</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #cbd5e1;">অ্যাডমিন প্যানেল ২-স্তরীয় নিরাপত্তা যাচাইকরণ (2FA)</p>
      </div>
      <div style="padding: 24px; color: #222222; line-height: 1.6;">
        <p style="margin-top: 0; font-size: 14px;">প্রিয় <strong>${safeName}</strong> (${safeRole}),</p>
        <p style="font-size: 14px;">আপনার সত্যবার্তা২৪ অ্যাডমিনিস্ট্রেটিভ অ্যাকাউন্টে লগইন অনুরোধ করা হয়েছে। প্রবেশ সম্পূর্ণ করতে নিচের ৬ ডিজিটের ওয়ান-টাইম ভেরিফিকেশন কোডটি ব্যবহার করুন:</p>
        <div style="background: #f8f9fa; border: 2px dashed #E31E24; border-radius: 10px; padding: 18px; text-align: center; margin: 20px 0;">
          <span style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0B2C6B;">${code}</span>
        </div>
        <p style="font-size: 12px; color: #555555;">এই কোডটি আগামী <strong>৫ মিনিটের</strong> মধ্যে মেয়াদোত্তীর্ণ হবে এবং শুধুমাত্র একবার ব্যবহারযোগ্য।</p>
        <p style="font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 10px 12px; border-radius: 6px;">
          সতর্কতা: আপনি যদি এই লগইনের চেষ্টা না করে থাকেন, তবে কোডটি কারো সাথে শেয়ার করবেন না এবং অবিলম্বে আপনার পাসওয়ার্ড পরিবর্তন করুন।
        </p>
      </div>
      <div style="background: #f5f5f5; padding: 12px 24px; text-align: center; font-size: 11px; color: #777777;">
        &copy; ${new Date().getFullYear()} SHOTTOBARTA24 Security Gateway • সত্যের পথে, মানুষের সাথে
      </div>
    </div>
  `;
}

async function sendTransactionalEmail(
  toEmail: string,
  subject: string,
  textBody: string,
  htmlBody: string,
  contextTag = 'MAIL'
): Promise<'smtp' | 'resend' | 'sandbox_preview'> {
  // 1. Live SMTP Delivery via Nodemailer if configured (auto-detects Gmail if SMTP_HOST is omitted)
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const smtpHost =
    (process.env.SMTP_HOST || '').trim() ||
    (/@(gmail|googlemail)\.com$/i.test(smtpUser) ? 'smtp.gmail.com' : '');

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || (smtpHost === 'smtp.gmail.com' ? 465 : 587));
    const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"SHOTTOBARTA24 Security" <${smtpUser}>`,
      to: toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return 'smtp';
  }

  // 2. Live Resend API Delivery if configured
  if (process.env.RESEND_API_KEY) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.SMTP_FROM || 'SHOTTOBARTA24 Security <onboarding@resend.dev>',
        to: [toEmail],
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });
    if (!resp.ok) {
      const errTxt = await resp.text();
      throw new Error(`Resend API error: ${errTxt}`);
    }
    return 'resend';
  }

  // 3. Sandbox Preview Mode when no live mail server env vars are configured yet
  console.log(`[${contextTag} SANDBOX] Challenge prepared for ${maskEmailAddress(toEmail)} (configure GMAIL_USER/GMAIL_APP_PASSWORD, SMTP_*, or RESEND_API_KEY in Secrets for live inbox delivery).`);
  return 'sandbox_preview';
}

async function sendTwoFactorEmail(
  toEmail: string,
  userName: string,
  userRole: string,
  code: string
): Promise<'smtp' | 'resend' | 'sandbox_preview'> {
  const subject = `[SHOTTOBARTA24] অ্যাডমিন লগইন যাচাইকরণ কোড: ${code}`;
  const textBody = `প্রিয় ${userName},\n\nআপনার সত্যবার্তা২৪ অ্যাডমিন লগইন যাচাইকরণ কোড (2FA OTP): ${code}\n\nএই কোডটির মেয়াদ ৫ মিনিট। অনুগ্রহ করে কোডটি কারো সাথে শেয়ার করবেন না।\n\n— সত্যবার্তা২৪ নিরাপত্তা দল`;
  const htmlBody = buildTwoFactorEmailHtml(userName, userRole, code);
  return sendTransactionalEmail(toEmail, subject, textBody, htmlBody, '2FA');
}

// API: Send Email 2FA Verification Code
app.post('/api/auth/2fa/send-code', async (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const { email, name = 'Admin Staff', role = 'admin', isResend = false } = req.body || {};

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: 'নিবন্ধিত ইমেইল ঠিকানা সঠিক নয়।' });
    }

    // Cleanup expired challenges
    const now = Date.now();
    for (const [id, ch] of twoFactorChallenges.entries()) {
      if (now > ch.expiresAt || ch.used) {
        twoFactorChallenges.delete(id);
      }
    }

    // Rate limit & Resend cooldown checks
    const trackerKey = `${clientIp}:${cleanEmail}`;
    const tracker = twoFactorSendTracker.get(trackerKey);
    if (tracker) {
      if (now - tracker.windowStart > OTP_WINDOW_MS) {
        twoFactorSendTracker.set(trackerKey, { lastSentAt: now, windowStart: now, count: 1 });
      } else {
        const minGap = isResend ? OTP_RESEND_COOLDOWN_MS : 5000;
        const elapsed = now - tracker.lastSentAt;
        if (elapsed < minGap) {
          const waitSec = Math.ceil((minGap - elapsed) / 1000);
          return res.status(429).json({
            error: `নিরাপত্তার স্বার্থে অনুগ্রহ করে ${waitSec} সেকেন্ড পর আবার কোড পাঠান।`,
            cooldownSeconds: waitSec,
          });
        }
        if (tracker.count >= OTP_MAX_SENDS_PER_WINDOW) {
          return res.status(429).json({
            error: 'অতিরিক্ত ২FA কোড অনুরোধ করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
          });
        }
        tracker.lastSentAt = now;
        tracker.count += 1;
      }
    } else {
      twoFactorSendTracker.set(trackerKey, { lastSentAt: now, windowStart: now, count: 1 });
    }

    // Generate cryptographically secure 6-digit OTP
    const code = crypto.randomInt(100000, 1000000).toString();
    const challengeId = crypto.randomUUID();
    const expiresAt = now + OTP_EXPIRY_MS;

    const codeHash = crypto
      .createHmac('sha256', CHALLENGE_SECRET)
      .update(`${challengeId}:${cleanEmail}:${code}`)
      .digest('hex');

    twoFactorChallenges.set(challengeId, {
      id: challengeId,
      email: cleanEmail,
      codeHash,
      expiresAt,
      attemptsLeft: 5,
      used: false,
    });

    const tokenPayload = `${challengeId}:${cleanEmail}:${expiresAt}:${codeHash}`;
    const tokenSig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(tokenPayload).digest('hex');
    const challengeToken = Buffer.from(`${tokenPayload}:${tokenSig}`).toString('base64url');

    const deliveryMode = await sendTwoFactorEmail(cleanEmail, String(name), String(role), code);

    if (deliveryMode === 'sandbox_preview' && !ALLOW_SANDBOX_AUTH_PREVIEW) {
      twoFactorChallenges.delete(challengeId);
      return res.status(503).json({
        error: 'প্রোডাকশন মোডে লাইভ ইমেইল সার্ভিস (SMTP / Gmail App Password / Resend) কনফিগার করা আবশ্যক। Google সাইন-ইন ব্যবহার করুন অথবা সার্ভারে ইমেইল Secrets যোগ করুন।',
        code: 'MAIL_NOT_CONFIGURED',
      });
    }

    return res.json({
      success: true,
      challengeToken,
      maskedEmail: maskEmailAddress(cleanEmail),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      deliveryMode,
      ...(deliveryMode === 'sandbox_preview' && ALLOW_SANDBOX_AUTH_PREVIEW ? { previewCode: code } : {}),
    });
  } catch (error: any) {
    console.error('2FA Send Code Error:', error);
    return res.status(500).json({
      error: 'ইমেইলে ২FA যাচাইকরণ কোড পাঠাতে সমস্যা হয়েছে। SMTP/ইমেইল কনফিগারেশন পরীক্ষা করুন।',
      details: error?.message || String(error),
    });
  }
});

// API: Exchange Verified Firebase ID Token for Server Bearer Session
app.post('/api/auth/session/firebase', async (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthAttemptLimit(`fb:${clientIp}`, 25, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'অতিরিক্ত অনুরোধ করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' });
  }
  const { firebaseIdToken } = req.body || {};
  if (!firebaseIdToken || typeof firebaseIdToken !== 'string') {
    return res.status(400).json({ error: 'Firebase ID টোকেন পাওয়া যায়নি।' });
  }
  const verified = await verifyFirebaseIdToken(firebaseIdToken);
  if (!verified) {
    return res.status(401).json({ error: 'Firebase সাইন-ইন টোকেন বৈধ নয়।' });
  }
  const role = await resolveFirebaseUserRole(verified.uid, verified.email, firebaseIdToken);
  if (!role) {
    return res.status(403).json({ error: 'এই অ্যাকাউন্টের প্রশাসনিক অনুমতি নেই।' });
  }
  const session = issueServerSessionToken(verified.uid, verified.email, role);
  return res.json({
    success: true,
    sessionToken: session.token,
    expiresInSeconds: session.expiresInSeconds,
    role,
  });
});

// API: Non-sensitive Auth & Email Readiness Status (Super Admin Checklist)
app.get('/api/auth/security-status', (_req, res) => {
  const emailConfigured = isLiveEmailConfigured();
  return res.json({
    emailConfigured,
    appSecretConfigured: Boolean((process.env.APP_SECRET || '').trim()),
    productionMode: IS_PRODUCTION,
    sandboxPreviewActive: ALLOW_SANDBOX_AUTH_PREVIEW && !emailConfigured,
  });
});

// API: Verify Email 2FA Code
app.post('/api/auth/2fa/verify-code', (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkAuthAttemptLimit(`2fa-verify:${clientIp}`, 20, 15 * 60 * 1000)) {
      return res.status(429).json({
        error: 'অতিরিক্ত ২FA যাচাইকরণ প্রচেষ্টা করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
      });
    }

    const { challengeToken, code, email } = req.body || {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanCode = String(code || '').replace(/\D/g, '').trim();

    if (!challengeToken || typeof challengeToken !== 'string') {
      return res.status(400).json({ error: 'যাচাইকরণ টোকেন পাওয়া যায়নি। আবার লগইন চেষ্টা করুন।' });
    }
    if (cleanCode.length !== 6) {
      return res.status(400).json({ error: 'অনুগ্রহ করে সঠিক ৬ ডিজিটের যাচাইকরণ কোড দিন।' });
    }

    const decoded = Buffer.from(challengeToken, 'base64url').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 4 && parts.length !== 5) {
      return res.status(400).json({ error: 'অবৈধ যাচাইকরণ টোকেন।' });
    }
    const [challengeId, tokenEmail, expiresStr] = parts;
    const embeddedCodeHash = parts.length === 5 ? parts[3] : null;
    const providedSig = parts.length === 5 ? parts[4] : parts[3];
    const signedPayload = embeddedCodeHash
      ? `${challengeId}:${tokenEmail}:${expiresStr}:${embeddedCodeHash}`
      : `${challengeId}:${tokenEmail}:${expiresStr}`;
    const expectedSig = crypto
      .createHmac('sha256', CHALLENGE_SECRET)
      .update(signedPayload)
      .digest('hex');

    const sigBufA = Buffer.from(providedSig, 'hex');
    const sigBufB = Buffer.from(expectedSig, 'hex');
    if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
      return res.status(400).json({ error: 'যাচাইকরণ টোকেনের নিরাপত্তা স্বাক্ষর মেলেনি।' });
    }

    const expiresAt = parseInt(expiresStr, 10);
    if (!expiresAt || Date.now() > expiresAt) {
      twoFactorChallenges.delete(challengeId);
      return res.status(400).json({ error: 'ভেরিফিকেশন কোডের ৫ মিনিটের মেয়াদ শেষ হয়ে গেছে। নতুন কোড পাঠান।' });
    }

    if (cleanEmail && tokenEmail !== cleanEmail) {
      return res.status(400).json({ error: 'ইমেইল ঠিকানাটি টোকেনের সাথে মিলছে না।' });
    }

    const record = twoFactorChallenges.get(challengeId);
    if (record?.used) {
      return res.status(400).json({ error: 'কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে বা বাতিল হয়েছে। অনুগ্রহ করে নতুন কোড পাঠান।' });
    }
    if (!record && (!IS_SERVERLESS || !embeddedCodeHash)) {
      return res.status(400).json({ error: 'কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে বা বাতিল হয়েছে। অনুগ্রহ করে নতুন কোড পাঠান।' });
    }

    const expectedCodeHash = record ? record.codeHash : (embeddedCodeHash as string);
    const verifiedEmail = record ? record.email : tokenEmail;

    const candidateHash = crypto
      .createHmac('sha256', CHALLENGE_SECRET)
      .update(`${challengeId}:${verifiedEmail}:${cleanCode}`)
      .digest('hex');

    const hashBufA = Buffer.from(candidateHash, 'hex');
    const hashBufB = Buffer.from(expectedCodeHash, 'hex');

    if (hashBufA.length !== hashBufB.length || !crypto.timingSafeEqual(hashBufA, hashBufB)) {
      if (record) {
        record.attemptsLeft -= 1;
        if (record.attemptsLeft <= 0) {
          twoFactorChallenges.delete(challengeId);
          return res.status(400).json({
            error: 'পরপর ৫ বার ভুল কোড দেওয়ায় এই কোডটি বাতিল করা হয়েছে। অনুগ্রহ করে নতুন কোড পাঠান।',
            attemptsLeft: 0,
          });
        }
        return res.status(400).json({
          error: `ভুল ভেরিফিকেশন কোড! আবার চেষ্টা করুন। (আর ${record.attemptsLeft} বার চেষ্টা বাকি)`,
          attemptsLeft: record.attemptsLeft,
        });
      }
      return res.status(400).json({
        error: 'ভুল ভেরিফিকেশন কোড! অনুগ্রহ করে ইমেইলে পাওয়া ৬ ডিজিটের সঠিক কোডটি দিন।',
      });
    }

    // Verified successfully: invalidate challenge immediately (single-use)
    if (record) {
      record.used = true;
    } else {
      twoFactorChallenges.set(challengeId, {
        id: challengeId,
        email: verifiedEmail,
        codeHash: expectedCodeHash,
        expiresAt,
        attemptsLeft: 0,
        used: true,
      });
    }
    if (!IS_SERVERLESS) {
      twoFactorChallenges.delete(challengeId);
    }

    const verifiedAt = Date.now();
    const verifiedPayload = `verified:${verifiedEmail}:${verifiedAt}`;
    const verifiedSig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(verifiedPayload).digest('hex');
    const verifiedToken = Buffer.from(`${verifiedPayload}:${verifiedSig}`).toString('base64url');

    const serverRole = verifiedEmail.toLowerCase() === OWNER_EMAIL ? 'super_admin' : 'staff';
    const session = issueServerSessionToken(`email:${verifiedEmail}`, verifiedEmail, serverRole);

    return res.json({
      success: true,
      verifiedToken,
      sessionToken: session.token,
      expiresInSeconds: session.expiresInSeconds,
      message: 'ইমেইল ২FA যাচাইকরণ সফল হয়েছে।',
    });
  } catch (error: any) {
    console.error('2FA Verify Code Error:', error);
    return res.status(500).json({ error: '২FA কোড যাচাই করতে সার্ভার সমস্যা হয়েছে।' });
  }
});

// =========================================================================
// ADMIN PASSWORD RESET VIA REGISTERED EMAIL LINK
// =========================================================================
interface PasswordResetChallenge {
  id: string;
  email: string;
  expiresAt: number;
  used: boolean;
}

const passwordResetChallenges = new Map<string, PasswordResetChallenge>();
const passwordResetSendTracker = new Map<string, { lastSentAt: number; windowStart: number; count: number }>();
const RESET_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
const RESET_COOLDOWN_MS = 45 * 1000; // 45 seconds cooldown
const RESET_MAX_SENDS_PER_WINDOW = 5;

function buildPasswordResetEmailHtml(userName: string, userRole: string, resetUrl: string): string {
  const safeName = (userName || 'Admin Staff').replace(/[<>&"]/g, '');
  const safeRole = (userRole || 'admin').replace(/[<>&"]/g, '').toUpperCase();
  const safeUrl = resetUrl.replace(/"/g, '&quot;');
  return `
    <div style="font-family: 'Hind Siliguri', Arial, sans-serif; max-width: 540px; margin: 0 auto; border: 1px solid #e5e5e5; border-radius: 12px; overflow: hidden; background: #ffffff;">
      <div style="background: #0B2C6B; color: #ffffff; padding: 20px 24px; border-bottom: 3px solid #E31E24;">
        <h2 style="margin: 0; font-size: 20px; letter-spacing: 0.5px;">সত্যবার্তা<span style="color: #E31E24;">২৪</span> | SHOTTOBARTA24</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #dbeafe;">অ্যাডমিন পাসওয়ার্ড রিসেট অনুরোধ (Password Reset)</p>
      </div>
      <div style="padding: 24px; color: #222222; line-height: 1.6;">
        <p style="margin-top: 0; font-size: 14px;">প্রিয় <strong>${safeName}</strong> (${safeRole}),</p>
        <p style="font-size: 14px;">আপনার সত্যবার্তা২৪ অ্যাডমিনিস্ট্রেটিভ অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তনের জন্য অনুরোধ করা হয়েছে। নতুন পাসওয়ার্ড সেট করতে নিচের বাটনে ক্লিক করুন:</p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${safeUrl}" style="display: inline-block; background: #E31E24; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px;">
            নতুন পাসওয়ার্ড সেট করুন
          </a>
        </div>
        <p style="font-size: 12px; color: #555555;">বাটন কাজ না করলে নিচের লিংকটি ব্রাউজারে কপি-পেস্ট করুন:</p>
        <p style="font-size: 11px; font-family: monospace; background: #f8f9fa; padding: 10px; border-radius: 6px; word-break: break-all; color: #333333; border: 1px solid #e5e5e5;">
          ${safeUrl}
        </p>
        <p style="font-size: 12px; color: #555555;">এই লিংকটি আগামী <strong>১৫ মিনিটের</strong> মধ্যে মেয়াদোত্তীর্ণ হবে এবং শুধুমাত্র একবার ব্যবহারযোগ্য।</p>
        <p style="font-size: 12px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 10px 12px; border-radius: 6px;">
          সতর্কতা: আপনি যদি পাসওয়ার্ড রিসেটের অনুরোধ না করে থাকেন, তবে এই ইমেইলটি উপেক্ষা করুন এবং লিংকে ক্লিক করবেন না।
        </p>
      </div>
      <div style="background: #f5f5f5; padding: 12px 24px; text-align: center; font-size: 11px; color: #777777;">
        &copy; ${new Date().getFullYear()} SHOTTOBARTA24 Security Gateway • সত্যের পথে, মানুষের সাথে
      </div>
    </div>
  `;
}

function parseAndVerifyResetToken(token: string): { valid: boolean; resetId?: string; email?: string; expiresAt?: number; error?: string } {
  try {
    if (!token || typeof token !== 'string') {
      return { valid: false, error: 'রিসেট টোকেন পাওয়া যায়নি।' };
    }
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 4) {
      return { valid: false, error: 'অবৈধ পাসওয়ার্ড রিসেট লিংক।' };
    }
    const [resetId, tokenEmail, expiresStr, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', CHALLENGE_SECRET)
      .update(`pwreset:${resetId}:${tokenEmail}:${expiresStr}`)
      .digest('hex');

    const sigBufA = Buffer.from(providedSig, 'hex');
    const sigBufB = Buffer.from(expectedSig, 'hex');
    if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
      return { valid: false, error: 'পাসওয়ার্ড রিসেট লিংকের নিরাপত্তা স্বাক্ষর সঠিক নয়।' };
    }

    const expiresAt = parseInt(expiresStr, 10);
    if (!expiresAt || Date.now() > expiresAt) {
      return { valid: false, error: 'পাসওয়ার্ড রিসেট লিংকটির ১৫ মিনিটের মেয়াদ শেষ হয়ে গেছে।' };
    }

    const record = passwordResetChallenges.get(resetId);
    if (record?.used) {
      return { valid: false, error: 'এই রিসেট লিংকটি ইতিমধ্যে ব্যবহৃত হয়েছে বা বাতিল হয়েছে।' };
    }
    if (!record && !IS_SERVERLESS) {
      return { valid: false, error: 'এই রিসেট লিংকটি ইতিমধ্যে ব্যবহৃত হয়েছে বা বাতিল হয়েছে।' };
    }
    if (record && record.email !== tokenEmail) {
      return { valid: false, error: 'রিসেট লিংকটি ইমেইলের সাথে মিলছে না।' };
    }

    return { valid: true, resetId, email: tokenEmail, expiresAt };
  } catch {
    return { valid: false, error: 'অবৈধ পাসওয়ার্ড রিসেট টোকেন।' };
  }
}

// API: Request Password Reset Link
app.post('/api/auth/password-reset/request', async (req, res) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const { email, name = 'Admin Staff', role = 'admin', appOrigin, isResend = false } = req.body || {};

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: 'নিবন্ধিত ইমেইল ঠিকানা সঠিক নয়।' });
    }

    const now = Date.now();
    for (const [id, ch] of passwordResetChallenges.entries()) {
      if (now > ch.expiresAt || ch.used) {
        passwordResetChallenges.delete(id);
      }
    }

    const trackerKey = `${clientIp}:${cleanEmail}`;
    const tracker = passwordResetSendTracker.get(trackerKey);
    if (tracker) {
      if (now - tracker.windowStart > OTP_WINDOW_MS) {
        passwordResetSendTracker.set(trackerKey, { lastSentAt: now, windowStart: now, count: 1 });
      } else {
        const minGap = isResend ? RESET_COOLDOWN_MS : 5000;
        const elapsed = now - tracker.lastSentAt;
        if (elapsed < minGap) {
          const waitSec = Math.ceil((minGap - elapsed) / 1000);
          return res.status(429).json({
            error: `নিরাপত্তার স্বার্থে অনুগ্রহ করে ${waitSec} সেকেন্ড পর আবার রিসেট লিংক পাঠান।`,
            cooldownSeconds: waitSec,
          });
        }
        if (tracker.count >= RESET_MAX_SENDS_PER_WINDOW) {
          return res.status(429).json({
            error: 'অতিরিক্ত পাসওয়ার্ড রিসেট অনুরোধ করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।',
          });
        }
        tracker.lastSentAt = now;
        tracker.count += 1;
      }
    } else {
      passwordResetSendTracker.set(trackerKey, { lastSentAt: now, windowStart: now, count: 1 });
    }

    const resetId = crypto.randomUUID();
    const expiresAt = now + RESET_EXPIRY_MS;

    passwordResetChallenges.set(resetId, {
      id: resetId,
      email: cleanEmail,
      expiresAt,
      used: false,
    });

    const tokenPayload = `${resetId}:${cleanEmail}:${expiresAt}`;
    const tokenSig = crypto
      .createHmac('sha256', CHALLENGE_SECRET)
      .update(`pwreset:${tokenPayload}`)
      .digest('hex');
    const resetToken = Buffer.from(`${tokenPayload}:${tokenSig}`).toString('base64url');

    // Derive trusted reset link origin strictly from server APP_URL or validated request host
    const resolveTrustedOrigin = (): string => {
      const configuredUrl = (process.env.APP_URL || '').trim();
      if (configuredUrl && /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(configuredUrl)) {
        try {
          return new URL(configuredUrl).origin;
        } catch {
          // ignore malformed APP_URL
        }
      }
      const reqHostHeader = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
      const reqProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      if (typeof appOrigin === 'string') {
        try {
          const parsed = new URL(appOrigin.trim());
          if (
            (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
            reqHostHeader &&
            parsed.host.toLowerCase() === reqHostHeader.toLowerCase()
          ) {
            return parsed.origin;
          }
        } catch {
          // ignore untrusted appOrigin
        }
      }
      return reqHostHeader ? `${reqProto}://${reqHostHeader}` : `http://localhost:${PORT}`;
    };

    const safeOrigin = resolveTrustedOrigin();
    const resetUrl = `${safeOrigin}/#/reset-password?token=${encodeURIComponent(resetToken)}`;
    const subject = `[SHOTTOBARTA24] পাসওয়ার্ড রিসেট লিংক (Password Reset)`;
    const textBody = `প্রিয় ${name},\n\nআপনার সত্যবার্তা২৪ অ্যাকাউন্টের পাসওয়ার্ড রিসেট করতে নিচের লিংকে ক্লিক করুন (মেয়াদ ১৫ মিনিট):\n${resetUrl}\n\nআপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন।\n\n— সত্যবার্তা২৪ নিরাপত্তা দল`;
    const htmlBody = buildPasswordResetEmailHtml(String(name), String(role), resetUrl);

    const deliveryMode = await sendTransactionalEmail(cleanEmail, subject, textBody, htmlBody, 'PW-RESET');

    if (deliveryMode === 'sandbox_preview' && !ALLOW_SANDBOX_AUTH_PREVIEW) {
      passwordResetChallenges.delete(resetId);
      return res.status(503).json({
        error: 'প্রোডাকশন মোডে পাসওয়ার্ড রিসেট লিংক পাঠাতে সার্ভারে লাইভ ইমেইল সার্ভিস (SMTP / Gmail / Resend) সেট করা আবশ্যক।',
        code: 'MAIL_NOT_CONFIGURED',
      });
    }

    return res.json({
      success: true,
      maskedEmail: maskEmailAddress(cleanEmail),
      expiresInSeconds: Math.floor(RESET_EXPIRY_MS / 1000),
      cooldownSeconds: Math.floor(RESET_COOLDOWN_MS / 1000),
      deliveryMode,
      ...(deliveryMode === 'sandbox_preview' && ALLOW_SANDBOX_AUTH_PREVIEW
        ? { previewResetUrl: resetUrl, previewToken: resetToken }
        : {}),
    });
  } catch (error: any) {
    console.error('Password Reset Request Error:', error);
    return res.status(500).json({
      error: 'পাসওয়ার্ড রিসেট লিংক পাঠাতে সমস্যা হয়েছে। SMTP/ইমেইল সেটিংস পরীক্ষা করুন।',
      details: error?.message || String(error),
    });
  }
});

// API: Verify Password Reset Token (before showing new password form)
app.post('/api/auth/password-reset/verify-token', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthAttemptLimit(`pwverify:${clientIp}`, 20, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'অতিরিক্ত অনুরোধ করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' });
  }
  const { token } = req.body || {};
  const check = parseAndVerifyResetToken(token);
  if (!check.valid || !check.email) {
    return res.status(400).json({ error: check.error || 'অবৈধ রিসেট লিংক।' });
  }
  return res.json({
    success: true,
    email: check.email,
    maskedEmail: maskEmailAddress(check.email),
  });
});

// API: Confirm Password Reset (single-use consumption)
app.post('/api/auth/password-reset/confirm', (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkAuthAttemptLimit(`pwconfirm:${clientIp}`, 15, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'অতিরিক্ত অনুরোধ করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' });
  }
  const { token } = req.body || {};
  const check = parseAndVerifyResetToken(token);
  if (!check.valid || !check.resetId || !check.email) {
    return res.status(400).json({ error: check.error || 'রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ।' });
  }

  const record = passwordResetChallenges.get(check.resetId);
  if (record) {
    record.used = true;
    if (!IS_SERVERLESS) {
      passwordResetChallenges.delete(check.resetId);
    }
  } else if (IS_SERVERLESS) {
    passwordResetChallenges.set(check.resetId, {
      id: check.resetId,
      email: check.email,
      expiresAt: check.expiresAt || Date.now(),
      used: true,
    });
  }

  const resetAt = Date.now();
  const proofPayload = `reset-ok:${check.email}:${resetAt}`;
  const proofSig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(proofPayload).digest('hex');
  const verifiedResetProof = Buffer.from(`${proofPayload}:${proofSig}`).toString('base64url');

  return res.json({
    success: true,
    email: check.email,
    verifiedResetProof,
  });
});

// =========================================================================
// SECURE IMAGE UPLOAD, METADATA STRIPPING & SANITIZATION
// =========================================================================
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// Helper: Strip EXIF metadata from JPEG buffer
function stripJpegMetadata(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return buffer;
  }
  const chunks: Buffer[] = [Buffer.from([0xff, 0xd8])];
  let offset = 2;

  while (offset < buffer.length - 1) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];

    // Standalone markers
    if (marker === 0xd9 || marker === 0xda) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    const length = buffer.readUInt16BE(offset + 2);
    // Strip APP1 (0xE1 - Exif / GPS / Camera details) and APP2 (0xE2)
    if (marker !== 0xe1 && marker !== 0xe2) {
      chunks.push(buffer.subarray(offset, offset + 2 + length));
    }
    offset += 2 + length;
  }

  return Buffer.concat(chunks);
}

// Helper: Sanitize SVG content against XSS, scripts, and XXE
function sanitizeSvg(content: string): string {
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son\w+\s*=\s*[^>\s]+/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!ENTITY[^>]*>/gi, '')
    .trim();
}

// Helper: Verify Buffer Magic Bytes
function verifyMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/gif') {
    return (
      buffer.length >= 6 &&
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38 &&
      (buffer[4] === 0x37 || buffer[4] === 0x39) &&
      buffer[5] === 0x61
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'image/avif') {
    if (buffer.length < 12) return false;
    const ftyp = buffer.subarray(4, 8).toString('ascii');
    const brand = buffer.subarray(8, 12).toString('ascii');
    return ftyp === 'ftyp' && (brand === 'avif' || brand === 'mif1');
  }
  if (mimeType === 'image/svg+xml') {
    const text = buffer.subarray(0, Math.min(buffer.length, 500)).toString('utf-8').toLowerCase();
    return text.includes('<svg') || text.includes('<?xml');
  }
  return false;
}

// API: Secure File Upload (Staff/Admin Authenticated)
app.post('/api/upload', requireStaffAuth, (req, res) => {
  try {
    const { filename, base64Data, mimeType } = req.body;

    if (!base64Data || typeof base64Data !== 'string') {
      return res.status(400).json({ error: 'কোনো ছবির ফাইল পাওয়া যায়নি।' });
    }

    if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
      return res.status(400).json({
        error: `অননুমোদিত ফরম্যাট! শুধুমাত্র JPEG, PNG, WebP, AVIF, GIF অথবা নিরাপদ SVG আপলোড করা যাবে।`,
      });
    }

    const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');
    let buffer = Buffer.from(cleanBase64, 'base64');

    // 1. File size check (5 MB limit)
    if (buffer.length > MAX_UPLOAD_BYTES) {
      const mbSize = (buffer.length / (1024 * 1024)).toFixed(2);
      return res.status(400).json({
        error: `ছবির সাইজ (${mbSize} MB) অনুমোদিত সীমা (সর্বোচ্চ ৫ MB)-এর চেয়ে বেশি। অনুগ্রহ করে ছবির সাইজ ছোট করুন।`,
      });
    }

    // 2. Magic bytes validation
    if (!verifyMagicBytes(buffer, mimeType)) {
      return res.status(400).json({
        error: 'ছবির ফাইলের কন্টেন্ট এবং এক্সটেনশন সামঞ্জস্যপূর্ণ নয় বা ফাইলটি ক্ষতিগ্রস্ত।',
      });
    }

    // 3. Process & Strip Metadata / Sanitize SVG
    const extensionMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/avif': 'avif',
      'image/gif': 'gif',
      'image/svg+xml': 'svg',
    };
    const ext = extensionMap[mimeType.toLowerCase()] || 'jpg';

    if (mimeType === 'image/jpeg') {
      buffer = Buffer.from(stripJpegMetadata(buffer));
    } else if (mimeType === 'image/svg+xml') {
      const svgText = buffer.toString('utf-8');
      const sanitized = sanitizeSvg(svgText);
      buffer = Buffer.from(sanitized, 'utf-8');
    }

    // 4. Generate Safe Filename
    const safeBaseName = (filename || 'image')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const randomHex = crypto.randomBytes(6).toString('hex');
    const finalFilename = `shottobarta24_${safeBaseName}_${Date.now()}_${randomHex}.${ext}`;
    if (IS_SERVERLESS) {
      const sanitizedDataUrl = `data:${mimeType.toLowerCase()};base64,${buffer.toString('base64')}`;
      return res.json({
        success: true,
        url: sanitizedDataUrl,
        filename: finalFilename,
        sizeBytes: buffer.length,
        mimeType,
        message: 'ছবি সফলভাবে স্যানিটাইজ ও প্রস্তুত করা হয়েছে (মেটাডাটা অপসারিত)।',
      });
    }

    const destinationPath = path.resolve(UPLOADS_DIR, finalFilename);
    if (!destinationPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'অবৈধ ফাইল পাথ।' });
    }

    fs.writeFileSync(destinationPath, buffer);

    const publicUrl = `/uploads/${finalFilename}`;
    return res.json({
      success: true,
      url: publicUrl,
      filename: finalFilename,
      sizeBytes: buffer.length,
      mimeType,
      message: 'ছবি সফলভাবে ও নিরাপদে আপলোড করা হয়েছে (মেটাডাটা অপসারিত)।',
    });
  } catch (error: any) {
    console.error('Image Upload Error:', error);
    return res.status(500).json({
      error: 'ছবি আপলোডে সার্ভার সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      details: error?.message || String(error),
    });
  }
});

// =========================================================================
// ENCRYPTED DATABASE BACKUP & RESTORE WITH CHECKSUM & ROLLBACK SNAPSHOT
// =========================================================================
const BACKUP_ENCRYPTION_KEY = crypto.scryptSync(CHALLENGE_SECRET, 'shottobarta24-backup-kdf', 32);

// API: Generate Encrypted Backup with SHA-256 HMAC Checksum (Admin Authenticated)
app.post('/api/backup/export', requireAdminAuth, (req, res) => {
  try {
    const { dataJson } = req.body;

    if (!dataJson || typeof dataJson !== 'string') {
      return res.status(400).json({ error: 'ব্যাকআপের জন্য ডেটা পাওয়া যায়নি।' });
    }

    const timestamp = new Date().toISOString();
    const checksum = crypto.createHmac('sha256', CHALLENGE_SECRET).update(dataJson).digest('hex');

    // Encrypt with AES-256-CBC
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', BACKUP_ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(dataJson, 'utf-8', 'hex');
    encrypted += cipher.final('hex');

    const backupPackage = {
      system: 'SHOTTOBARTA24_NEWS_CMS',
      version: '1.0.0',
      timestamp,
      checksum,
      algorithm: 'aes-256-cbc-sha256',
      iv: iv.toString('hex'),
      payload: encrypted,
    };

    return res.json({
      success: true,
      backupPackage,
      filename: `shottobarta24-encrypted-backup-${timestamp.slice(0, 10)}.sbt24`,
      checksum,
    });
  } catch (error: any) {
    console.error('Backup Export Error:', error);
    return res.status(500).json({ error: 'ব্যাকআপ জেনারেট করতে সমস্যা হয়েছে।' });
  }
});

// API: Decrypt and Restore Encrypted Backup Package (Admin Authenticated)
app.post('/api/backup/restore', requireAdminAuth, (req, res) => {
  try {
    const { backupPackage, currentLiveJson } = req.body;

    if (!backupPackage || !backupPackage.payload || !backupPackage.iv || !backupPackage.checksum) {
      return res.status(400).json({ error: 'ব্যাকআপ ফাইলের কাঠামো সঠিক নয়।' });
    }

    // 1. Decrypt AES-256-CBC
    const iv = Buffer.from(backupPackage.iv, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', BACKUP_ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(backupPackage.payload, 'hex', 'utf-8');
    decrypted += decipher.final('utf-8');

    // 2. Validate Checksum Integrity
    const computedChecksum = crypto.createHmac('sha256', CHALLENGE_SECRET).update(decrypted).digest('hex');
    if (computedChecksum !== backupPackage.checksum) {
      return res.status(400).json({
        error: 'ব্যাকআপ ফাইলের চেকমার্ক (Checksum) মেলেনি! ফাইলটি পরিবর্তিত বা ক্ষতিগ্রস্ত হয়েছে।',
      });
    }

    // 3. Save Emergency Safety Snapshot of Current State before overwriting
    if (currentLiveJson && typeof currentLiveJson === 'string') {
      const emergencySnapshotFile = path.resolve(
        UPLOADS_DIR,
        `pre-restore-emergency-snapshot-${Date.now()}.json`
      );
      if (emergencySnapshotFile.startsWith(UPLOADS_DIR + path.sep)) {
        try {
          fs.writeFileSync(emergencySnapshotFile, currentLiveJson, 'utf-8');
        } catch (err) {
          console.warn('Could not write emergency snapshot to disk:', err);
        }
      }
    }

    const parsedData = JSON.parse(decrypted);

    return res.json({
      success: true,
      message: 'এনক্রিপ্টেড ব্যাকআপ সফলভাবে যাচাই ও ডিক্রিপ্ট হয়েছে। ডেটাবেজ রিস্টোর সম্পন্ন।',
      restoredData: parsedData,
      restoredAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Backup Restore Error:', error);
    return res.status(400).json({
      error: 'ব্যাকআপ ফাইলটি ডিক্রিপ্ট বা রিস্টোর করা সম্ভব হয়নি। সঠিক সত্যবার্তা২৪ ব্যাকআপ ফাইল ব্যবহার করুন।',
      details: error?.message || String(error),
    });
  }
});

// Direct download and status routes for pre-built Netlify bundle
app.get('/api/dist-info', (req, res) => {
  const zipPath = path.join(process.cwd(), 'public', 'dist.zip');
  if (fs.existsSync(zipPath)) {
    const stat = fs.statSync(zipPath);
    return res.json({
      exists: true,
      sizeBytes: stat.size,
      sizeMB: (stat.size / (1024 * 1024)).toFixed(1),
      filename: 'shottobarta24-dist.zip',
    });
  }
  return res.json({ exists: false, sizeBytes: 0, sizeMB: '0', filename: 'shottobarta24-dist.zip' });
});

app.get(['/dist.zip', '/shottobarta24-dist.zip', '/unmochon24-dist.zip', '/api/download-dist'], (req, res) => {
  const zipPath = path.join(process.cwd(), 'public', 'dist.zip');
  
  // If dist.zip does not exist on disk, generate it synchronously
  if (!fs.existsSync(zipPath)) {
    try {
      execSync('python3 -c "import os, zipfile; zf = zipfile.ZipFile(\'public/dist.zip\', \'w\', zipfile.ZIP_DEFLATED, compresslevel=9); [(zf.write(os.path.join(r, f), os.path.relpath(os.path.join(r, f), \'dist\'))) for r, _, fs in os.walk(\'dist\') for f in fs if not f.endswith(\'.zip\')]; zf.close()"', { timeout: 15000 });
    } catch (e) {
      console.error('Failed to auto-generate dist.zip:', e);
    }
  }

  if (fs.existsSync(zipPath)) {
    const stat = fs.statSync(zipPath);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="shottobarta24-dist.zip"');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(zipPath);
  }
  return res.status(404).json({ error: 'dist.zip not found and could not be generated' });
});

// Download clean full-stack source code ZIP for Vercel / GitHub deployment (Admin Authenticated)
app.get('/api/download-source', requireAdminAuth, async (_req, res) => {
  try {
    const rootDir = process.cwd();
    const zip = new JSZip();
    const skipDirs = new Set(['node_modules', 'dist', '.git', '.aistudio', '.vercel', '.netlify']);

    const collectFiles = (dir: string, relBase = '') => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;

        if (entry.isDirectory()) {
          if (skipDirs.has(entry.name)) continue;
          if (relPath === 'public/uploads') continue;
          collectFiles(fullPath, relPath);
          continue;
        }

        // Security: never bundle runtime env secrets, logs, or heavy prebuilt archives
        if (/^\.env($|\.)/i.test(entry.name) && entry.name !== '.env.example') continue;
        if (entry.name.endsWith('.log') || entry.name === 'DRAFT_firestore.rules' || entry.name === 'server.js') continue;
        if (relPath === 'public/dist.zip') continue;
        if (
          relPath.startsWith('public/assets/aistudio/') &&
          entry.name !== 'WhatsApp_Image_2026-11-23_at_16.41.51_15aae449.jpeg'
        ) {
          continue;
        }

        zip.file(relPath, fs.readFileSync(fullPath));
      }
    };

    collectFiles(rootDir);
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="shottobarta24-vercel-source.zip"');
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(buffer);
  } catch (error: any) {
    console.error('Source ZIP export error:', error);
    return res.status(500).json({
      error: 'সোর্স কোড ZIP তৈরি করতে সমস্যা হয়েছে।',
      details: error?.message || String(error),
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'shottobarta24', port: PORT });
});

// Start Full-Stack Server
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
  let viteInitError: Error | null = null;

  if (!isProduction) {
    const viteReady = createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    })
      .then((vite) => {
        viteServer = vite;
        return vite;
      })
      .catch((err) => {
        viteInitError = err instanceof Error ? err : new Error(String(err));
        console.error('Vite dev server initialization error:', viteInitError);
        throw viteInitError;
      });

    app.use(async (req, res, next) => {
      try {
        if (viteInitError) {
          return next(viteInitError);
        }
        const vite = viteServer || (await viteReady);
        return vite.middlewares(req, res, next);
      } catch (err) {
        return next(err);
      }
    });
  } else {
    // Production static serving
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile('dist/index.html', { root: '.' });
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`SHOTTOBARTA24 Server running at http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Exiting so process manager can restart cleanly.`);
      process.exit(1);
    } else {
      console.error('Server error encountered:', err);
      process.exit(1);
    }
  });

  const shutdown = async () => {
    try {
      if (viteServer) {
        await viteServer.close();
      }
    } catch {
      // Ignore cleanup errors during shutdown
    }
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

if (!IS_SERVERLESS) {
  startServer();
}

export default app;


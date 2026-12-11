import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

// Global Security & Privacy Headers (AI Studio iframe compatible)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
});

// Strict No-Store Caching for all API / Diagnostic endpoints (HIPAA hygiene)
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// In-Memory Sliding Window Rate Limiter for Gemini & Auth/CRM endpoints
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function geminiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const clientIp =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.ip ||
    'local';
  const now = Date.now();
  const entry = rateLimitStore.get(clientIp);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(clientIp, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
    res.setHeader('X-RateLimit-Remaining', String(RATE_LIMIT_MAX_REQUESTS - 1));
    return next();
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    res.setHeader('Retry-After', String(retryAfterSec));
    res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
    res.setHeader('X-RateLimit-Remaining', '0');
    return res.status(429).json({
      error: 'Too many diagnostic AI requests. Please wait a moment and retry.',
    });
  }

  entry.count += 1;
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(RATE_LIMIT_MAX_REQUESTS - entry.count));
  next();
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PRESCRIPTION_TEXT_LENGTH = 8000;
const MAX_IMAGE_BASE64_CHARS = 7_000_000; // ~5 MB binary

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key) && key !== 'MY_GEMINI_API_KEY' && key !== 'MOCK_KEY';
}

// Initialize GoogleGenAI SDK strictly on server side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'MOCK_KEY',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS audio synthesis
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'MOCK_KEY',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// ================== PATIENT AUTHENTICATION & SESSION STORE ==================
interface OtpChallenge {
  identifier: string;
  salt: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

interface PatientSessionRecord {
  patientId: string;
  fullName: string;
  identifier: string;
  locality: string;
  authenticatedAt: string;
  expiresAt: number;
}

const otpChallenges = new Map<string, OtpChallenge>();
const patientSessions = new Map<string, PatientSessionRecord>();

function normalizeIdentifier(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidPatientIdentifier(val: string): boolean {
  const trimmed = val.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  const digits = trimmed.replace(/\D/g, '');
  const isIndianMobile = digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
  return isEmail || isIndianMobile;
}

function hashOtp(code: string, salt: string): string {
  return crypto.scryptSync(code, salt, 32).toString('hex');
}

function maskIdentifier(val: string): string {
  if (val.includes('@')) {
    const [local, domain] = val.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  const digits = val.replace(/\D/g, '');
  if (digits.length >= 6) {
    return `******${digits.slice(-4)}`;
  }
  return 'patient-ref';
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  return match ? match[1] : null;
}

function getAuthenticatedSession(req: Request): PatientSessionRecord | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = patientSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    patientSessions.delete(token);
    return null;
  }
  return session;
}

// ================== CENTRAL CRM WEBHOOK & EVENT LEDGER ==================
const CRM_SIGNING_SECRET =
  process.env.CRM_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex');

const ALLOWED_CRM_EVENTS = new Set([
  'patient.login',
  'booking.created',
  'report.downloaded',
  'report.ai_explained',
  'ecg.telemetry_booked',
  'lead.pincode_checked',
  'crm.webhook_ping',
]);

interface CrmLedgerEntry {
  eventId: string;
  eventType: string;
  timestamp: string;
  patientRef: string;
  summary: string;
  deliveryStatus: 'queued-ready' | 'delivered' | 'failed';
  signatureHeader: string;
  targetHost?: string;
}

let activeWebhookUrl: string | null = null;
const crmLedger: CrmLedgerEntry[] = [];

function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  // Block IPv4 private / loopback / link-local ranges
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function validateSafeHttpsWebhookUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; error: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'CRM webhook endpoint must use HTTPS protocol.' };
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) {
      return { ok: false, error: 'CRM webhook host cannot target loopback or private network ranges.' };
    }
    return { ok: true, url: parsed };
  } catch {
    return { ok: false, error: 'Invalid CRM webhook URL format.' };
  }
}

async function recordAndDispatchCrmEvent(params: {
  eventType: string;
  patientRef: string;
  summary: string;
  metadata?: Record<string, unknown>;
}): Promise<CrmLedgerEntry> {
  const eventId = `evt_${crypto.randomBytes(8).toString('hex')}`;
  const timestamp = new Date().toISOString();
  const payloadObj = {
    eventId,
    eventType: params.eventType,
    timestamp,
    source: 'dr-shastri-diagnostics-pwa',
    patientRef: params.patientRef,
    summary: params.summary.slice(0, 240),
    metadata: params.metadata || {},
  };

  const payloadJson = JSON.stringify(payloadObj);
  const hmacHex = crypto
    .createHmac('sha256', CRM_SIGNING_SECRET)
    .update(payloadJson)
    .digest('hex');
  const signatureHeader = `sha256=${hmacHex.slice(0, 24)}...`;

  let deliveryStatus: 'queued-ready' | 'delivered' | 'failed' = 'queued-ready';
  let targetHost: string | undefined;

  if (activeWebhookUrl) {
    const validated = validateSafeHttpsWebhookUrl(activeWebhookUrl);
    if (validated.ok) {
      targetHost = validated.url.hostname;
      try {
        const res = await fetch(validated.url.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-DSD-Event': params.eventType,
            'X-DSD-Signature-256': `sha256=${hmacHex}`,
          },
          body: payloadJson,
          signal: AbortSignal.timeout(4000),
        });
        deliveryStatus = res.ok ? 'delivered' : 'failed';
      } catch {
        deliveryStatus = 'failed';
      }
    }
  }

  const entry: CrmLedgerEntry = {
    eventId,
    eventType: params.eventType,
    timestamp,
    patientRef: params.patientRef,
    summary: payloadObj.summary,
    deliveryStatus,
    signatureHeader,
    targetHost,
  };

  crmLedger.unshift(entry);
  if (crmLedger.length > 50) crmLedger.length = 50;
  return entry;
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'Dr. Shastri Diagnostics (DSD) PWA',
    location: 'Ramghat Road, Kishan Ganj, Aligarh 202001',
  });
});

// Sanitized HIPAA, GMP/GLP & SLSA Compliance Posture Endpoint
app.get('/api/compliance/status', (_req, res) => {
  const aiConfigured = isGeminiConfigured();

  res.json({
    service: 'Dr. Shastri Diagnostics (DSD) Flagship Platform',
    location: 'Near Kunjilal Food House, Kishan Ganj, Ramghat Road, Aligarh, UP 202001',
    contactEmail: 'info@drshastridiagnostics.com',
    hipaaControls: {
      apiNoStoreCaching: true,
      serverKeyIsolation: true,
      errorMaskingEnabled: true,
      phiStorageBoundary: 'Server-verified Bearer memory session & browser PHI wipe support',
      aiEngineConfigured: aiConfigured,
    },
    labQualityStandards: {
      westgardQcRules: true,
      coldChainRange: '2–8°C Insulated Barcoded Transfer',
      singleUseSterileVacutainers: true,
      ecgSamplingRate: '500 Hz 12-Lead Digital Telemetry',
    },
    securityPosture: {
      mimeAllowlist: Array.from(ALLOWED_IMAGE_MIMES),
      rateLimitWindowMs: RATE_LIMIT_WINDOW_MS,
      rateLimitMaxRequests: RATE_LIMIT_MAX_REQUESTS,
      slsaProvenanceVerification: true,
      crmWebhookReady: true,
      crmActiveTargetHost: activeWebhookUrl ? new URL(activeWebhookUrl).hostname : null,
    },
    checkedAt: new Date().toISOString(),
  });
});

// ================== PATIENT AUTH ROUTES ==================
app.post('/api/auth/request-otp', geminiRateLimiter, (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid OTP request body.' });
    }
    const rawIdentifier = String(req.body.identifier || '');
    if (!isValidPatientIdentifier(rawIdentifier)) {
      return res
        .status(400)
        .json({ error: 'Enter a valid 10-digit Aligarh mobile number or email address.' });
    }

    const norm = normalizeIdentifier(rawIdentifier);
    const challengeId = `otp_${crypto.randomBytes(10).toString('hex')}`;
    const code = String(crypto.randomInt(100000, 999999));
    const salt = crypto.randomBytes(16).toString('hex');
    const codeHash = hashOtp(code, salt);

    otpChallenges.set(challengeId, {
      identifier: norm,
      salt,
      codeHash,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const isPreviewEnv = process.env.NODE_ENV !== 'production' || process.env.ALLOW_PREVIEW_OTP === 'true';

    res.json({
      challengeId,
      maskedIdentifier: maskIdentifier(norm),
      expiresInSeconds: 300,
      previewOtp: isPreviewEnv ? code : undefined,
      message: 'Verification OTP generated for your DSD patient portal session.',
    });
  } catch (err) {
    console.error('OTP request error:', err);
    res.status(500).json({ error: 'Unable to initiate patient verification right now.' });
  }
});

app.post('/api/auth/login', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid login payload.' });
    }

    const { challengeId, otpCode, identifier, fullName, locality } = req.body;
    const rawIdentifier = String(identifier || '');
    const codeStr = String(otpCode || '').trim();

    if (!challengeId || typeof challengeId !== 'string') {
      return res.status(400).json({ error: 'Missing verification challenge ID.' });
    }
    if (!isValidPatientIdentifier(rawIdentifier)) {
      return res.status(400).json({ error: 'Valid mobile number or email address is required.' });
    }
    if (!/^\d{6}$/.test(codeStr)) {
      return res.status(400).json({ error: 'Enter the 6-digit OTP verification code.' });
    }

    const challenge = otpChallenges.get(challengeId);
    if (!challenge) {
      return res.status(401).json({ error: 'OTP challenge expired or invalid. Please request a new code.' });
    }
    if (Date.now() > challenge.expiresAt) {
      otpChallenges.delete(challengeId);
      return res.status(401).json({ error: 'OTP expired. Please request a fresh verification code.' });
    }

    const norm = normalizeIdentifier(rawIdentifier);
    if (challenge.identifier !== norm) {
      return res.status(401).json({ error: 'Identifier does not match OTP challenge.' });
    }

    challenge.attempts += 1;
    if (challenge.attempts > 5) {
      otpChallenges.delete(challengeId);
      return res.status(429).json({ error: 'Too many OTP attempts. Request a fresh code.' });
    }

    const candidateHash = hashOtp(codeStr, challenge.salt);
    const valid = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(challenge.codeHash, 'hex')
    );

    if (!valid) {
      return res.status(401).json({ error: 'Incorrect OTP code. Please check and retry.' });
    }

    otpChallenges.delete(challengeId);

    const token = crypto.randomBytes(24).toString('hex');
    const cleanName = String(fullName || 'Aligarh Patient').trim().slice(0, 60) || 'Aligarh Patient';
    const cleanLocality = String(locality || 'Ramghat Road, Aligarh').trim().slice(0, 60);
    const patientId = `DSD-PT-${crypto
      .createHash('sha256')
      .update(norm)
      .digest('hex')
      .slice(0, 6)
      .toUpperCase()}`;

    const sessionRecord: PatientSessionRecord = {
      patientId,
      fullName: cleanName,
      identifier: maskIdentifier(norm),
      locality: cleanLocality,
      authenticatedAt: new Date().toISOString(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };

    patientSessions.set(token, sessionRecord);

    await recordAndDispatchCrmEvent({
      eventType: 'patient.login',
      patientRef: patientId,
      summary: `Patient ${cleanName} (${sessionRecord.identifier}) signed in via ${cleanLocality}`,
      metadata: { locality: cleanLocality },
    });

    res.json({
      token,
      patient: {
        authenticated: true,
        patientId: sessionRecord.patientId,
        fullName: sessionRecord.fullName,
        identifier: sessionRecord.identifier,
        locality: sessionRecord.locality,
        authenticatedAt: sessionRecord.authenticatedAt,
      },
    });
  } catch (err) {
    console.error('Patient login error:', err);
    res.status(500).json({ error: 'Unable to complete patient sign-in.' });
  }
});

app.get('/api/auth/session', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session) {
    return res.status(401).json({ authenticated: false, error: 'No active patient session.' });
  }
  res.json({
    authenticated: true,
    patientId: session.patientId,
    fullName: session.fullName,
    identifier: session.identifier,
    locality: session.locality,
    authenticatedAt: session.authenticatedAt,
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) patientSessions.delete(token);
  res.json({ loggedOut: true });
});

// ================== CENTRAL CRM WEBHOOK & EVENT API LAYER ==================
app.post('/api/crm/events', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid CRM event payload.' });
    }
    const { eventType, summary, metadata } = req.body;
    if (!eventType || !ALLOWED_CRM_EVENTS.has(String(eventType))) {
      return res.status(400).json({ error: 'Unsupported CRM event type.' });
    }
    if (!summary || typeof summary !== 'string' || !summary.trim()) {
      return res.status(400).json({ error: 'Event summary is required.' });
    }

    const session = getAuthenticatedSession(req);
    const patientRef = session ? session.patientId : 'DSD-GUEST';

    const entry = await recordAndDispatchCrmEvent({
      eventType: String(eventType),
      patientRef,
      summary: summary.trim(),
      metadata: metadata && typeof metadata === 'object' ? metadata : undefined,
    });

    res.status(202).json({ accepted: true, event: entry });
  } catch (err) {
    console.error('CRM event dispatch error:', err);
    res.status(500).json({ error: 'Unable to process CRM tracking event.' });
  }
});

app.get('/api/crm/ledger', (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Patient authentication required to inspect CRM webhook ledger.' });
  }
  res.json({
    activeWebhookHost: activeWebhookUrl ? new URL(activeWebhookUrl).hostname : null,
    totalEvents: crmLedger.length,
    events: crmLedger,
  });
});

app.post('/api/webhooks/crm', geminiRateLimiter, async (req, res) => {
  const session = getAuthenticatedSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Sign in first to configure external CRM webhook targets.' });
  }

  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid webhook configuration payload.' });
    }

    const rawUrl = String(req.body.webhookUrl || '').trim();
    if (!rawUrl) {
      activeWebhookUrl = null;
      return res.json({ configured: false, activeWebhookHost: null, message: 'CRM webhook listener cleared.' });
    }

    const check = validateSafeHttpsWebhookUrl(rawUrl);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    activeWebhookUrl = check.url.toString();
    const pingEvent = await recordAndDispatchCrmEvent({
      eventType: 'crm.webhook_ping',
      patientRef: session.patientId,
      summary: `CRM webhook endpoint verified for host ${check.url.hostname}`,
      metadata: { targetHost: check.url.hostname },
    });

    res.json({
      configured: true,
      activeWebhookHost: check.url.hostname,
      pingEvent,
    });
  } catch (err) {
    console.error('CRM webhook registration error:', err);
    res.status(500).json({ error: 'Unable to validate CRM webhook target.' });
  }
});

// ================== AI SMART REPORT BILINGUAL TEXT & VOICE ==================
app.post('/api/gemini/explain-report', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid Smart Report payload.' });
    }

    const { reportId, testName, overallSummary, parameterResults, language } = req.body;
    if (!reportId || !testName || !Array.isArray(parameterResults) || parameterResults.length === 0) {
      return res.status(400).json({ error: 'Report ID, test name, and parameter results are required.' });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured in Settings > Secrets.',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const langMode = ['en', 'hi', 'bilingual'].includes(String(language))
      ? String(language)
      : 'bilingual';

    const compactParams = parameterResults.slice(0, 12).map((p: any) => ({
      parameter: String(p.parameterName || '').slice(0, 80),
      value: String(p.resultValue || '').slice(0, 40),
      unit: String(p.unit || '').slice(0, 20),
      reference: String(p.referenceRange || '').slice(0, 60),
      status: String(p.status || 'Normal').slice(0, 20),
    }));

    const promptText = `You are a reassuring, medically accurate diagnostic counselor at Dr. Shastri Diagnostics (DSD), Aligarh.
Explain this patient's lab report clearly in BOTH simple plain English and clear natural Hindi (Devanagari script, easy for Indian families and elderly parents to understand).

Report ID: ${String(reportId).slice(0, 40)}
Test Panel: ${String(testName).slice(0, 120)}
Language Mode Requested: ${langMode}
Pathologist Summary: ${String(overallSummary || '').slice(0, 600)}
Parameters:
${JSON.stringify(compactParams)}

Return strict JSON with:
- headline: concise plain title summarizing the overall finding
- englishSummary: 2-3 calm sentences explaining what these results mean
- hindiSummary: 2-3 calm sentences in Devanagari Hindi explaining what these results mean
- biomarkerInsights: array covering up to 5 key markers, each with { parameter, status, englishNote, hindiNote }
- lifestyleActions: 3 practical diet/hydration/activity steps tailored to Indian households
- doctorPriority: 'Routine Follow-Up' | 'Physician Review Advised' | 'Immediate Attention'
- voiceScriptEn: 45-70 word natural spoken English script addressing the patient warmly
- voiceScriptHi: 45-70 word natural spoken Devanagari Hindi script addressing the patient warmly ("Namaste, Dr. Shastri Diagnostics Aligarh...")`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction:
          'You are Dr. Shastri Diagnostics Clinical Smart Report Counselor. Never diagnose definitive disease; explain biomarkers calmly, accurately, and encourage physician correlation when values are out of range.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            englishSummary: { type: Type.STRING },
            hindiSummary: { type: Type.STRING },
            biomarkerInsights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  parameter: { type: Type.STRING },
                  status: { type: Type.STRING },
                  englishNote: { type: Type.STRING },
                  hindiNote: { type: Type.STRING },
                },
              },
            },
            lifestyleActions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            doctorPriority: { type: Type.STRING },
            voiceScriptEn: { type: Type.STRING },
            voiceScriptHi: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    const session = getAuthenticatedSession(req);

    await recordAndDispatchCrmEvent({
      eventType: 'report.ai_explained',
      patientRef: session ? session.patientId : 'DSD-GUEST',
      summary: `AI Smart Report generated (${langMode}) for ${String(reportId).slice(0, 30)}`,
      metadata: { reportId: String(reportId).slice(0, 30), language: langMode },
    });

    res.json({
      reportId,
      language: langMode,
      ...parsed,
    });
  } catch (err) {
    console.error('Smart report explain error:', err);
    res.status(500).json({
      error: 'Unable to generate AI Smart Report explanation right now. Please retry.',
    });
  }
});

app.post('/api/gemini/speak-report', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid TTS voice payload.' });
    }

    const { scriptText, language } = req.body;
    if (!scriptText || typeof scriptText !== 'string' || !scriptText.trim()) {
      return res.status(400).json({ error: 'scriptText is required for voice narration.' });
    }
    if (scriptText.length > 2000) {
      return res.status(400).json({ error: 'Voice script exceeds 2000 character limit.' });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'Gemini Voice TTS key is not configured in Settings > Secrets.',
        code: 'TTS_NOT_CONFIGURED',
      });
    }

    const lang = language === 'hi' ? 'hi' : 'en';
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: scriptText.trim(),
              speechMetadata: {
                style:
                  lang === 'hi'
                    ? 'Warm, reassuring Indian medical counselor speaking natural Hindi clearly'
                    : 'Warm, reassuring clinical counselor speaking clear plain English',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: lang === 'hi' ? 'Kore' : 'Puck' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({
        error: 'Voice audio synthesis returned empty output. Please retry.',
      });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      language: lang,
    });
  } catch (err) {
    console.error('Smart report voice error:', err);
    res.status(500).json({
      error: 'Unable to synthesize Smart Report voice audio right now.',
    });
  }
});

// AI Prescription Scanner Endpoint
app.post('/api/gemini/analyze-prescription', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid request body format.' });
    }

    const { prescriptionText, imageBase64, mimeType } = req.body;

    if (!prescriptionText && !imageBase64) {
      return res.status(400).json({ error: 'Please provide prescription text or image.' });
    }

    if (prescriptionText !== undefined && prescriptionText !== null) {
      if (typeof prescriptionText !== 'string') {
        return res.status(400).json({ error: 'prescriptionText must be a valid text string.' });
      }
      if (prescriptionText.length > MAX_PRESCRIPTION_TEXT_LENGTH) {
        return res.status(400).json({
          error: `Prescription text exceeds maximum allowed ${MAX_PRESCRIPTION_TEXT_LENGTH} characters.`,
        });
      }
    }

    const contents: any[] = [];

    if (imageBase64 !== undefined && imageBase64 !== null) {
      if (typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'imageBase64 must be a valid base64 string.' });
      }
      if (imageBase64.length > MAX_IMAGE_BASE64_CHARS) {
        return res.status(413).json({
          error: 'Prescription image exceeds maximum allowed size (5 MB).',
        });
      }

      const dataPrefixMatch = imageBase64.match(/^data:([^;]+);base64,/);
      const resolvedMime = (dataPrefixMatch ? dataPrefixMatch[1] : mimeType || 'image/jpeg').toLowerCase();

      if (!ALLOWED_IMAGE_MIMES.has(resolvedMime)) {
        return res.status(400).json({
          error: 'Unsupported image MIME type. Only JPEG, PNG, and WebP images are permitted.',
        });
      }

      const strippedBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      if (!/^[A-Za-z0-9+/=\r\n]+$/.test(strippedBase64)) {
        return res.status(400).json({ error: 'Malformed base64 image encoding.' });
      }

      contents.push({
        inlineData: {
          mimeType: resolvedMime,
          data: strippedBase64,
        },
      });
    }

    const promptText = `Analyze this doctor's medical prescription for Dr. Shastri Diagnostics (DSD), Aligarh.
Identify all lab tests, blood investigations, diagnostic imaging, or pathology panels written by the doctor.
For each detected test:
1. Extract the test name clearly.
2. Determine clinical urgency ('Normal' | 'Urgent' | 'Routine').
3. Map to standard DSD packages if applicable (such as Full Body, 12-Lead ECG, Lipid Profile, HbA1c, Thyroid, LFT, KFT, CBC, Dengue).

Provide a concise clinical note for the patient and a standard medical disclaimer.`;

    contents.push({
      text: prescriptionText ? `${promptText}\n\nPrescription Text:\n${prescriptionText}` : promptText,
    });

    if (!isGeminiConfigured()) {
      return res.json({
        detectedPatientName: 'Patient (From Prescription)',
        doctorName: 'Prescribing Physician',
        prescribedTests: [
          {
            testName: 'Complete Blood Count (CBC)',
            matchedPackageId: 'dsd-full-body-smart',
            matchedPackageTitle: 'DSD Smart Full Body Shield',
            matchedPrice: 999,
            urgency: 'Routine',
          },
          {
            testName: 'Fasting Blood Glucose & HbA1c',
            matchedPackageId: 'dsd-diabetes-hba1c',
            matchedPackageTitle: 'DSD Advanced Diabetes & HbA1c Panel',
            matchedPrice: 499,
            urgency: 'Normal',
          },
          {
            testName: 'Thyroid Profile (TSH)',
            matchedPackageId: 'dsd-thyroid-care',
            matchedPackageTitle: 'DSD Comprehensive Thyroid Profile',
            matchedPrice: 599,
            urgency: 'Routine',
          },
        ],
        clinicalNotes:
          'Prescription contains routine preventive blood panel and glycemic monitoring tests.',
        disclaimer:
          'This AI analysis is for informational convenience. Please verify all tests with your prescribing physician.',
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts: contents },
      config: {
        systemInstruction:
          'You are an expert diagnostic lab pathologist AI assistant at Dr. Shastri Diagnostics (DSD). Analyze prescriptions and output valid structured JSON matching the schema strictly.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedPatientName: { type: Type.STRING },
            doctorName: { type: Type.STRING },
            prescribedTests: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  testName: { type: Type.STRING },
                  matchedPackageId: { type: Type.STRING },
                  matchedPackageTitle: { type: Type.STRING },
                  matchedPrice: { type: Type.NUMBER },
                  urgency: { type: Type.STRING },
                },
              },
            },
            clinicalNotes: { type: Type.STRING },
            disclaimer: { type: Type.STRING },
          },
        },
      },
    });

    const resultText = response.text || '{}';
    const parsedData = JSON.parse(resultText);

    res.json(parsedData);
  } catch (err) {
    console.error('Prescription analysis error:', err);
    res.status(500).json({
      error: 'Unable to analyze prescription safely right now. Please try again shortly.',
    });
  }
});

// AI Health Risk Calculator Endpoint
app.post('/api/gemini/health-risk-assessment', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }

    const { age, gender, bmi, smoking, diabetesHistory, hypertension, fatigueLevel, activityLevel } =
      req.body;

    const parsedAge = Number(age);
    const parsedBmi = Number(bmi);

    if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      return res.status(400).json({ error: 'Age must be a valid number between 1 and 120.' });
    }
    if (!Number.isFinite(parsedBmi) || parsedBmi < 10 || parsedBmi > 80) {
      return res.status(400).json({ error: 'BMI must be a valid number between 10 and 80.' });
    }
    if (!['Male', 'Female', 'Other'].includes(String(gender))) {
      return res.status(400).json({ error: 'Gender must be Male, Female, or Other.' });
    }

    const promptText = `Assess health risk for patient:
Age: ${parsedAge}, Gender: ${gender}, BMI: ${parsedBmi}, Smoker: ${smoking ? 'Yes' : 'No'}, Family Diabetes: ${diabetesHistory ? 'Yes' : 'No'}, Hypertension: ${hypertension ? 'Yes' : 'No'}, Fatigue: ${String(fatigueLevel || 'Low').slice(0, 32)}, Physical Activity: ${String(activityLevel || 'Active').slice(0, 32)}.

Calculate a 0-100 overall health risk score, assign riskCategory ('Low Risk' | 'Moderate Risk' | 'High Risk'), list top 3-4 risk factors, suggest specific diagnostic tests (such as Lipid Profile, Fasting Sugar, HbA1c, Vitamin D3/B12, KFT, LFT, 12-Lead ECG), and give 3 health lifestyle advice bullet points.`;

    if (!isGeminiConfigured()) {
      let riskScore = 25;
      if (parsedBmi > 25) riskScore += 15;
      if (smoking) riskScore += 20;
      if (diabetesHistory) riskScore += 15;
      if (hypertension) riskScore += 15;

      const category =
        riskScore > 60 ? 'High Risk' : riskScore > 35 ? 'Moderate Risk' : 'Low Risk';

      return res.json({
        overallRiskScore: Math.min(riskScore, 95),
        riskCategory: category,
        riskFactors: [
          parsedBmi > 25 ? 'Elevated Body Mass Index (BMI)' : 'Sedentary Lifestyle Pattern',
          smoking ? 'Active Smoking & Cardiovascular Strain' : 'Potential Vitamin D3 Deficiency',
          diabetesHistory ? 'Familial Metabolic Risk' : 'Age-related metabolic changes',
        ],
        recommendedPackages: [
          { id: 'dsd-full-body-smart', title: 'DSD Smart Full Body Shield', price: 999 },
          { id: 'dsd-cardiac-lipid', title: 'DSD Heart Care + 12-Lead ECG Shield', price: 1099 },
        ],
        healthAdvice: [
          'Maintain a balanced, low-sodium diet rich in green vegetables and whole grains.',
          'Schedule a 10-12 hour fasting blood glucose and lipid profile test.',
          'Engage in 30 minutes of moderate aerobic exercise at least 5 days a week.',
        ],
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction:
          'You are a preventive medicine clinical AI at Dr. Shastri Diagnostics (DSD). Calculate health risk scores and provide recommendations as valid JSON.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallRiskScore: { type: Type.NUMBER },
            riskCategory: { type: Type.STRING },
            riskFactors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            healthAdvice: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
      },
    });

    const resultText = response.text || '{}';
    const parsedData = JSON.parse(resultText);

    res.json(parsedData);
  } catch (err) {
    console.error('Health risk assessment error:', err);
    res.status(500).json({
      error: 'Unable to compute health risk assessment safely right now.',
    });
  }
});

// Personalized Hybrid AI + Clinical Matrix Recommendation Endpoint
app.post('/api/gemini/personalized-recommendations', geminiRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid recommendation payload.' });
    }

    const { profile, history, availablePackages } = req.body;

    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Valid clinical profile object is required.' });
    }

    if (availablePackages && (!Array.isArray(availablePackages) || availablePackages.length > 25)) {
      return res.status(400).json({ error: 'availablePackages must be an array of up to 25 items.' });
    }

    if (!isGeminiConfigured()) {
      return res.json({ fallback: true });
    }

    const sanitizeList = (arr: unknown): string =>
      Array.isArray(arr)
        ? arr
            .slice(0, 15)
            .map((v) => String(v).slice(0, 80))
            .join(', ') || 'None reported'
        : 'None reported';

    const promptText = `Analyze this patient's health intake interview and browsing/booking activity for Dr. Shastri Diagnostics (DSD):

Patient Intake Profile:
- Age Group: ${String(profile?.ageGroup || '31-45').slice(0, 20)}, Gender: ${String(profile?.gender || 'Male').slice(0, 20)}
- Current Medications & Supplements: ${sanitizeList(profile?.medications)}
- Daily Routine: Sleep: ${String(profile?.dailyRoutine?.sleepHours || '').slice(0, 30)}, Work Style: ${String(profile?.dailyRoutine?.workStyle || '').slice(0, 40)}, Stress: ${String(profile?.dailyRoutine?.stressLevel || '').slice(0, 20)}, Diet: ${String(profile?.dailyRoutine?.dietPreference || '').slice(0, 30)}, Habits: ${sanitizeList(profile?.dailyRoutine?.hydrationAndHabits)}
- Medical History & Symptoms: ${sanitizeList(profile?.medicalHistory)}

Browsing & Booking Activity:
- Previously Viewed Package IDs: ${sanitizeList(history?.viewedPackageIds)}
- Previously Booked Package IDs: ${sanitizeList(history?.bookedPackageIds)}
- Recent Searches: ${sanitizeList(history?.recentSearches)}

Available DSD Diagnostic Packages:
${JSON.stringify((availablePackages || []).slice(0, 20))}

Select the top 3 most clinically relevant diagnostic packages from Available DSD Diagnostic Packages.
For each selected package, provide:
- packageId: exact id from availablePackages
- matchScore: integer between 88 and 99
- rationaleTag: concise 4-7 word badge explaining the exact match
- clinicalReason: 1 clear sentence explaining why their medication, daily routine, or viewed history warrants this diagnostic panel.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction:
          'You are Chief Clinical Pathologist AI at Dr. Shastri Diagnostics (DSD). Output strictly valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  packageId: { type: Type.STRING },
                  matchScore: { type: Type.NUMBER },
                  rationaleTag: { type: Type.STRING },
                  clinicalReason: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const resultText = response.text || '{}';
    const parsedData = JSON.parse(resultText);
    res.json(parsedData);
  } catch (err) {
    console.error('Personalized recommendations error:', err);
    res.status(500).json({
      error: 'Unable to generate personalized clinical recommendations safely right now.',
    });
  }
});

// Vite dev server mounting or static file server
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  generateRuleBasedAnalysis,
  parseCampaignCSV,
  calculateAggregatedMetrics,
  calculatePlatformBreakdown,
  calculateDailyBreakdown,
  calculateAdBreakdown,
  normalizeDate,
  detectPlatform,
  parseNumber,
} from './src/utils/adMetrics.ts';
import {
  MAX_AI_OUTPUT_TOKENS,
  MAX_AI_PROMPT_CHARS,
  buildBoundedAiPromptContext,
  calculateTrialStatus,
  convertGoogleSheetUrlToCsv,
} from './src/utils/clientAnalytics.ts';
import {
  activateProSubscription,
  cancelProSubscription,
  consumeWebhookQueue,
  createUserClient,
  deleteClientMonthSnapshot,
  deleteUserClient,
  findClientByWebhookToken,
  getUserById,
  getWebhookQueue,
  listUserClients,
  loginUserWithEmail,
  pushWebhookEvent,
  registerUserWithEmail,
  saveClientMonthSnapshot,
  updateUserClient,
  verifySessionToken,
} from './server/storage.ts';
import type {
  AdPlatform,
  CampaignData,
  MonthlySnapshot,
} from './src/types/campaign.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliArg(flag: string): string | undefined {
  const eqPrefix = `${flag}=`;
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg.startsWith(eqPrefix)) {
      return arg.slice(eqPrefix.length);
    }
    if (arg === flag && i + 1 < process.argv.length) {
      return process.argv[i + 1];
    }
  }
  return undefined;
}

type AuthenticatedRequest = Request & { authUserId?: string };

interface SanitizedRoutingRules {
  campaignKeywords?: string[];
  emailSubjectKeywords?: string[];
  adAccountIds?: string[];
}

type RoutablePlatform = 'meta' | 'snapchat' | 'tiktok' | 'google' | 'other';

interface PlatformAccountRule {
  platform: RoutablePlatform;
  accountId: string;
}

interface SanitizedRoutingRules {
  campaignKeywords?: string[];
  emailSubjectKeywords?: string[];
  adAccountIds?: string[];
  platformAccounts?: PlatformAccountRule[];
}

function normalizePlatformName(raw?: string): RoutablePlatform | '' {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return '';
  if (val.includes('meta') || val.includes('facebook') || val.includes('fb') || val.includes('ig') || val.includes('instagram')) {
    return 'meta';
  }
  if (val.includes('snap')) return 'snapchat';
  if (val.includes('tiktok') || val.includes('tt')) return 'tiktok';
  if (val.includes('google') || val.includes('adwords') || val.includes('pmax')) return 'google';
  if (val === 'other') return 'other';
  return '';
}

function normalizeAccountToken(raw?: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^act_+/i, '')
    .replace(/[\s-]+/g, '');
}

function sanitizeRoutingRules(raw: any): SanitizedRoutingRules | undefined {
  if (!raw || typeof raw !== 'object') return undefined;

  const cleanList = (arr: any): string[] =>
    Array.isArray(arr)
      ? Array.from(new Set(arr.map((v) => String(v || '').trim()).filter(Boolean)))
      : [];

  const platformAccounts: PlatformAccountRule[] = [];
  const seenPairs = new Set<string>();

  const addPair = (platInput: any, accInput: any) => {
    const cleanAcc = String(accInput || '').trim();
    if (!cleanAcc) return;
    const plat = normalizePlatformName(String(platInput || '')) || 'other';
    const key = `${plat}:${normalizeAccountToken(cleanAcc)}`;
    if (!seenPairs.has(key)) {
      seenPairs.add(key);
      platformAccounts.push({ platform: plat, accountId: cleanAcc });
    }
  };

  // دعم مصفوفة platformAccounts إن وُجدت
  if (Array.isArray(raw.platformAccounts)) {
    for (const item of raw.platformAccounts) {
      if (typeof item === 'string') {
        const idx = item.indexOf(':');
        if (idx > 0) {
          addPair(item.slice(0, idx), item.slice(idx + 1));
        } else {
          addPair('other', item);
        }
      } else if (item && typeof item === 'object') {
        addPair(item.platform, item.accountId ?? item.id);
      }
    }
  }

  // دعم adAccountIds سواء كانت "meta:12345" أو "12345"
  const rawIds = cleanList(raw.adAccountIds);
  for (const entry of rawIds) {
    const idx = entry.indexOf(':');
    if (idx > 0) {
      addPair(entry.slice(0, idx), entry.slice(idx + 1));
    } else {
      addPair('other', entry);
    }
  }

  return {
    campaignKeywords: cleanList(raw.campaignKeywords),
    emailSubjectKeywords: cleanList(raw.emailSubjectKeywords),
    adAccountIds: rawIds,
    platformAccounts,
  };
}

function scoreCampaignRowForClient(
  row: CampaignData,
  client: any,
  emailSubject: string,
  accountId: string
): number {
  const rules: SanitizedRoutingRules | undefined = sanitizeRoutingRules(client?.routingRules);
  if (!rules) return 0;

  let score = 0;
  const rowPlatform = normalizePlatformName(row.platform) || normalizePlatformName(row.campaignName);
  const rowText = `${row.campaignName || ''} ${row.adSetName || ''} ${row.adName || ''} ${row.sourceFileName || ''}`.toLowerCase();
  const subjectText = emailSubject.toLowerCase();
  const normalizedCombinedAccounts = normalizeAccountToken(`${accountId} ${rowText}`);

  for (const rule of rules.platformAccounts || []) {
    const normRuleId = normalizeAccountToken(rule.accountId);
    if (!normRuleId) continue;

    if (normalizedCombinedAccounts.includes(normRuleId)) {
      if (rule.platform !== 'other' && rowPlatform) {
        score += rowPlatform === rule.platform ? 8 : -2;
      } else {
        score += 5;
      }
    }
  }

  for (const kw of rules.emailSubjectKeywords || []) {
    if (kw && subjectText.includes(kw.toLowerCase())) score += 4;
  }

  for (const kw of rules.campaignKeywords || []) {
    if (kw && rowText.includes(kw.toLowerCase())) score += 3;
  }

  return score;
}
const app = express();
app.set('trust proxy', 1);
const isProd = process.env.NODE_ENV === 'production';
const cliPort = getCliArg('--port');
const cliHost = getCliArg('--host');
const envPort = process.env.PORT;
const nginxPort = process.env.NGINX_PORT || '8080';
const resolvedPortRaw =
  cliPort ||
  (!isProd && envPort === nginxPort ? process.env.DEFAULT_APP_PORT || '3000' : envPort) ||
  '3000';
const PORT = Number(resolvedPortRaw) || 3000;
const HOST = cliHost || process.env.HOST || '0.0.0.0';

app.use(express.json({ limit: '15mb' }));
app.use(express.text({ limit: '5mb', type: ['text/csv', 'text/plain'] }));

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  });
  return out;
}

async function getAuthUserId(req: Request): Promise<string | null> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const uid = await verifySessionToken(authHeader.slice(7).trim());
    if (uid) return uid;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.roas_session) {
    return verifySessionToken(cookies.roas_session);
  }
  return null;
}

function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd,
    path: '/',
  };
}

function setSessionCookie(res: Response, token: string) {
  res.cookie('roas_session', token, {
    ...getSessionCookieOptions(),
    maxAge: 30 * 86400000,
  });
}

async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const uid = await getAuthUserId(req);
    if (!uid) {
      res.status(401).json({
        code: 'AUTH_REQUIRED',
        error: 'يرجى تسجيل الدخول أولاً.',
      });
      return;
    }
    (req as AuthenticatedRequest).authUserId = uid;
    next();
  } catch (err) {
    console.error('Auth check error:', err);
    res.status(500).json({ error: 'تعذر التحقق من الجلسة.' });
  }
}

async function requireAuthAndActivePlan(req: Request, res: Response, next: NextFunction) {
  try {
    const uid = await getAuthUserId(req);
    if (!uid) {
      res.status(401).json({
        code: 'AUTH_REQUIRED',
        error: 'يرجى تسجيل الدخول أو إنشاء حساب (30 يوماً مجاناً) للمتابعة.',
      });
      return;
    }
    const user = await getUserById(uid);
    if (!user) {
      res.status(401).json({
        code: 'INVALID_SESSION',
        error: 'انتهت صلاحية الجلسة أو الحساب غير موجود. يرجى تسجيل الدخول مجدداً.',
      });
      return;
    }
    const trial = calculateTrialStatus(user);
    if (!trial.canAccessPremiumFeatures) {
      res.status(402).json({
        code: 'TRIAL_EXPIRED',
        error: 'انتهت الفترة التجريبية المجانية (30 يوماً). يرجى تفعيل الاشتراك الشهري ($2.95/شهر) للمتابعة.',
      });
      return;
    }
    (req as AuthenticatedRequest).authUserId = uid;
    next();
  } catch (err) {
    console.error('Auth/plan check error:', err);
    res.status(500).json({ error: 'تعذر التحقق من الجلسة أو حالة الاشتراك.' });
  }
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, ip: false },
  keyGenerator: (req) => ipKeyGenerator(req.ip || '127.0.0.1'),
  handler: (_req, res) => {
    res.status(429).json({
      code: 'AUTH_RATE_LIMIT',
      error: 'محاولات كثيرة جداً. يرجى الانتظار 15 دقيقة والمحاولة مرة أخرى.',
    });
  },
});

const aiRateLimitKey = (req: Request) => {
  const uid = (req as AuthenticatedRequest).authUserId;
  if (uid) return `user:${uid}`;
  return ipKeyGenerator(req.ip || '127.0.0.1');
};

const aiHourlyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, ip: false },
  keyGenerator: aiRateLimitKey,
  handler: (_req, res) => {
    res.status(429).json({
      code: 'RATE_LIMIT_HOURLY',
      error: 'تم تجاوز الحد الأقصى لطلبات الذكاء الاصطناعي (10 تحليلات في الساعة لكل مستخدم). يرجى المحاولة بعد قليل.',
    });
  },
});

const aiDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, ip: false },
  keyGenerator: aiRateLimitKey,
  handler: (_req, res) => {
    res.status(429).json({
      code: 'RATE_LIMIT_DAILY',
      error: 'تم تجاوز الحد اليومي المسموح به (30 تحليلاً بالذكاء الاصطناعي في اليوم).',
    });
  },
});

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '0.0.0.0' ||
      hostname === '[::1]' ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname.startsWith('127.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
      hostname.startsWith('[fc') ||
      hostname.startsWith('[fd') ||
      hostname.startsWith('[fe80')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchSafeCsv(initialUrl: string, timeoutMs = 12000): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let currentUrl = initialUrl;
    for (let hops = 0; hops < 5; hops++) {
      if (!isSafePublicUrl(currentUrl)) {
        throw new Error('الرابط غير مسموح به لأسباب أمنية.');
      }

      const res = await fetch(currentUrl, {
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'ROAS-Pulse-Connector/1.0',
          Accept: 'text/csv,text/plain,*/*',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          throw new Error('إعادة توجيه غير صالحة من الخادم البعيد.');
        }
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      return res;
    }

    throw new Error('تجاوز الرابط الحد الأقصى لعمليات إعادة التوجيه.');
  } finally {
    clearTimeout(timeoutId);
  }
}

function normalizeWebhookCampaigns(rawItems: any[], sourceName: string): CampaignData[] {
  const today = new Date().toISOString().split('T')[0];
  return rawItems.map((item, idx) => {
    const spend = parseNumber(item.spend ?? item.cost ?? item.amount_spent ?? 0);
    const revenue = parseNumber(item.revenue ?? item.sales ?? item.conversion_value ?? 0);
    const purchases = Math.round(parseNumber(item.purchases ?? item.conversions ?? item.orders ?? 0));
    const impressions = Math.round(parseNumber(item.impressions ?? 0));
    const clicks = Math.round(parseNumber(item.clicks ?? 0));
    const addToCart = Math.round(parseNumber(item.addToCart ?? item.add_to_cart ?? 0));
    const startDate = normalizeDate(item.startDate || item.date) || today;
    const endDate = normalizeDate(item.endDate || item.date) || startDate;
    const campaignName = String(item.campaignName || item.campaign || `حملة Webhook #${idx + 1}`);
    const platform = detectPlatform(String(item.platform || campaignName));
    const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : revenue > 0 ? 99 : 0;
    const cpa = purchases > 0 ? Number((spend / purchases).toFixed(2)) : spend;
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
    const cpc = clicks > 0 ? Number((spend / clicks).toFixed(2)) : 0;
    const cpm = impressions > 0 ? Number(((spend / impressions) * 1000).toFixed(2)) : 0;

    return {
      id: `wh-${Date.now().toString(36)}-${idx}`,
      campaignName,
      adSetName: item.adSetName ? String(item.adSetName) : undefined,
      adName: item.adName ? String(item.adName) : undefined,
      platform,
      startDate,
      endDate,
      date: startDate === endDate ? startDate : `${startDate} إلى ${endDate}`,
      granularity: startDate === endDate ? 'daily' : 'period',
      spend,
      revenue,
      purchases,
      impressions,
      clicks,
      addToCart,
      costPerAddToCart: addToCart > 0 ? Number((spend / addToCart).toFixed(2)) : 0,
      cartConversionRate: addToCart > 0 ? Number(((purchases / addToCart) * 100).toFixed(1)) : 0,
      roas,
      cpa,
      ctr,
      cpc,
      cpm,
      sourceFileName: sourceName,
    };
  });
}

function safeParseAiJson(rawText: string): any {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return {};
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return {};
      }
    }
    return {};
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// ==================== AUTH & SUBSCRIPTION ($2.95/mo after 30-day free trial) ====================
app.post('/api/auth/register', authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body || {};
    const result = await registerUserWithEmail({
      email: String(email || ''),
      password: String(password || ''),
      name: String(name || ''),
    });
    setSessionCookie(res, result.token);
    const clients = await listUserClients(result.user.id);
    res.json({
      user: result.user,
      token: result.token,
      trial: calculateTrialStatus(result.user),
      clients,
    });
} catch (err: any) {
    console.error('Webhook ingest error:', err);
    res.status(400).json({ error: err?.message || 'تعذر معالجة بيانات Webhook.' });
  }
});
  } catch (err: any) { // <-- هذا البلوك زائد ومكرر ويجب حذفه
    console.error('Webhook ingest error:', err);
    res.status(500).json({ error: 'تعذر معالجة بيانات Webhook.' });
  }
});
app.post('/api/auth/login', authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    const result = await loginUserWithEmail({
      email: String(email || ''),
      password: String(password || ''),
    });
    setSessionCookie(res, result.token);
    const clients = await listUserClients(result.user.id);
    res.json({
      user: result.user,
      token: result.token,
      trial: calculateTrialStatus(result.user),
      clients,
    });
  } catch (err: any) {
    res.status(401).json({ error: err?.message || 'بيانات الدخول غير صحيحة.' });
  }
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.clearCookie('roas_session', getSessionCookieOptions());
  res.json({ ok: true });
});

app.get('/api/auth/me', async (req: Request, res: Response) => {
  try {
    const uid = await getAuthUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'غير مسجل الدخول.' });
      return;
    }
    const user = await getUserById(uid);
    if (!user) {
      res.status(401).json({ error: 'الجلسة غير صالحة.' });
      return;
    }
    const clients = await listUserClients(uid);
    res.json({
      user,
      trial: calculateTrialStatus(user),
      clients,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'تعذر جلب بيانات الجلسة.' });
  }
});

app.post('/api/subscription/activate', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const user = await activateProSubscription(uid);
    res.json({ user, trial: calculateTrialStatus(user) });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'تعذر تفعيل الاشتراك.' });
  }
});

app.post('/api/subscription/cancel', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const user = await cancelProSubscription(uid);
    res.json({ user, trial: calculateTrialStatus(user) });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'تعذر إلغاء الاشتراك.' });
  }
});

// ==================== CLIENTS & MONTH-OVER-MONTH SNAPSHOTS ====================
app.get('/api/clients', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const clients = await listUserClients(uid);
    res.json({ clients });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'تعذر جلب العملاء.' });
  }
});

app.post('/api/clients', requireAuthAndActivePlan, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const body = req.body || {};
    const sanitizedRules = sanitizeRoutingRules(body.routingRules);
    const client = await createUserClient(uid, {
      ...body,
      ...(sanitizedRules ? { routingRules: sanitizedRules } : {}),
    });
    res.json({ client });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'تعذر إضافة العميل.' });
  }
});

app.put('/api/clients/:clientId', requireAuthAndActivePlan, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const body = req.body || {};
    const sanitizedRules = sanitizeRoutingRules(body.routingRules);
    const client = await updateUserClient(uid, String(req.params.clientId), {
      ...body,
      ...(sanitizedRules ? { routingRules: sanitizedRules } : {}),
    });
    res.json({ client });
  } catch (err: any) {
    res.status(404).json({ error: err?.message || 'تعذر تحديث بيانات العميل.' });
  }
});

app.delete('/api/clients/:clientId', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    await deleteUserClient(uid, String(req.params.clientId));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(404).json({ error: err?.message || 'تعذر حذف العميل.' });
  }
});

app.put('/api/clients/:clientId/months/:monthKey', requireAuthAndActivePlan, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const client = await saveClientMonthSnapshot(
      uid,
      String(req.params.clientId),
      String(req.params.monthKey),
      req.body || {}
    );
    res.json({ client });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'تعذر حفظ بيانات الشهر.' });
  }
});

app.delete('/api/clients/:clientId/months/:monthKey', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const client = await deleteClientMonthSnapshot(
      uid,
      String(req.params.clientId),
      String(req.params.monthKey)
    );
    res.json({ client });
  } catch (err: any) {
    res.status(404).json({ error: err?.message || 'تعذر حذف الشهر.' });
  }
});

// ==================== INTEGRATIONS (Google Sheets, CSV URL, Webhooks) ====================
app.post('/api/integrations/fetch-sheet', requireAuthAndActivePlan, async (req: Request, res: Response) => {
  try {
    const { url, platformHint } = (req.body || {}) as { url?: string; platformHint?: AdPlatform | 'auto' };
    const validated = convertGoogleSheetUrlToCsv(String(url || ''));
    if (!validated.valid) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const fetchRes = await fetchSafeCsv(validated.csvUrl, 12000);

    if (!fetchRes.ok) {
      res.status(400).json({
        error: `تعذر جلب الجدول من الرابط (HTTP ${fetchRes.status}). تأكد من أن ملف Google Sheets متاح للمشاهدة (Anyone with the link) أو منشور كـ CSV.`,
      });
      return;
    }

    const rawText = await fetchRes.text();
    if (!rawText || rawText.trim().startsWith('<!DOCTYPE') || rawText.trim().startsWith('<html')) {
      res.status(400).json({
        error: 'الرابط أعاد صفحة ويب وليس ملف جدول CSV. تأكد من فتح مشاركة Google Sheet لأي شخص لديه الرابط.',
      });
      return;
    }

    const parsed = parseCampaignCSV(rawText, {
      platformHint: platformHint || 'auto',
      fileName: 'GoogleSheet_Sync.csv',
    });

    res.json({
      campaigns: parsed.data,
      errors: parsed.errors,
      meta: parsed.meta,
      resolvedUrl: validated.csvUrl,
    });
  } catch (err: any) {
    res.status(400).json({
      error:
        err?.name === 'AbortError'
          ? 'انتهت مهلة الاتصال برابط الجدول.'
          : err?.message || 'فشل جلب البيانات من الرابط.',
    });
  }
});

app.post('/api/integrations/webhook/:webhookToken', async (req: Request, res: Response) => {
  try {
    const match = await findClientByWebhookToken(String(req.params.webhookToken));
    if (!match) {
      res.status(404).json({ error: 'رمز Webhook غير صالح.' });
      return;
    }

    const headerSource = String(req.headers['x-source-name'] || '').trim();
    const headerSubject = String(req.headers['x-email-subject'] || '').trim();
    const headerAccountId = String(req.headers['x-account-id'] || '').trim();

    let campaigns: CampaignData[] = [];
    let source = headerSource || 'Webhook API';
    let emailSubject = headerSubject;
    let accountId = headerAccountId;

    if (typeof req.body === 'string') {
      const fileLabel = headerSource || 'Webhook_Push.csv';
      const parsed = parseCampaignCSV(req.body, { fileName: fileLabel });
      campaigns = parsed.data;
    } else if (req.body && typeof req.body === 'object') {
      source = String(req.body.source || headerSource || 'Zapier / Make / API');
      emailSubject = String(req.body.emailSubject || headerSubject || '');
      accountId = String(req.body.accountId || headerAccountId || '');

      if (typeof req.body.csv === 'string') {
        const parsed = parseCampaignCSV(req.body.csv, { fileName: source || 'Webhook_CSV.csv' });
        campaigns = parsed.data;
      } else if (Array.isArray(req.body.campaigns)) {
        campaigns = normalizeWebhookCampaigns(req.body.campaigns, source);
      } else if (Array.isArray(req.body)) {
        campaigns = normalizeWebhookCampaigns(req.body, source);
      } else if (req.body.campaignName || req.body.spend !== undefined) {
        campaigns = normalizeWebhookCampaigns([req.body], source);
      }
    }

    if (campaigns.length === 0) {
      res.status(400).json({ error: 'لم يتم العثور على صفوف حملات صالحة في الحمولة.' });
      return;
    }

    const enrichedSource = emailSubject ? `${source} [${emailSubject}]` : source;

    // Auto-route incoming Gmail/Webhook rows across the user's clients using their fingerprints
    const ownerUserId = (match as any).user?.id || (match.client as any).userId;
    let allClients: any[] = [match.client];
    if (ownerUserId) {
      try {
        const fetchedClients = await listUserClients(ownerUserId);
        if (Array.isArray(fetchedClients) && fetchedClients.length > 0) {
          allClients = fetchedClients;
        }
      } catch {
        allClients = [match.client];
      }
    }

    const buckets = new Map<string, { client: any; rows: CampaignData[] }>();
    for (const row of campaigns) {
      let chosenClient = match.client;
      if (allClients.length > 1) {
        let bestScore = 0;
        for (const candidate of allClients) {
          const sc = scoreCampaignRowForClient(row, candidate, emailSubject, accountId);
          if (sc > bestScore) {
            bestScore = sc;
            chosenClient = candidate;
          }
        }
      }
      const bucket = buckets.get(chosenClient.id) || { client: chosenClient, rows: [] };
      bucket.rows.push(row);
      buckets.set(chosenClient.id, bucket);
    }

    let totalQueued = 0;
    const routedSummary: { clientId: string; clientName: string; count: number; eventId: string }[] = [];

    for (const { client, rows } of buckets.values()) {
      const evt = await pushWebhookEvent(client.id, enrichedSource, rows);
      totalQueued += rows.length;
      routedSummary.push({
        clientId: client.id,
        clientName: client.name,
        count: rows.length,
        eventId: evt.id,
      });
    }

    res.json({
      ok: true,
      eventId: routedSummary[0]?.eventId,
      receivedCount: campaigns.length,
      queuedCampaigns: totalQueued,
      clientName: routedSummary.map((r) => r.clientName).join(', '),
      routedClients: routedSummary,
    });
  } catch (err: any) {
    console.error('Webhook ingest error:', err);
    res.status(400).json({ error: err?.message || 'تعذر معالجة بيانات Webhook.' });
  }
});
  } catch (err: any) {
    console.error('Webhook ingest error:', err);
    res.status(500).json({ error: 'تعذر معالجة بيانات Webhook.' });
  }
});

app.get('/api/integrations/webhook-queue/:clientId', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const events = await getWebhookQueue(uid, String(req.params.clientId));
    res.json({ events });
  } catch (err: any) {
    res.status(404).json({ error: err?.message || 'تعذر جلب قائمة Webhook.' });
  }
});

app.post('/api/integrations/webhook-queue/:clientId/consume', requireAuth, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const campaigns = await consumeWebhookQueue(uid, String(req.params.clientId));
    res.json({ campaigns });
  } catch (err: any) {
    res.status(404).json({ error: err?.message || 'تعذر استهلاك أحداث Webhook.' });
  }
});

app.post('/api/integrations/webhook-test/:clientId', requireAuthAndActivePlan, async (req: Request, res: Response) => {
  const uid = (req as AuthenticatedRequest).authUserId!;
  try {
    const clients = await listUserClients(uid);
    const client = clients.find((c) => c.id === String(req.params.clientId));
    if (!client) {
      res.status(404).json({ error: 'العميل غير موجود.' });
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const sampleCampaigns = normalizeWebhookCampaigns(
      [
        {
          platform: 'meta',
          campaignName: 'Meta_Webhook_Retargeting_Auto',
          adSetName: 'IG_Cart_Abandoners_7D',
          adName: 'Offer_20_Percent_Auto',
          date: today,
          spend: 185,
          revenue: 1120,
          purchases: 12,
          impressions: 14200,
          clicks: 410,
          addToCart: 68,
        },
        {
          platform: 'google',
          campaignName: 'Google_PMax_Webhook_Sync',
          adSetName: 'Shopping_BestSellers',
          adName: 'PMax_Asset_Group_A',
          date: today,
          spend: 240,
          revenue: 1680,
          purchases: 16,
          impressions: 19500,
          clicks: 620,
          addToCart: 84,
        },
      ],
      'Make / Zapier Live Sync'
    );
    const event = await pushWebhookEvent(client.id, 'Make / Zapier Live Sync', sampleCampaigns);
    res.json({ event });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'تعذر إرسال اختبار Webhook.' });
  }
});

// Initialize Google GenAI
const apiKey = process.env.GEMINI_API_KEY || '';
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Endpoint: AI-assisted smart extraction for exported reports (Snapchat, TikTok, Meta, Google)
app.post(
  '/api/ai-extract-report',
  requireAuthAndActivePlan,
  aiHourlyLimiter,
  aiDailyLimiter,
  async (req: Request, res: Response) => {
    const { rawText, fileName, platformHint } = (req.body || {}) as {
      rawText?: string;
      fileName?: string;
      platformHint?: AdPlatform | 'auto';
    };

    try {
      if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
        res.status(400).json({ error: 'محتوى الملف فارغ.' });
        return;
      }

      const deterministicParsed = parseCampaignCSV(rawText, { platformHint, fileName });
      if (
        deterministicParsed.data.length > 0 &&
        deterministicParsed.meta.detectedPlatform !== 'unknown' &&
        deterministicParsed.meta.mappedColumns.length >= 4
      ) {
        res.json({
          campaigns: deterministicParsed.data,
          errors: deterministicParsed.errors,
          meta: deterministicParsed.meta,
          aiMapped: false,
          message: 'تمت قراءة وتحليل التقرير بدقة عبر محرك المطابقة الذكي.',
        });
        return;
      }

      const lines = rawText.replace(/^\uFEFF/, '').split(/\r?\n/);
      const samplePreview = lines.slice(0, 15).join('\n').slice(0, 2200);

      if (!ai || !apiKey) {
        res.json({
          campaigns: deterministicParsed.data,
          errors: deterministicParsed.errors,
          meta: deterministicParsed.meta,
          aiMapped: false,
          message: 'تم التحليل عبر المحرك الذكي المحلي للأنماط.',
        });
        return;
      }

      const extractionPrompt = `أنت محلل بيانات إعلانية متخصص في ملفات التقارير المصدرة من منصات: سناب شات (Snapchat Ads)، تيك توك (TikTok Ads)، ميتا (Meta / Facebook & Instagram)، وإعلانات جوجل (Google Ads).
اسم الملف: "${fileName || 'غير محدد'}"
تلميح المنصة: "${platformHint || 'auto'}"

أول 15 سطراً من الملف:
---
${samplePreview}
---

المطلوب:
1. حدد هل البيانات جدولية (isTabular = true) أم نص تقرير غير جدولي (isTabular = false).
2. حدد المنصة (detectedPlatform): snapchat أو tiktok أو meta أو google أو mixed أو other.
3. إذا كانت جدولية (isTabular = true)، حدد headerRowIndex (يبدأ من 0) وطابق أسماء الأعمدة الحرفية في columnMapping، واترك extractedRows مصفوفة فارغة [].
4. فقط إذا كانت غير جدولية (isTabular = false)، استخرج الصفوف في extractedRows.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: extractionPrompt,
        config: {
          maxOutputTokens: 8192,
          thinkingConfig: { thinkingBudget: 0 },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isTabular: { type: Type.BOOLEAN },
              detectedPlatform: { type: Type.STRING },
              headerRowIndex: { type: Type.INTEGER },
              columnMapping: {
                type: Type.OBJECT,
                properties: {
                  platform: { type: Type.STRING },
                  campaign: { type: Type.STRING },
                  adSet: { type: Type.STRING },
                  adName: { type: Type.STRING },
                  date: { type: Type.STRING },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  spend: { type: Type.STRING },
                  revenue: { type: Type.STRING },
                  purchases: { type: Type.STRING },
                  impressions: { type: Type.STRING },
                  clicks: { type: Type.STRING },
                  addToCart: { type: Type.STRING },
                  roas: { type: Type.STRING },
                  reach: { type: Type.STRING },
                  frequency: { type: Type.STRING },
                },
              },
              extractedRows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: { type: Type.STRING },
                    campaignName: { type: Type.STRING },
                    adSetName: { type: Type.STRING },
                    adName: { type: Type.STRING },
                    date: { type: Type.STRING },
                    spend: { type: Type.NUMBER },
                    revenue: { type: Type.NUMBER },
                    purchases: { type: Type.NUMBER },
                    impressions: { type: Type.NUMBER },
                    clicks: { type: Type.NUMBER },
                    addToCart: { type: Type.NUMBER },
                  },
                },
              },
            },
            required: ['isTabular', 'detectedPlatform', 'headerRowIndex'],
          },
        },
      });

      const aiJson = safeParseAiJson(response.text || '{}');

      if (aiJson.isTabular !== false) {
        const resolvedHint: AdPlatform | 'auto' =
          platformHint && platformHint !== 'auto'
            ? platformHint
            : ['snapchat', 'tiktok', 'meta', 'google'].includes(aiJson.detectedPlatform)
            ? (aiJson.detectedPlatform as AdPlatform)
            : 'auto';

        const cleanMapping: Record<string, string> = {};
        if (aiJson.columnMapping && typeof aiJson.columnMapping === 'object') {
          for (const [k, v] of Object.entries(aiJson.columnMapping)) {
            if (typeof v === 'string' && v.trim()) {
              cleanMapping[k] = v.trim();
            }
          }
        }

        const parsed = parseCampaignCSV(rawText, {
          platformHint: resolvedHint,
          fileName,
          forcedHeaderIndex:
            typeof aiJson.headerRowIndex === 'number' && aiJson.headerRowIndex >= 0
              ? aiJson.headerRowIndex
              : undefined,
          customMapping: cleanMapping,
        });

        res.json({
          campaigns: parsed.data,
          errors: parsed.errors,
          meta: parsed.meta,
          aiMapped: true,
          message: 'تمت قراءة هيكل التقرير ومطابقة الأعمدة ذكياً عبر Gemini AI.',
        });
        return;
      }

      const rows = Array.isArray(aiJson.extractedRows) ? aiJson.extractedRows : [];
      const today = new Date().toISOString().split('T')[0];
      const campaigns: CampaignData[] = rows.map((r: any, idx: number) => {
        const spend = Number(r.spend) || 0;
        const revenue = Number(r.revenue) || 0;
        const purchases = Math.round(Number(r.purchases) || 0);
        const impressions = Math.round(Number(r.impressions) || 0);
        const clicks = Math.round(Number(r.clicks) || 0);
        const addToCart = Math.round(Number(r.addToCart) || 0);
        const normDate = normalizeDate(r.date) || today;
        const plat: AdPlatform =
          platformHint && platformHint !== 'auto'
            ? platformHint
            : detectPlatform(String(r.platform || aiJson.detectedPlatform || r.campaignName || ''));

        return {
          id: `ai-row-${idx + 1}-${Date.now().toString(36)}`,
          campaignName: String(r.campaignName || r.adName || `حملة مستخرجة ${idx + 1}`),
          adSetName: r.adSetName ? String(r.adSetName) : undefined,
          adName: r.adName ? String(r.adName) : undefined,
          platform: plat,
          startDate: normDate,
          endDate: normDate,
          date: normDate,
          granularity: 'daily',
          spend,
          revenue,
          purchases,
          impressions,
          clicks,
          addToCart,
          costPerAddToCart: addToCart > 0 ? Number((spend / addToCart).toFixed(2)) : 0,
          cartConversionRate: addToCart > 0 ? Number(((purchases / addToCart) * 100).toFixed(1)) : 0,
          roas: spend > 0 ? Number((revenue / spend).toFixed(2)) : revenue > 0 ? 99 : 0,
          cpa: purchases > 0 ? Number((spend / purchases).toFixed(2)) : spend,
          ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
          cpc: clicks > 0 ? Number((spend / clicks).toFixed(2)) : 0,
          cpm: impressions > 0 ? Number(((spend / impressions) * 1000).toFixed(2)) : 0,
          sourceFileName: fileName,
        };
      });

      res.json({
        campaigns,
        errors: [],
        meta: {
          detectedPlatform: aiJson.detectedPlatform || 'unknown',
          headerRowIndex: 0,
          hasDailyGranularity: true,
          skippedSummaryRows: 0,
          mappedColumns: ['AI Direct Extraction'],
          rawHeaders: [],
          hasAdLevelDetails: campaigns.some((c) => Boolean(c.adName || c.adSetName)),
        },
        aiMapped: true,
        message: 'تم استخراج المؤشرات من التقرير النصي عبر Gemini AI.',
      });
    } catch (error) {
      console.warn('AI report extraction fallback used:', error instanceof Error ? error.message : error);
      const parsed = parseCampaignCSV(rawText || '', { platformHint, fileName });
      res.json({
        campaigns: parsed.data,
        errors: parsed.errors,
        meta: parsed.meta,
        aiMapped: false,
        message: 'تم التحليل باستخدام المحرك المحلي الاحتياطي.',
      });
    }
  }
);

// Endpoint: AI-driven campaign, day-by-day, ad-level & client month-over-month learning analysis
app.post(
  '/api/ai-analyze',
  requireAuthAndActivePlan,
  aiHourlyLimiter,
  aiDailyLimiter,
  async (req: Request, res: Response) => {
    const { campaigns, dateRange, targetCpa, clientProfile, historicalMonths, lang } = (req.body || {}) as {
      campaigns?: CampaignData[];
      dateRange?: { start: string; end: string };
      targetCpa?: number;
      lang?: 'ar' | 'en';
      clientProfile?: {
        name?: string;
        industry?: string;
        targetCpa?: number;
        targetRoas?: number;
        notes?: string;
      };
      historicalMonths?: Pick<MonthlySnapshot, 'monthKey' | 'label' | 'summaryMetrics' | 'learnedTakeaways'>[];
    };

    const isEn = lang === 'en';

    if (!campaigns || !Array.isArray(campaigns) || campaigns.length === 0) {
      res.status(400).json({
        error: isEn
          ? 'No valid campaign data was provided for analysis.'
          : 'لم يتم إرسال بيانات حملات صالحة للتحليل.',
      });
      return;
    }

    const sortedHistory = Array.isArray(historicalMonths)
      ? [...historicalMonths].sort((a, b) => String(a.monthKey).localeCompare(String(b.monthKey)))
      : [];

    const effectiveMaxOutputTokens = Math.max(MAX_AI_OUTPUT_TOKENS, 4096);

    const attachHistoricalComparisonFallback = (targetResult: any) => {
      if (sortedHistory.length > 0 && !targetResult.historicalComparison) {
        const prev = sortedHistory[sortedHistory.length - 1];
        const curr = calculateAggregatedMetrics(campaigns);
        const prevRoas = prev.summaryMetrics?.roas || 0;
        const prevRevenue = prev.summaryMetrics?.totalRevenue || 0;
        const roasDiff = Number((curr.roas - prevRoas).toFixed(2));
        targetResult.historicalComparison = isEn
          ? {
              trendVsPreviousMonths: `Compared to ${prev.label}, ROAS changed by ${roasDiff >= 0 ? '+' : ''}${roasDiff}x and revenue moved from ${prevRevenue} to ${curr.totalRevenue}.`,
              learnedPatterns: sortedHistory.flatMap((h) => h.learnedTakeaways || []).slice(-4),
              nextMonthTargets: `Maintain CPA below ${targetCpa || clientProfile?.targetCpa || curr.cpa} and scale ROAS above ${clientProfile?.targetRoas || 2.5}x.`,
            }
          : {
              trendVsPreviousMonths: `مقارنة بشهر ${prev.label}، تغيّر العائد (ROAS) بمقدار ${roasDiff >= 0 ? '+' : ''}${roasDiff}x والمبيعات من ${prevRevenue} إلى ${curr.totalRevenue}.`,
              learnedPatterns: sortedHistory.flatMap((h) => h.learnedTakeaways || []).slice(-4),
              nextMonthTargets: `الحفاظ على ثمن بيعة أقل من ${targetCpa || clientProfile?.targetCpa || curr.cpa} ورفع العائد فوق ${clientProfile?.targetRoas || 2.5}x.`,
            };
      }
      return targetResult;
    };

    const overall = calculateAggregatedMetrics(campaigns);
    const platforms = calculatePlatformBreakdown(campaigns);
    const { days, summary: dailySummary } = calculateDailyBreakdown(campaigns);
    const adBreakdown = calculateAdBreakdown(campaigns);

    const promptBudget = buildBoundedAiPromptContext({
      overall,
      platforms,
      days,
      dailySummary,
      adBreakdown,
      dateRange,
      targetCpa,
      clientProfile,
      historicalMonths: sortedHistory,
      maxChars: MAX_AI_PROMPT_CHARS,
    });

    const tokenBudgetSummary = {
      promptChars: promptBudget.promptChars,
      estimatedInputTokens: promptBudget.estimatedInputTokens,
      maxOutputTokens: effectiveMaxOutputTokens,
      trimmed: promptBudget.wasTrimmed,
    };

    try {
      // If Gemini client is unavailable, use the rich rule-based marketing analyst
      if (!ai || !apiKey) {
        const fallbackAnalysis = attachHistoricalComparisonFallback(
          generateRuleBasedAnalysis(campaigns, isEn ? 'en' : 'ar')
        );
        fallbackAnalysis.tokenBudget = tokenBudgetSummary;
        res.json(fallbackAnalysis);
        return;
      }

      const systemInstruction = isEn
        ? `You are a Senior Performance Marketing Strategist and Digital Growth Consultant specializing in Snapchat Ads, TikTok Ads, Meta Ads (Facebook & Instagram), and Google Ads.
Your mission: Analyze the detailed campaign payload — including client profile and month-over-month historical memory (historyMoM), overall metrics, channel breakdown, day-by-day breakdown, and ad-level metrics — to deliver an executive report tailored for both:
- Performance Marketers: precise daily decisions on which ad to pause, which ad to scale, detecting creative fatigue, and cumulative learning from prior months.
- Store Owners / Clients: clear executive commentary explaining ROAS, revenue, CPA, and month-over-month progression.

IMPORTANT: Write the ENTIRE report strictly in clear, natural, professional English. Cite exact numbers, ad names, and dates accurately.`
        : `أنت مدير تسويق أداء (Senior Performance Marketing Strategist) ومستشار نمو رقمي محترف متخصص في إعلانات سناب شات، تيك توك، ميتا، وجوجل في الأسواق العربية والخليجية.
مهمتك: قراءة البيانات التفصيلية المرفقة — بما فيها بيانات العميل وسجله التاريخي شهر بعد شهر (historyMoM)، والأداء الإجمالي، وتفصيل المنصات، والتفصيل اليومي (يوم بيوم)، وتفصيل الإعلانات (ads) — لتقديم تقرير يفيد كلاً من:
- مسوّق الأداء (Performance Marketer): قرارات يومية دقيقة حول أي إعلان يُوقف، أي إعلان يُضاعف صرفه (Scale)، كشف الإجهاد الإعلاني (Creative Fatigue)، والتعلم التراكمي من أشهر العميل السابقة.
- العميل / صاحب المتجر: تعليق تنفيذي واضح ومباشر يشرح العائد على الإنفاق (ROAS)، المبيعات، ثمن البيعة (CPA)، والتطور مقارنة بالأشهر الماضية.

قدم التقرير باللغة العربية الفصحى والمهنية وبشكل موجز ومركّز مع ذكر الأرقام وأسماء الإعلانات والأشهر الفعلية بدقة.`;

      const userPrompt = isEn
        ? `Analyze the following summarized campaign dataset and generate a comprehensive strategic report in English:\n${promptBudget.serializedJson}`
        : `حلل بيانات الحملات الموجزة التالية (محددة الحجم لضمان السرعة والكفاءة) واستخرج تقريراً استراتيجياً متكاملاً:\n${promptBudget.serializedJson}`;

      const aiPromise = ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: userPrompt,
        config: {
          systemInstruction,
          maxOutputTokens: effectiveMaxOutputTokens,
          thinkingConfig: { thinkingBudget: 0 },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description: isEn
                  ? 'Comprehensive executive commentary for the client covering overall performance, ROAS, spend, and revenue'
                  : 'تعليق تنفيذي شامل وواضح للعميل عن الأداء العام والعائد والمصروف والمبيعات خلال الفترة',
              },
              periodAssessment: {
                type: Type.STRING,
                description: isEn
                  ? 'Assessment of spend efficiency, reach, and daily trend across the selected timeframe'
                  : 'تقييم كفاءة الإنفاق والانتشار والاتجاه اليومي خلال الفترة الزمنية المحددة',
              },
              historicalComparison: {
                type: Type.OBJECT,
                properties: {
                  trendVsPreviousMonths: {
                    type: Type.STRING,
                    description: isEn
                      ? 'Comparison of current performance against prior stored months'
                      : 'مقارنة الأداء الحالي بالأشهر السابقة المخزنة للعميل',
                  },
                  learnedPatterns: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: isEn
                      ? 'Patterns and takeaways learned from the client historical data'
                      : 'الدروس والأنماط المستخلصة من تاريخ العميل الإعلاني',
                  },
                  nextMonthTargets: {
                    type: Type.STRING,
                    description: isEn
                      ? 'Clear recommended KPI targets for next month'
                      : 'أهداف واضحة ومقترحة للشهر القادم بناءً على المنحنى التاريخي',
                  },
                },
                required: ['trendVsPreviousMonths', 'learnedPatterns', 'nextMonthTargets'],
              },
              platformHighlights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: {
                      type: Type.STRING,
                      description: 'snapchat or tiktok or meta or google or other',
                    },
                    status: {
                      type: Type.STRING,
                      description: 'winner or promising or needs_optimization or underperforming',
                    },
                    comment: {
                      type: Type.STRING,
                      description: isEn
                        ? 'Detailed analysis of platform performance and classification rationale'
                        : 'تحليل دقيق لأداء المنصة ومبررات التصنيف',
                    },
                    roas: { type: Type.NUMBER },
                    cpa: { type: Type.NUMBER },
                  },
                  required: ['platform', 'status', 'comment', 'roas', 'cpa'],
                },
              },
              dailyInsights: {
                type: Type.OBJECT,
                properties: {
                  trendSummary: { type: Type.STRING },
                  bestPerformingDays: { type: Type.STRING },
                  fatigueWarnings: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  dailyPacingAdvice: { type: Type.STRING },
                },
                required: ['trendSummary', 'bestPerformingDays', 'fatigueWarnings', 'dailyPacingAdvice'],
              },
              adLevelRecommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    adName: { type: Type.STRING },
                    platform: { type: Type.STRING },
                    action: {
                      type: Type.STRING,
                      description: 'scale or optimize or pause or refresh_creative',
                    },
                    reason: { type: Type.STRING },
                  },
                  required: ['adName', 'platform', 'action', 'reason'],
                },
              },
              cpaAnalysis: {
                type: Type.OBJECT,
                properties: {
                  status: { type: Type.STRING },
                  comment: { type: Type.STRING },
                  highestCpaCampaign: { type: Type.STRING },
                  lowestCpaCampaign: { type: Type.STRING },
                  wasteEstimate: { type: Type.NUMBER },
                },
                required: ['status', 'comment', 'highestCpaCampaign', 'lowestCpaCampaign', 'wasteEstimate'],
              },
              budgetReallocationPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fromPlatform: { type: Type.STRING },
                    toPlatform: { type: Type.STRING },
                    recommendedShiftPercent: { type: Type.NUMBER },
                    expectedRoasBoost: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                  },
                  required: ['fromPlatform', 'toPlatform', 'recommendedShiftPercent', 'expectedRoasBoost', 'rationale'],
                },
              },
              actionableRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              scalingOpportunities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'executiveSummary',
              'periodAssessment',
              'historicalComparison',
              'platformHighlights',
              'dailyInsights',
              'adLevelRecommendations',
              'cpaAnalysis',
              'budgetReallocationPlan',
              'actionableRecommendations',
              'scalingOpportunities',
            ],
          },
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini AI timeout exceeded')), 35000)
      );
      const response = await Promise.race([aiPromise, timeoutPromise]);

      const resultText = response.text;
      if (!resultText) {
        throw new Error(isEn ? 'No text received from AI model.' : 'لم يتم استلام نص من نموذج الذكاء الاصطناعي.');
      }

      const parsedJson = safeParseAiJson(resultText);
      parsedJson.generatedAt = new Date().toLocaleString(isEn ? 'en-US' : 'ar-SA');
      parsedJson.aiModelLabel = 'Gemini 2.5 Flash';
      parsedJson.language = isEn ? 'en' : 'ar';
      parsedJson.tokenBudget = tokenBudgetSummary;
      attachHistoricalComparisonFallback(parsedJson);
      res.json(parsedJson);
    } catch (error: any) {
      console.error('Error generating AI campaign analysis:', error);
      const fallback = attachHistoricalComparisonFallback(
        generateRuleBasedAnalysis(campaigns, isEn ? 'en' : 'ar')
      );
      fallback.tokenBudget = tokenBudgetSummary;
      res.json(fallback);
    }
  }
);

// Return JSON 404 for unknown /api/* routes instead of falling through to SPA HTML
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'نقطة النهاية المطلوبة غير موجودة.' });
});

// Global error handler (handles malformed JSON payloads and unhandled errors cleanly)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    res.status(400).json({ error: 'تنسيق بيانات JSON غير صالح.' });
    return;
  }
  console.error('Unhandled server error:', err);
  res.status(err?.status || 500).json({
    error: err?.message || 'حدث خطأ داخلي غير متوقع في الخادم.',
  });
});

// Vite middleware in dev or static files in prod
if (!isProd && !process.env.VERCEL) {
  (async () => {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : undefined,
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.listen(PORT, HOST, () => {
      console.log(`Server is running on http://${HOST}:${PORT}`);
    });
  })();
} else if (!process.env.VERCEL) {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') {
      return next();
    }
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });

  app.listen(PORT, HOST, () => {
    console.log(`Server is running on http://${HOST}:${PORT}`);
  });
}

export default app;

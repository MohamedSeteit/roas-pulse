import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Plug,
  FileSpreadsheet,
  Webhook,
  Copy,
  Check,
  RefreshCw,
  Send,
  Download,
  AlertCircle,
  CheckCircle2,
  Layers,
  Languages,
  Mail,
  Clock,
  CalendarClock,
  Sparkles,
  Users,
  Fingerprint,
  ShieldAlert,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AdPlatform,
  CampaignData,
  WebhookEventItem,
} from '../types/campaign';
import type { ClientRoutingRules, ClientWithRouting } from '../utils/clientRouter';
import {
  PLATFORM_NAMES_AR,
  PLATFORM_NAMES_EN,
  generatePlatformExactTemplateCSV,
  parseCampaignCSV,
} from '../utils/adMetrics';
import { useLanguage } from '../context/LanguageContext';

interface IntegrationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  clients?: ClientWithRouting[];
  activeClient: ClientWithRouting | null;
  authToken: string | null;
  onImportCampaigns: (
    campaigns: CampaignData[],
    mode: 'replace' | 'merge',
    targetClientId?: string
  ) => void;
  onSaveIntegrationUrl: (url: string, rowCount: number, targetClientId?: string) => Promise<void>;
  onUpdateClientRouting?: (clientId: string, rules: ClientRoutingRules) => Promise<void>;
  onOpenAuth: () => void;
}

type ScheduleOption = 'daily_08' | 'daily_14' | 'daily_21' | 'every_6h' | 'weekly_sun';

interface PlatformAccountEntry {
  platform: AdPlatform;
  accountId: string;
}

/** Parse "snapchat:act_123" or plain "act_123" into structured platform + ID */
function parseAccountEntry(raw: string): PlatformAccountEntry {
  const trimmed = raw.trim();
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 0) {
    const prefix = trimmed.slice(0, colonIdx).toLowerCase().trim();
    const id = trimmed.slice(colonIdx + 1).trim();
    if (['snapchat', 'tiktok', 'meta', 'google'].includes(prefix)) {
      return { platform: prefix as AdPlatform, accountId: id };
    }
  }
  return { platform: 'other', accountId: trimmed };
}

function formatAccountEntry(entry: PlatformAccountEntry): string {
  return entry.platform === 'other'
    ? entry.accountId.trim()
    : `${entry.platform}:${entry.accountId.trim()}`;
}

function BrandDot({ platform }: { platform: AdPlatform }) {
  if (platform === 'snapchat') {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#FFFC00] border border-black/25 shrink-0" />;
  }
  if (platform === 'tiktok') {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#111827] border border-[#25F4EE] shrink-0" />;
  }
  if (platform === 'meta') {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#0668E1] shrink-0" />;
  }
  if (platform === 'google') {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#4285F4] shrink-0" />;
  }
  return <span className="w-2.5 h-2.5 rounded-xs bg-[#6B7280] shrink-0" />;
}

function scoreCampaignsForClient(
  rows: CampaignData[],
  extraText: string,
  client: ClientWithRouting
): number {
  const rules = client.routingRules;
  if (!rules) return 0;

  const keywords = [
    ...(rules.campaignKeywords || []),
    ...(rules.emailSubjectKeywords || []),
    ...(rules.adAccountIds || []).map((a) => parseAccountEntry(a).accountId),
  ]
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  if (keywords.length === 0) return 0;

  const haystack = [
    extraText,
    ...rows.slice(0, 60).flatMap((r) => [
      r.campaignName || '',
      r.adSetName || '',
      r.adName || '',
      r.sourceFileName || '',
    ]),
  ]
    .join(' | ')
    .toLowerCase();

  let score = 0;
  for (const kw of keywords) {
    if (haystack.includes(kw)) score += 1;
  }
  return score;
}

export const IntegrationsModal: React.FC<IntegrationsModalProps> = ({
  isOpen,
  onClose,
  isAuthenticated,
  clients = [],
  activeClient,
  authToken,
  onImportCampaigns,
  onSaveIntegrationUrl,
  onUpdateClientRouting,
  onOpenAuth,
}) => {
  const { isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'gmail' | 'sheets' | 'webhook' | 'connectors'>('gmail');
  const [templateLang, setTemplateLang] = useState<'ar' | 'en'>(isEn ? 'en' : 'ar');
  const [targetClientChoice, setTargetClientChoice] = useState<string>('active');

  // Multi-platform & Multi-account fingerprint builder state
  const [newAccountPlatform, setNewAccountPlatform] = useState<AdPlatform>('snapchat');
  const [newAccountIdInput, setNewAccountIdInput] = useState('');
  const [newCampaignKwInput, setNewCampaignKwInput] = useState('');
  const [isSavingFingerprint, setIsSavingFingerprint] = useState(false);

  // Per-client isolated Google Sheet states
  const [sheetUrl, setSheetUrl] = useState('');
  const [platformHint, setPlatformHint] = useState<AdPlatform | 'auto'>('auto');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('merge');
  const [isFetchingSheet, setIsFetchingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [fetchedCampaigns, setFetchedCampaigns] = useState<CampaignData[]>([]);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [sheetOverrideConfirmed, setSheetOverrideConfirmed] = useState(false);

  // Gmail & Daily Schedule state
  const [brandGmail, setBrandGmail] = useState('');
  const [gmailSubjectFilter, setGmailSubjectFilter] = useState('ROAS_Pulse');
  const [scheduleOption, setScheduleOption] = useState<ScheduleOption>('daily_08');
  const [scheduleEnabled, setScheduleEnabled] = useState(true);
  const [copiedScript, setCopiedScript] = useState(false);
  const [scheduleSavedMsg, setScheduleSavedMsg] = useState<string | null>(null);
  const [rawEmailPaste, setRawEmailPaste] = useState('');
  const [emailExtractError, setEmailExtractError] = useState<string | null>(null);

  // Webhook state
  const [webhookEvents, setWebhookEvents] = useState<WebhookEventItem[]>([]);
  const [isWebhookLoading, setIsWebhookLoading] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [webhookMessage, setWebhookMessage] = useState<string | null>(null);

  const platformNames = isEn ? PLATFORM_NAMES_EN : PLATFORM_NAMES_AR;

  const authHeaders: Record<string, string> = authToken
    ? { Authorization: `Bearer ${authToken}` }
    : {};

  const effectiveClient = useMemo(() => {
    if (targetClientChoice === 'auto' || targetClientChoice === 'active') {
      return activeClient;
    }
    return clients.find((c) => c.id === targetClientChoice) || activeClient;
  }, [targetClientChoice, activeClient, clients]);

  // Compute accurate fingerprint counts per client & per email
  const fingerprintStats = useMemo(() => {
    const accounts = (effectiveClient?.routingRules?.adAccountIds || []).map(parseAccountEntry);
    const campaignKws = effectiveClient?.routingRules?.campaignKeywords || [];
    const subjectKws = effectiveClient?.routingRules?.emailSubjectKeywords || [];
    const distinctPlatforms = new Set(
      accounts.map((a) => a.platform).filter((p) => p !== 'other')
    );

    const allClientsTotalFingerprints = clients.reduce((sum, c) => {
      const r = c.routingRules;
      if (!r) return sum;
      return (
        sum +
        (r.adAccountIds?.length || 0) +
        (r.campaignKeywords?.length || 0) +
        (r.emailSubjectKeywords?.length || 0)
      );
    }, 0);

    return {
      accounts,
      campaignKws,
      subjectKws,
      platformsCount: distinctPlatforms.size,
      clientTotalCount: accounts.length + campaignKws.length + subjectKws.length,
      allClientsTotalFingerprints,
    };
  }, [effectiveClient, clients]);

  // Isolate Google Sheet URL & Gmail settings strictly per selected client
  useEffect(() => {
    if (!isOpen) return;
    const savedSheet = effectiveClient?.integrations?.find(
      (i) => i.type === 'google_sheet' && !i.url?.startsWith('gmail://')
    );
    setSheetUrl(savedSheet?.url || '');
    setFetchedCampaigns([]);
    setResolvedUrl(null);
    setSheetError(null);
    setSheetOverrideConfirmed(false);
    setScheduleSavedMsg(null);
    setWebhookMessage(null);

    const savedGmail = effectiveClient?.integrations?.find((i) => i.url?.startsWith('gmail://'));
    if (savedGmail?.url) {
      try {
        const parsed = new URL(savedGmail.url);
        const rawMail = parsed.hostname
          ? `${parsed.username ? parsed.username + '@' : ''}${parsed.hostname}`
          : '';
        setBrandGmail(decodeURIComponent(rawMail));
        const kw = parsed.searchParams.get('keyword');
        setGmailSubjectFilter(kw || 'ROAS_Pulse');
        const sched = parsed.searchParams.get('schedule') as ScheduleOption | null;
        if (sched) setScheduleOption(sched);
        const enabledParam = parsed.searchParams.get('enabled');
        setScheduleEnabled(enabledParam !== 'false');
      } catch {
        setBrandGmail('');
      }
    } else {
      setBrandGmail('');
      setGmailSubjectFilter('ROAS_Pulse');
    }
  }, [isOpen, effectiveClient?.id]);

  // Safety lock check for Google Sheet fetched rows
  const sheetMismatchClient = useMemo(() => {
    if (
      fetchedCampaigns.length === 0 ||
      targetClientChoice === 'auto' ||
      !effectiveClient ||
      clients.length < 2
    ) {
      return null;
    }
    const currentScore = scoreCampaignsForClient(fetchedCampaigns, sheetUrl, effectiveClient);
    if (currentScore > 0) return null;

    let bestOther: { client: ClientWithRouting; score: number } | null = null;
    for (const c of clients) {
      if (c.id === effectiveClient.id) continue;
      const sc = scoreCampaignsForClient(fetchedCampaigns, sheetUrl, c);
      if (sc > 0 && (!bestOther || sc > bestOther.score)) {
        bestOther = { client: c, score: sc };
      }
    }
    return bestOther?.client || null;
  }, [fetchedCampaigns, sheetUrl, targetClientChoice, effectiveClient, clients]);

  const loadWebhookQueue = async () => {
    if (!isAuthenticated || !effectiveClient) return;
    setIsWebhookLoading(true);
    try {
      const res = await fetch(`/api/integrations/webhook-queue/${effectiveClient.id}`, {
        headers: authHeaders,
      });
      if (res.ok) {
        const data = await res.json();
        setWebhookEvents(data.events || []);
      }
    } finally {
      setIsWebhookLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'webhook' && isAuthenticated && effectiveClient) {
      loadWebhookQueue();
    }
  }, [isOpen, activeTab, isAuthenticated, effectiveClient?.id]);

  if (!isOpen) return null;

  const saveUpdatedRules = async (nextRules: ClientRoutingRules) => {
    if (!effectiveClient) return;
    setIsSavingFingerprint(true);
    try {
      if (onUpdateClientRouting) {
        await onUpdateClientRouting(effectiveClient.id, nextRules);
      } else if (isAuthenticated) {
        await fetch(`/api/clients/${effectiveClient.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ routingRules: nextRules }),
        });
      }
    } finally {
      setIsSavingFingerprint(false);
    }
  };

  const handleAddPlatformAccount = async () => {
    if (!effectiveClient || !newAccountIdInput.trim()) return;
    const rawIds = newAccountIdInput
      .split(/[,،\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawIds.length === 0) return;

    const existing = effectiveClient.routingRules?.adAccountIds || [];
    const additions = rawIds.map((id) =>
      formatAccountEntry({ platform: newAccountPlatform, accountId: id })
    );
    const mergedAccounts = Array.from(new Set([...existing, ...additions]));

    await saveUpdatedRules({
      campaignKeywords: effectiveClient.routingRules?.campaignKeywords || [],
      emailSubjectKeywords: effectiveClient.routingRules?.emailSubjectKeywords || [],
      adAccountIds: mergedAccounts,
    });
    setNewAccountIdInput('');
  };

  const handleRemovePlatformAccount = async (rawValue: string) => {
    if (!effectiveClient) return;
    const existing = effectiveClient.routingRules?.adAccountIds || [];
    await saveUpdatedRules({
      campaignKeywords: effectiveClient.routingRules?.campaignKeywords || [],
      emailSubjectKeywords: effectiveClient.routingRules?.emailSubjectKeywords || [],
      adAccountIds: existing.filter((item) => item !== rawValue),
    });
  };

  const handleAddCampaignKeyword = async () => {
    if (!effectiveClient || !newCampaignKwInput.trim()) return;
    const parts = newCampaignKwInput
      .split(/[,،\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const existing = effectiveClient.routingRules?.campaignKeywords || [];
    const merged = Array.from(new Set([...existing, ...parts]));
    await saveUpdatedRules({
      campaignKeywords: merged,
      emailSubjectKeywords: effectiveClient.routingRules?.emailSubjectKeywords || [],
      adAccountIds: effectiveClient.routingRules?.adAccountIds || [],
    });
    setNewCampaignKwInput('');
  };

  const handleRemoveCampaignKeyword = async (kw: string) => {
    if (!effectiveClient) return;
    const existing = effectiveClient.routingRules?.campaignKeywords || [];
    await saveUpdatedRules({
      campaignKeywords: existing.filter((k) => k !== kw),
      emailSubjectKeywords: effectiveClient.routingRules?.emailSubjectKeywords || [],
      adAccountIds: effectiveClient.routingRules?.adAccountIds || [],
    });
  };

  const webhookEndpoint = effectiveClient
    ? `${window.location.origin}/api/integrations/webhook/${effectiveClient.webhookToken}`
    : `${window.location.origin}/api/integrations/webhook/<YOUR_CLIENT_TOKEN>`;

  const scheduleHourMap: Record<ScheduleOption, number> = {
    daily_08: 8,
    daily_14: 14,
    daily_21: 21,
    every_6h: 6,
    weekly_sun: 9,
  };

  const sanitizedKeyword = (gmailSubjectFilter || 'ROAS_Pulse').replace(/['"]/g, '').trim();

  const generatedAppsScript = `/**
 * ROAS Pulse Official Gmail Brand Report Extractor
 * Syncs scheduled reports containing "${sanitizedKeyword}" in the subject (CSV / TSV / TXT)
 * Automatically passes Email Subject & Filename for Multi-Client Auto-Routing
 * Schedule: ${scheduleOption}
 */
function syncBrandReportsToRoasPulse() {
  var WEBHOOK_URL = "${webhookEndpoint}";
  var APP_KEYWORD = "${sanitizedKeyword}";
  var SEARCH_QUERY = 'subject:"' + APP_KEYWORD + '" has:attachment (filename:csv OR filename:tsv OR filename:txt) newer_than:2d -label:ROAS_Pulse_Synced';
  var label = GmailApp.getUserLabelByName("ROAS_Pulse_Synced") || GmailApp.createLabel("ROAS_Pulse_Synced");
  var threads = GmailApp.search(SEARCH_QUERY, 0, 20);

  for (var i = 0; i < threads.length; i++) {
    var messages = threads[i].getMessages();
    for (var j = 0; j < messages.length; j++) {
      var subject = messages[j].getSubject() || "";
      var attachments = messages[j].getAttachments();
      for (var k = 0; k < attachments.length; k++) {
        var file = attachments[k];
        var name = file.getName().toLowerCase();
        if (name.endsWith(".csv") || name.endsWith(".tsv") || name.endsWith(".txt")) {
          var csvText = file.getDataAsString("UTF-8");
          UrlFetchApp.fetch(WEBHOOK_URL, {
            method: "post",
            contentType: "text/csv; charset=utf-8",
            headers: {
              "x-source-name": "Gmail: " + file.getName(),
              "x-email-subject": subject
            },
            payload: csvText,
            muteHttpExceptions: true
          });
        }
      }
    }
    threads[i].addLabel(label);
  }
}

function installDailyScheduleTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) ScriptApp.deleteTrigger(triggers[i]);
  ScriptApp.newTrigger("syncBrandReportsToRoasPulse")
    .timeBased()
    ${
      scheduleOption === 'every_6h'
        ? '.everyHours(6)'
        : scheduleOption === 'weekly_sun'
        ? '.onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(9)'
        : `.everyDays(1).atHour(${scheduleHourMap[scheduleOption]})`
    }
    .create();
}`;

  const handleCopyAppsScript = () => {
    navigator.clipboard.writeText(generatedAppsScript);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleSaveGmailSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthenticated && brandGmail.trim()) {
      await onSaveIntegrationUrl(
        `gmail://${encodeURIComponent(brandGmail.trim())}?keyword=${encodeURIComponent(sanitizedKeyword)}&schedule=${scheduleOption}&enabled=${scheduleEnabled}`,
        fingerprintStats.clientTotalCount,
        effectiveClient?.id
      );
    }
    setScheduleSavedMsg(
      isEn
        ? `Saved for "${effectiveClient?.name || 'Client'}"! Name your scheduled reports with "${sanitizedKeyword}" so only those reports sync automatically.`
        : `تم الحفظ للعميل "${effectiveClient?.name || ''}"! سمِّ تقاريرك المجدولة في المنصات بكلمة "${sanitizedKeyword}" حتى يسحب السكريبت تقاريرك فقط ويتجاهل أي إيميلات تسويقية.`
    );
  };

  const handleExtractFromRawEmail = () => {
    setEmailExtractError(null);
    if (!rawEmailPaste.trim()) return;
    const parsed = parseCampaignCSV(rawEmailPaste, {
      platformHint,
      fileName: `Gmail_${brandGmail || 'BrandReport'}.csv`,
    });
    if (parsed.data.length === 0) {
      setEmailExtractError(
        isEn
          ? 'Could not detect campaign rows in the pasted email content. Paste the CSV table or attachment text.'
          : 'لم يتم العثور على صفوف حملات في النص الملصق. الصق جدول CSV أو محتوى مرفق التقرير.'
      );
      return;
    }
    const targetId = targetClientChoice === 'auto' ? 'auto' : effectiveClient?.id;
    onImportCampaigns(parsed.data, importMode, targetId);
    onClose();
  };

  const handleFetchSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSheetError(null);
    setFetchedCampaigns([]);
    setSheetOverrideConfirmed(false);
    setIsFetchingSheet(true);
    try {
      const res = await fetch('/api/integrations/fetch-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ url: sheetUrl, platformHint }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.error || (isEn ? 'Unable to read file from URL.' : 'تعذر قراءة الملف من الرابط.')
        );
      }
      setFetchedCampaigns(json.campaigns || []);
      setResolvedUrl(json.resolvedUrl || null);
      if ((json.campaigns || []).length === 0) {
        setSheetError(
          isEn
            ? 'Connected to the link, but no matching campaign rows were found.'
            : 'تم الاتصال بالرابط لكن لم يتم العثور على صفوف حملات مطابقة.'
        );
      }
    } catch (err: any) {
      setSheetError(
        err?.message || (isEn ? 'An error occurred while connecting to the link.' : 'حدث خطأ أثناء الاتصال بالرابط.')
      );
    } finally {
      setIsFetchingSheet(false);
    }
  };

  const handleConfirmSheetImport = async () => {
    if (fetchedCampaigns.length === 0) return;
    if (sheetMismatchClient && !sheetOverrideConfirmed) return;

    const targetId = targetClientChoice === 'auto' ? 'auto' : effectiveClient?.id;
    onImportCampaigns(fetchedCampaigns, importMode, targetId);
    if (isAuthenticated && sheetUrl.trim() && effectiveClient) {
      await onSaveIntegrationUrl(sheetUrl.trim(), fetchedCampaigns.length, effectiveClient.id);
    }
    onClose();
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookEndpoint);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleSimulateWebhook = async () => {
    if (!isAuthenticated || !effectiveClient) return;
    setIsWebhookLoading(true);
    setWebhookMessage(null);
    try {
      const res = await fetch(`/api/integrations/webhook-test/${effectiveClient.id}`, {
        method: 'POST',
        headers: authHeaders,
      });
      if (res.ok) {
        await loadWebhookQueue();
        setWebhookMessage(
          isEn
            ? 'Sample payload received successfully — ready to import now.'
            : 'تم استقبال حزمة بيانات تجريبية بنجاح — يمكنك استيرادها الآن.'
        );
      }
    } finally {
      setIsWebhookLoading(false);
    }
  };

  const handleConsumeWebhooks = async () => {
    if (!isAuthenticated || !effectiveClient) return;
    setIsWebhookLoading(true);
    try {
      const res = await fetch(`/api/integrations/webhook-queue/${effectiveClient.id}/consume`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.campaigns) && json.campaigns.length > 0) {
        const targetId = targetClientChoice === 'auto' ? 'auto' : effectiveClient.id;
        onImportCampaigns(json.campaigns, 'merge', targetId);
        await loadWebhookQueue();
        setWebhookMessage(
          isEn
            ? `Merged ${json.campaigns.length} incoming campaign(s) into the dashboard!`
            : `تم دمج ${json.campaigns.length} حملة واردة في لوحة العميل!`
        );
      }
    } finally {
      setIsWebhookLoading(false);
    }
  };

  const handleDownloadPlatformTemplate = (platform: AdPlatform) => {
    const csv = generatePlatformExactTemplateCSV(platform, templateLang);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      templateLang === 'ar'
        ? `قالب_ربط_${platform}_عربي.csv`
        : `connector_template_${platform}_EN.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const pendingWebhookCount = webhookEvents
    .filter((e) => !e.consumed)
    .reduce((acc, e) => acc + e.campaigns.length, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'External Tool Integrations' : 'الربط والتكاملات مع الأدوات الخارجية'}
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xl border border-[#E5E7EB] dark:border-[#1F2937] rounded-t-3xl sm:rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4 text-[#111827] dark:text-[#F9FAFB]">
        {/* Unified Modern Neutral Luxury Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#1F2937] pb-3.5 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
              <Plug className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-[#111827] dark:text-[#F9FAFB] truncate">
                {isEn
                  ? 'Official Integrations & Gmail Auto-Sync'
                  : 'التكاملات الرسمية وسحب تقارير Gmail'}
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                {isEn
                  ? 'Sync scheduled multi-platform reports via ROAS_Pulse keyword, Google Sheets, or Webhooks'
                  : 'سحب تقارير المنصات المجدولة بكلمة ROAS_Pulse، أو ربط Google Sheets و Webhooks'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label={isEn ? 'Close' : 'إغلاق'}
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Client Scope & Live Fingerprint Counter Bar */}
        {isAuthenticated && (effectiveClient || clients.length > 0) && (
          <div className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 font-black text-[#111827] dark:text-[#F9FAFB]">
              <Users className="w-4 h-4 text-[#111827] dark:text-[#F9FAFB] shrink-0" />
              <span>
                {isEn ? 'Client Connection Scope:' : 'نطاق الربط والاستيراد للعميل:'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={isEn ? 'Select Client Scope' : 'اختر العميل للربط'}
                value={targetClientChoice}
                onChange={(e) => setTargetClientChoice(e.target.value)}
                className="h-9 bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] text-[#111827] dark:text-[#F9FAFB] font-bold rounded-xl px-3 focus:outline-none cursor-pointer"
              >
                {activeClient && (
                  <option value="active">
                    {isEn
                      ? `Active Client: ${activeClient.name}`
                      : `العميل النشط: ${activeClient.name}`}
                  </option>
                )}
                {clients.length > 1 && (
                  <option value="auto">
                    {isEn
                      ? 'Shared Gmail Auto-Route (All Clients)'
                      : 'إيميل واحد مشترك (توزيع تلقائي بين العملاء)'}
                  </option>
                )}
                {clients
                  .filter((c) => c.id !== activeClient?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>

              {/* Accurate Live Fingerprint Counter Badge */}
              <span
                className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-bold tabular-nums ${
                  fingerprintStats.clientTotalCount > 0
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                <Fingerprint className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isEn
                    ? `${fingerprintStats.clientTotalCount} Fingerprints (${fingerprintStats.platformsCount} Platforms)`
                    : `${fingerprintStats.clientTotalCount} بصمة (${fingerprintStats.platformsCount} منصات)`}
                </span>
              </span>
            </div>
          </div>
        )}

        {/* Unified Navigation Tabs (h-10) */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md p-1.5 rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('gmail')}
            className={`h-9 flex-1 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'gmail'
                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
            }`}
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Gmail Auto-Sync' : 'Gmail آلي'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sheets')}
            className={`h-9 flex-1 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'sheets'
                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span>Google Sheets</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('webhook')}
            className={`h-9 flex-1 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'webhook'
                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
            }`}
          >
            <Webhook className="w-3.5 h-3.5 shrink-0" />
            <span>Webhook</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('connectors')}
            className={`h-9 flex-1 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'connectors'
                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Templates' : 'القوالب'}</span>
          </button>
        </div>

        {/* TAB 0: Official Gmail Brand Report Extractor + Multi-Platform Fingerprint Manager */}
        {activeTab === 'gmail' && (
          <div className="space-y-4 text-xs">
            {/* Smart Filter Rule Callout */}
            <div className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0 mt-0.5">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <p className="font-black text-[#111827] dark:text-[#F9FAFB] text-xs sm:text-sm">
                  {isEn
                    ? `Tip: Include "${sanitizedKeyword}" in your scheduled report name`
                    : `قاعدة الفلترة الذكية: سمِّ التقرير المجدول بكلمة "${sanitizedKeyword}"`}
                </p>
                <p className="text-[#374151] dark:text-[#D1D5DB] leading-relaxed text-xs">
                  {isEn
                    ? `When scheduling CSV reports in Snapchat, Meta, TikTok, or Google Ads, name the report "${sanitizedKeyword} - Snapchat" so Gmail ignores regular marketing emails and routes each client automatically.`
                    : `عند جدولة التقارير في سناب أو ميتا أو تيك توك أو جوجل، اجعل اسم التقرير يبدأ بـ "${sanitizedKeyword}" (مثل: ${sanitizedKeyword}_Snapchat) ليسحبه السكريبت ويتجاهل إيميلات التسويق ويوزع كل منصة وعميل تلقائياً.`}
                </p>
              </div>
            </div>

            {/* Multi-Platform Ad Account IDs & Fingerprints Builder */}
            {isAuthenticated && effectiveClient && (
              <div className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h4 className="font-black text-[#111827] dark:text-[#F9FAFB] text-xs sm:text-sm">
                      {isEn
                        ? `Multi-Platform Ad Accounts & Fingerprints (${effectiveClient.name})`
                        : `بصمة العميل وأرقام الحسابات الإعلانية المتعددة (${effectiveClient.name})`}
                    </h4>
                  </div>

                  {/* Per-Email & Per-Client Fingerprint Counters */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 tabular-nums">
                      {isEn
                        ? `▲ ${fingerprintStats.accounts.length} Ad Accounts`
                        : `▲ ${fingerprintStats.accounts.length} حساب إعلاني`}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] tabular-nums">
                      {isEn
                        ? `${fingerprintStats.campaignKws.length} Keywords`
                        : `${fingerprintStats.campaignKws.length} كلمة حملة`}
                    </span>
                    {clients.length > 1 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] text-[#6B7280] dark:text-[#9CA3AF] border border-[#D1D5DB] dark:border-[#374151] tabular-nums">
                        {isEn
                          ? `Total across Gmail: ${fingerprintStats.allClientsTotalFingerprints}`
                          : `إجمالي بصمات الإيميل: ${fingerprintStats.allClientsTotalFingerprints}`}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {isEn
                    ? 'Add one or more Ad Account IDs for Snapchat, TikTok, Meta, and Google Ads so incoming Gmail reports route to this client automatically.'
                    : 'أضف رقم الحساب الإعلاني لكل منصة على حدة (سناب شات + تيك توك + ميتا + جوجل) ليتم ربط كل تقارير الإيميل بهذا العميل تلقائياً.'}
                </p>

                {/* Add Platform + Ad Account ID Row */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-4">
                    <select
                      aria-label={isEn ? 'Select Ad Platform' : 'اختر المنصة الإعلانية'}
                      value={newAccountPlatform}
                      onChange={(e) => setNewAccountPlatform(e.target.value as AdPlatform)}
                      className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] cursor-pointer"
                    >
                      <option value="snapchat">{isEn ? 'Snapchat Ads' : 'سناب شات (Snapchat)'}</option>
                      <option value="tiktok">{isEn ? 'TikTok Ads' : 'تيك توك (TikTok)'}</option>
                      <option value="meta">{isEn ? 'Meta (FB & IG)' : 'ميتا (Meta / IG)'}</option>
                      <option value="google">{isEn ? 'Google Ads' : 'إعلانات جوجل (Google)'}</option>
                    </select>
                  </div>

                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={newAccountIdInput}
                      onChange={(e) => setNewAccountIdInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddPlatformAccount();
                        }
                      }}
                      dir="ltr"
                      placeholder={
                        isEn
                          ? 'Ad Account ID (e.g. 7412985012 or act_9981)'
                          : 'رقم الحساب الإعلاني (مثال: act_9981 أو 7412985)'
                      }
                      className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-xs font-mono text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      disabled={!newAccountIdInput.trim() || isSavingFingerprint}
                      onClick={handleAddPlatformAccount}
                      className="h-9 w-full inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Add Account' : 'إضافة حساب'}</span>
                    </button>
                  </div>
                </div>

                {/* Active Platform Account Pills */}
                {fingerprintStats.accounts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {effectiveClient.routingRules?.adAccountIds?.map((rawVal) => {
                      const parsed = parseAccountEntry(rawVal);
                      const pLabel =
                        parsed.platform !== 'other'
                          ? platformNames[parsed.platform]
                          : isEn
                          ? 'Account'
                          : 'حساب';
                      return (
                        <span
                          key={rawVal}
                          className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] text-xs font-bold text-[#111827] dark:text-[#F9FAFB]"
                        >
                          <BrandDot platform={parsed.platform} />
                          <span className="text-[#6B7280] dark:text-[#9CA3AF]">{pLabel}:</span>
                          <span dir="ltr" className="font-mono">
                            {parsed.accountId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePlatformAccount(rawVal)}
                            aria-label="Remove account"
                            className="text-[#6B7280] hover:text-rose-600 cursor-pointer ml-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Optional Campaign Keywords Row */}
                <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#1F2937] space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newCampaignKwInput}
                      onChange={(e) => setNewCampaignKwInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCampaignKeyword();
                        }
                      }}
                      placeholder={
                        isEn
                          ? 'Or add Campaign / Brand keyword (e.g. StoreName, SummerSale)...'
                          : 'أو أضف كلمة مميزة في اسم الحملة / البراند (مثال: متجر_الأناقة)...'
                      }
                      className="h-9 flex-1 bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-xs text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!newCampaignKwInput.trim() || isSavingFingerprint}
                      onClick={handleAddCampaignKeyword}
                      className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Add Keyword' : 'إضافة كلمة'}</span>
                    </button>
                  </div>

                  {fingerprintStats.campaignKws.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {fingerprintStats.campaignKws.map((kw) => (
                        <span
                          key={kw}
                          className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                        >
                          <span>#{kw}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCampaignKeyword(kw)}
                            aria-label="Remove keyword"
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Gmail Address & Schedule Form */}
            <form
              onSubmit={handleSaveGmailSchedule}
              className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[#374151] dark:text-[#D1D5DB] font-bold block mb-1">
                    {isEn ? 'Brand Report Gmail Address' : 'إيميل Gmail المستقبل للتقارير'}
                  </label>
                  <input
                    type="email"
                    required
                    value={brandGmail}
                    onChange={(e) => setBrandGmail(e.target.value)}
                    placeholder="reports@yourbrand.com"
                    dir="ltr"
                    className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[#374151] dark:text-[#D1D5DB] font-bold block mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#111827] dark:text-[#F9FAFB]" />
                    <span>{isEn ? 'Daily Sync Schedule' : 'توقيت السحب اليومي'}</span>
                  </label>
                  <select
                    value={scheduleOption}
                    onChange={(e) => setScheduleOption(e.target.value as ScheduleOption)}
                    className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] font-bold cursor-pointer"
                  >
                    <option value="daily_08">
                      {isEn ? 'Daily at 08:00 AM' : 'يومياً الساعة 8:00 صباحاً'}
                    </option>
                    <option value="daily_14">
                      {isEn ? 'Daily at 02:00 PM' : 'يومياً الساعة 2:00 ظهراً'}
                    </option>
                    <option value="daily_21">
                      {isEn ? 'Daily at 09:00 PM' : 'يومياً الساعة 9:00 مساءً'}
                    </option>
                    <option value="every_6h">
                      {isEn ? 'Every 6 Hours' : 'كل 6 ساعات'}
                    </option>
                    <option value="weekly_sun">
                      {isEn ? 'Weekly (Sunday 09:00 AM)' : 'أسبوعياً (كل أحد 9:00 صباحاً)'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="text-[#374151] dark:text-[#D1D5DB] font-bold block mb-1">
                    {isEn
                      ? 'Required Subject Keyword (Ignores Marketing Emails)'
                      : 'الكلمة المفتاحية في عنوان الإيميل (تمنع سحب إيميلات الماركتينج)'}
                  </label>
                  <input
                    type="text"
                    value={gmailSubjectFilter}
                    onChange={(e) => setGmailSubjectFilter(e.target.value)}
                    dir="ltr"
                    className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] font-mono text-xs font-bold"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-[#111827] dark:text-[#F9FAFB]">
                    <input
                      type="checkbox"
                      checked={scheduleEnabled}
                      onChange={(e) => setScheduleEnabled(e.target.checked)}
                      className="rounded accent-[#111827] w-4 h-4"
                    />
                    <span>{isEn ? 'Active' : 'مفعّل'}</span>
                  </label>

                  <button
                    type="submit"
                    className="h-9 px-4 rounded-xl font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-xs cursor-pointer transition-colors"
                  >
                    {isEn ? 'Save' : 'حفظ'}
                  </button>
                </div>
              </div>
            </form>

            {scheduleSavedMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold">
                ▲ {scheduleSavedMsg}
              </div>
            )}

            {/* Official Google Apps Script Generator */}
            <div className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-black text-[#111827] dark:text-[#F9FAFB] flex items-center gap-1.5 text-xs sm:text-sm">
                    <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {isEn
                        ? 'Google Apps Script (Runs inside your Gmail)'
                        : 'كود Google Apps Script الرسمي (يعمل داخل حسابك مجاناً)'}
                    </span>
                  </h4>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {isEn
                      ? 'script.google.com → New Project → Paste → Run installDailyScheduleTrigger() once.'
                      : 'افتح script.google.com ← مشروع جديد ← الصق الكود ← شغّل installDailyScheduleTrigger مرة واحدة.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAppsScript}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-xs cursor-pointer transition-colors"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedScript
                      ? isEn
                        ? 'Copied!'
                        : 'تم النسخ!'
                      : isEn
                      ? 'Copy Script'
                      : 'نسخ الكود'}
                  </span>
                </button>
              </div>

              <pre
                dir="ltr"
                className="p-3 rounded-xl bg-[#111827] text-emerald-400 font-mono text-xs max-h-40 overflow-y-auto border border-[#1F2937] leading-relaxed"
              >
                {generatedAppsScript}
              </pre>
            </div>

            {/* Instant Manual Email Report Paste */}
            <div className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-2.5">
              <span className="font-black text-[#111827] dark:text-[#F9FAFB] block">
                {isEn
                  ? 'Quick Extract: Paste CSV Attachment Content'
                  : 'استخراج فوري: الصق محتوى مرفق الـ CSV مباشرة'}
              </span>
              <textarea
                rows={3}
                value={rawEmailPaste}
                onChange={(e) => setRawEmailPaste(e.target.value)}
                placeholder={
                  isEn
                    ? 'Paste CSV rows from your brand report email here...'
                    : 'الصق صفوف التقرير من الإيميل هنا للاستخراج الفوري...'
                }
                className="w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl p-2.5 text-xs font-mono text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
              />
              {emailExtractError && (
                <p className="text-rose-600 dark:text-rose-400 text-xs font-bold">{emailExtractError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleExtractFromRawEmail}
                  disabled={!rawEmailPaste.trim()}
                  className="h-9 px-4 rounded-xl font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] disabled:opacity-40 cursor-pointer transition-colors"
                >
                  {isEn ? 'Extract & Import Now' : 'استخراج واستيراد الآن'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: Google Sheets / CSV Live URL (Isolated per client) */}
        {activeTab === 'sheets' && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={handleFetchSheet}
              className="space-y-3 bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] rounded-2xl p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                  {isEn ? (
                    <>
                      Dedicated Google Sheet link for{' '}
                      <strong className="text-[#111827] dark:text-[#F9FAFB]">
                        {effectiveClient?.name || 'Current Client'}
                      </strong>{' '}
                      (isolated from other clients):
                    </>
                  ) : (
                    <>
                      رابط <strong>Google Sheets</strong> الخاص بالعميل{' '}
                      <strong className="text-[#111827] dark:text-[#F9FAFB]">
                        {effectiveClient?.name || 'الحالي'}
                      </strong>{' '}
                      (معزول تماماً عن باقي العملاء):
                    </>
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="text-[#6B7280] dark:text-[#9CA3AF] font-bold block mb-1">
                    {isEn ? 'Google Sheet or Direct CSV URL' : 'رابط Google Sheet أو CSV المباشر'}
                  </label>
                  <input
                    type="url"
                    required
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="text-[#6B7280] dark:text-[#9CA3AF] font-bold block mb-1">
                    {isEn ? 'Data Source' : 'مصدر البيانات'}
                  </label>
                  <select
                    value={platformHint}
                    onChange={(e) => setPlatformHint(e.target.value as AdPlatform | 'auto')}
                    className="h-9 w-full bg-white dark:bg-[#111827] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] font-bold"
                  >
                    <option value="auto">{isEn ? 'Auto-Detect (All Channels)' : 'تلقائي (جميع المنصات)'}</option>
                    <option value="snapchat">{isEn ? 'Snapchat' : 'سناب شات'}</option>
                    <option value="tiktok">{isEn ? 'TikTok' : 'تيك توك'}</option>
                    <option value="meta">{isEn ? 'Meta' : 'ميتا'}</option>
                    <option value="google">{isEn ? 'Google Ads' : 'إعلانات جوجل'}</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF] font-bold">
                    {isEn ? 'On Import:' : 'عند الاستيراد:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`h-8 px-3 rounded-lg font-bold border cursor-pointer ${
                      importMode === 'merge'
                        ? 'bg-[#111827] text-[#F9FAFB] border-[#111827] dark:bg-[#F9FAFB] dark:text-[#111827] dark:border-[#F9FAFB]'
                        : 'bg-white dark:bg-[#111827] text-[#6B7280] dark:text-[#9CA3AF] border-[#D1D5DB] dark:border-[#374151]'
                    }`}
                  >
                    {isEn ? 'Merge' : 'دمج مع الشهر'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`h-8 px-3 rounded-lg font-bold border cursor-pointer ${
                      importMode === 'replace'
                        ? 'bg-[#111827] text-[#F9FAFB] border-[#111827] dark:bg-[#F9FAFB] dark:text-[#111827] dark:border-[#F9FAFB]'
                        : 'bg-white dark:bg-[#111827] text-[#6B7280] dark:text-[#9CA3AF] border-[#D1D5DB] dark:border-[#374151]'
                    }`}
                  >
                    {isEn ? 'Replace' : 'استبدال الشهر'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isFetchingSheet}
                  className="h-9 inline-flex items-center gap-1.5 px-4 rounded-xl font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isFetchingSheet ? 'animate-spin' : ''}`} />
                  <span>
                    {isFetchingSheet
                      ? isEn
                        ? 'Fetching...'
                        : 'جاري الجلب...'
                      : isEn
                      ? 'Pull Data Now'
                      : 'سحب البيانات الآن'}
                  </span>
                </button>
              </div>
            </form>

            {sheetError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{sheetError}</span>
              </div>
            )}

            {sheetMismatchClient && effectiveClient && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <p className="font-bold text-amber-800 dark:text-amber-200">
                    {isEn
                      ? `Safety Warning: This Google Sheet matches "${sheetMismatchClient.name}", not "${effectiveClient.name}"!`
                      : `تحذير أمان: بيانات هذا الشيت تطابق العميل "${sheetMismatchClient.name}" وليس "${effectiveClient.name}"!`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetClientChoice(sheetMismatchClient.id);
                      setSheetOverrideConfirmed(false);
                    }}
                    className="h-8 px-3 rounded-lg font-bold bg-amber-600 text-white cursor-pointer"
                  >
                    {isEn
                      ? `Switch to "${sheetMismatchClient.name}"`
                      : `تحويل الاستيراد إلى "${sheetMismatchClient.name}"`}
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-200 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sheetOverrideConfirmed}
                      onChange={(e) => setSheetOverrideConfirmed(e.target.checked)}
                      className="rounded accent-amber-600"
                    />
                    <span>
                      {isEn ? 'Confirm import here anyway' : 'تأكيد الاستيراد هنا على أي حال'}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {fetchedCampaigns.length > 0 && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {isEn
                      ? `Fetched ${fetchedCampaigns.length} ad rows!`
                      : `تم سحب ${fetchedCampaigns.length} صف إعلاني بنجاح!`}
                  </span>
                  <button
                    type="button"
                    disabled={Boolean(sheetMismatchClient) && !sheetOverrideConfirmed}
                    onClick={handleConfirmSheetImport}
                    className="h-9 px-4 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white cursor-pointer"
                  >
                    {isEn ? 'Confirm & Import' : 'اعتماد واستيراد للوحة'}
                  </button>
                </div>
                {resolvedUrl && (
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate" dir="ltr">
                    CSV Endpoint: {resolvedUrl}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Live Webhook / API Automation */}
        {activeTab === 'webhook' && (
          <div className="space-y-4 text-xs">
            {!isAuthenticated ? (
              <div className="p-5 rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] text-center space-y-3">
                <p className="text-[#374151] dark:text-[#D1D5DB]">
                  {isEn
                    ? 'Automated Webhooks require an account sign-up to generate a private endpoint per client.'
                    : 'يتطلب Webhook الآلي تسجيل حساب لإنشاء رابط ربط خاص وآمن لكل عميل.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="h-9 px-4 rounded-xl font-bold bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] cursor-pointer"
                >
                  {isEn ? 'Sign Up to Enable Webhook' : 'سجّل لتفعيل الـ Webhook'}
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-[#111827] dark:text-[#F9FAFB]">
                      {isEn
                        ? `Dedicated Webhook URL (${effectiveClient?.name}):`
                        : `رابط Webhook المخصص (${effectiveClient?.name}):`}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyWebhook}
                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] font-bold cursor-pointer"
                    >
                      {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedWebhook ? (isEn ? 'Copied' : 'تم النسخ') : isEn ? 'Copy URL' : 'نسخ الرابط'}</span>
                    </button>
                  </div>
                  <div
                    className="p-2.5 rounded-xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] text-[#111827] dark:text-emerald-400 font-mono text-xs break-all"
                    dir="ltr"
                  >
                    POST {webhookEndpoint}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isWebhookLoading}
                      onClick={handleSimulateWebhook}
                      className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl font-bold bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Test Sample Webhook' : 'تجربة إرسال حزمة Webhook'}</span>
                    </button>

                    {pendingWebhookCount > 0 && (
                      <button
                        type="button"
                        disabled={isWebhookLoading}
                        onClick={handleConsumeWebhooks}
                        className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {isEn
                            ? `Import (${pendingWebhookCount}) Campaigns`
                            : `استيراد (${pendingWebhookCount}) حملة واردة`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {webhookMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold">
                    ▲ {webhookMessage}
                  </div>
                )}

                <div className="space-y-2">
                  <span className="font-black text-[#111827] dark:text-[#F9FAFB] block">
                    {isEn ? 'Incoming Events Log:' : 'سجل الأحداث الواردة:'}
                  </span>
                  {webhookEvents.length === 0 ? (
                    <p className="text-[#6B7280] text-xs">
                      {isEn ? 'No webhook events received yet.' : 'لم تصل أحداث Webhook بعد.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {webhookEvents.map((evt) => (
                        <div
                          key={evt.id}
                          className="p-2.5 rounded-xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between"
                        >
                          <div>
                            <strong className="text-[#111827] dark:text-[#F9FAFB]">{evt.source}</strong>
                            <span className={`text-[#6B7280] ${isEn ? 'ml-2' : 'mr-2'}`}>
                              ({evt.campaigns.length} {isEn ? 'campaigns' : 'حملات'})
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-lg text-xs font-bold ${
                              evt.consumed
                                ? 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#6B7280] dark:text-[#9CA3AF]'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {evt.consumed ? (isEn ? 'Merged' : 'تم الدمج') : isEn ? 'Ready' : 'جاهز'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: Platform Export Connectors */}
        {activeTab === 'connectors' && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] rounded-2xl px-3.5 py-2.5">
              <span className="font-bold text-[#374151] dark:text-[#D1D5DB]">
                {isEn ? 'Select template language:' : 'اختر لغة ملف القالب الجاهز:'}
              </span>
              <div className="flex items-center gap-1 bg-white dark:bg-[#111827] p-1 rounded-xl border border-[#D1D5DB] dark:border-[#374151] text-xs">
                <Languages className="w-3.5 h-3.5 text-[#6B7280] mx-1" />
                <button
                  type="button"
                  onClick={() => setTemplateLang('ar')}
                  className={`h-7 px-2.5 rounded-lg font-bold cursor-pointer ${
                    templateLang === 'ar'
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}
                >
                  عربي
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateLang('en')}
                  className={`h-7 px-2.5 rounded-lg font-bold cursor-pointer ${
                    templateLang === 'en'
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'snapchat',
                    guideAr: 'من Ads Manager اختر Manage Ads ← Columns ثم Schedule / Export By Day.',
                    guideEn: 'In Snapchat Ads Manager, go to Manage Ads → Columns → Schedule / Export By Day.',
                    cols: 'Campaign Name, Ad Squad Name, Ad Name, Start Time, Spend, Purchase Value, Purchases',
                  },
                  {
                    id: 'tiktok',
                    guideAr: 'من TikTok Ads Manager اختر Reporting ← Breakdown: By Day ثم Schedule / Export CSV.',
                    guideEn: 'In TikTok Ads Manager, go to Reporting → Breakdown: By Day → Schedule / Export CSV.',
                    cols: 'Campaign name, Ad group name, Ad name, By Day, Cost, Complete Payment Value, Complete Payment',
                  },
                  {
                    id: 'meta',
                    guideAr: 'من Meta Ads Manager اختر Breakdown ← By Time: Day ثم Schedule / Export CSV.',
                    guideEn: 'In Meta Ads Manager, select Breakdown → By Time: Day → Schedule / Export CSV.',
                    cols: 'Campaign name, Ad set name, Ad name, Reporting starts, Amount spent, Purchases conversion value',
                  },
                  {
                    id: 'google',
                    guideAr: 'من Google Ads اختر Campaigns ← Segment: Time (Day) ثم Schedule / Download CSV.',
                    guideEn: 'In Google Ads, go to Campaigns → Segment: Time (Day) → Schedule / Download CSV.',
                    cols: 'Campaign, Ad group, Day, Cost, Conv. value, Conversions, Impr., Clicks',
                  },
                ] as const
              ).map((conn) => (
                <div
                  key={conn.id}
                  className="rounded-2xl bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 backdrop-blur-md border border-[#E5E7EB] dark:border-[#1F2937] p-4 flex flex-col justify-between space-y-2.5"
                >
                  <div className="space-y-1.5">
                    <h4 className="font-black text-[#111827] dark:text-[#F9FAFB] text-sm flex items-center gap-2">
                      <BrandDot platform={conn.id} />
                      <span>{platformNames[conn.id]}</span>
                    </h4>
                    <p className="text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                      {isEn ? conn.guideEn : conn.guideAr}
                    </p>
                    <p
                      className="text-xs text-[#374151] dark:text-[#D1D5DB] font-mono bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] p-2 rounded-xl"
                      dir="ltr"
                    >
                      {conn.cols}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPlatformTemplate(conn.id)}
                    className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] font-bold cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#111827] dark:text-[#F9FAFB]" />
                    <span>
                      {templateLang === 'ar'
                        ? isEn
                          ? 'Download Arabic Template'
                          : 'تحميل قالب جاهز (عربي)'
                        : isEn
                        ? 'Download English Template'
                        : 'تحميل قالب جاهز (English)'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

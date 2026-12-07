import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import type {
  AdPlatform,
  CampaignData,
  ClientProfile,
  WebhookEventItem,
} from '../types/campaign';
import {
  PLATFORM_NAMES_AR,
  PLATFORM_NAMES_EN,
  generatePlatformExactTemplateCSV,
  parseCampaignCSV,
} from '../utils/adMetrics';
import { useLanguage } from '../context/LanguageContext';
import { Icon3D } from './Icons3D';

interface IntegrationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  activeClient: ClientProfile | null;
  authToken: string | null;
  onImportCampaigns: (campaigns: CampaignData[], mode: 'replace' | 'merge') => void;
  onSaveIntegrationUrl: (url: string, rowCount: number) => Promise<void>;
  onOpenAuth: () => void;
}

type ScheduleOption = 'daily_08' | 'daily_14' | 'daily_21' | 'every_6h' | 'weekly_sun';

export const IntegrationsModal: React.FC<IntegrationsModalProps> = ({
  isOpen,
  onClose,
  isAuthenticated,
  activeClient,
  authToken,
  onImportCampaigns,
  onSaveIntegrationUrl,
  onOpenAuth,
}) => {
  const { isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'gmail' | 'sheets' | 'webhook' | 'connectors'>('gmail');
  const [templateLang, setTemplateLang] = useState<'ar' | 'en'>(isEn ? 'en' : 'ar');
  const [sheetUrl, setSheetUrl] = useState('');
  const [platformHint, setPlatformHint] = useState<AdPlatform | 'auto'>('auto');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('merge');
  const [isFetchingSheet, setIsFetchingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [fetchedCampaigns, setFetchedCampaigns] = useState<CampaignData[]>([]);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  // Gmail & Daily Schedule state
  const [brandGmail, setBrandGmail] = useState('');
  const [gmailSubjectFilter, setGmailSubjectFilter] = useState('Snapchat OR TikTok OR Meta OR Google Ads');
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

  useEffect(() => {
    if (isOpen && activeClient?.integrations?.length) {
      const savedSheet = activeClient.integrations.find((i) => i.type === 'google_sheet');
      if (savedSheet?.url && !sheetUrl) {
        setSheetUrl(savedSheet.url);
      }
    }
  }, [isOpen, activeClient]);

  const loadWebhookQueue = async () => {
    if (!isAuthenticated || !activeClient) return;
    setIsWebhookLoading(true);
    try {
      const res = await fetch(`/api/integrations/webhook-queue/${activeClient.id}`, {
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
    if (isOpen && activeTab === 'webhook' && isAuthenticated && activeClient) {
      loadWebhookQueue();
    }
  }, [isOpen, activeTab, isAuthenticated, activeClient?.id]);

  if (!isOpen) return null;

  const webhookEndpoint = activeClient
    ? `${window.location.origin}/api/integrations/webhook/${activeClient.webhookToken}`
    : `${window.location.origin}/api/integrations/webhook/<YOUR_CLIENT_TOKEN>`;

  const scheduleHourMap: Record<ScheduleOption, number> = {
    daily_08: 8,
    daily_14: 14,
    daily_21: 21,
    every_6h: 6,
    weekly_sun: 9,
  };

  const generatedAppsScript = `/**
 * ROAS Pulse Official Gmail Brand Report Extractor
 * Auto-syncs scheduled CSV reports from Gmail (${brandGmail || 'your-brand@gmail.com'})
 * Schedule: ${scheduleOption}
 */
function syncBrandReportsToRoasPulse() {
  var WEBHOOK_URL = "${webhookEndpoint}";
  var SEARCH_QUERY = 'has:attachment (${gmailSubjectFilter.replace(/'/g, '')}) newer_than:2d -label:ROAS_Pulse_Synced';
  var label = GmailApp.getUserLabelByName("ROAS_Pulse_Synced") || GmailApp.createLabel("ROAS_Pulse_Synced");
  var threads = GmailApp.search(SEARCH_QUERY, 0, 15);

  for (var i = 0; i < threads.length; i++) {
    var messages = threads[i].getMessages();
    for (var j = 0; j < messages.length; j++) {
      var attachments = messages[j].getAttachments();
      for (var k = 0; k < attachments.length; k++) {
        var file = attachments[k];
        var name = file.getName().toLowerCase();
        if (name.endsWith(".csv") || name.endsWith(".tsv") || name.endsWith(".txt")) {
          var csvText = file.getDataAsString("UTF-8");
          UrlFetchApp.fetch(WEBHOOK_URL, {
            method: "post",
            contentType: "text/csv; charset=utf-8",
            headers: { "x-source-name": "Gmail: " + file.getName() },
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
        `gmail://${brandGmail.trim()}?schedule=${scheduleOption}&enabled=${scheduleEnabled}`,
        0
      );
    }
    setScheduleSavedMsg(
      isEn
        ? 'Brand Gmail report schedule saved! Copy the script below into Google Apps Script to activate daily auto-sync.'
        : 'تم حفظ إعدادات إيميل تقارير البراند والجدول اليومي! انسخ الكود أدناه في Google Apps Script لتفعيل السحب التلقائي.'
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
    onImportCampaigns(parsed.data, importMode);
    onClose();
  };

  const handleFetchSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSheetError(null);
    setFetchedCampaigns([]);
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
    onImportCampaigns(fetchedCampaigns, importMode);
    if (isAuthenticated && sheetUrl.trim()) {
      await onSaveIntegrationUrl(sheetUrl.trim(), fetchedCampaigns.length);
    }
    onClose();
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookEndpoint);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleSimulateWebhook = async () => {
    if (!isAuthenticated || !activeClient) return;
    setIsWebhookLoading(true);
    setWebhookMessage(null);
    try {
      const res = await fetch(`/api/integrations/webhook-test/${activeClient.id}`, {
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
    if (!isAuthenticated || !activeClient) return;
    setIsWebhookLoading(true);
    try {
      const res = await fetch(`/api/integrations/webhook-queue/${activeClient.id}/consume`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.campaigns) && json.campaigns.length > 0) {
        onImportCampaigns(json.campaigns, 'merge');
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/65 dark:bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-5 text-slate-900 dark:text-slate-100">
        {/* Header with 3D Gradient Icon */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5 gap-3">
          <div className="flex items-center gap-3">
            <Icon3D icon={Plug} variant="cyan" size="md" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isEn
                  ? 'Official Integrations, Gmail Reports & Daily Schedule'
                  : 'التكاملات الشرعية، تقارير Gmail والجدولة اليومية'}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
                {isEn
                  ? 'Extract scheduled brand reports from Gmail, sync Google Sheets, or connect Webhooks'
                  : 'استخراج تقارير البراند المجدولة من Gmail، مزامنة Google Sheets، أو الربط عبر Webhooks'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label={isEn ? 'Close' : 'إغلاق'}
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile-Friendly Grid / Scrollable Tabs */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-950/70 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('gmail')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'gmail'
                ? 'bg-gradient-to-r from-rose-500 via-indigo-600 to-violet-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Gmail + Schedule' : 'Gmail + جدولة يومية'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sheets')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'sheets'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Google Sheets' : 'Google Sheets'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('webhook')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'webhook'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Webhook className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Live Webhook' : 'Webhook آلي'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('connectors')}
            className={`flex-1 py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'connectors'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Templates' : 'قوالب المنصات'}</span>
          </button>
        </div>

        {/* TAB 0: Official Gmail Brand Report Extractor + Schedule Options */}
        {activeTab === 'gmail' && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-emerald-500/10 border border-indigo-300/40 dark:border-indigo-500/30 p-3.5 flex items-start gap-3">
              <Icon3D icon={CalendarClock} variant="violet" size="sm" />
              <div className="space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">
                  {isEn
                    ? '100% Official & Free: Extract Scheduled Brand Reports Directly from Gmail'
                    : 'طريقة شرعية ومجانية 100%: استخراج تقارير البراند المجدولة من Gmail يومياً'}
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isEn
                    ? 'Enable "Scheduled Email Reports (CSV)" inside Snapchat, TikTok, Meta, or Google Ads to your brand Gmail, then configure your daily sync schedule below.'
                    : 'فعّل "إرسال التقارير المجدولة بالبريد (CSV)" من داخل مدير إعلانات سناب وتيك توك وميتا وجوجل إلى إيميل البراند، وحدد توقيت السحب اليومي بالأسفل.'}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveGmailSchedule}
              className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                    {isEn ? 'Brand Report Gmail Address' : 'إيميل Gmail المستقبل لتقارير البراند'}
                  </label>
                  <input
                    type="email"
                    required
                    value={brandGmail}
                    onChange={(e) => setBrandGmail(e.target.value)}
                    placeholder="reports@yourbrand.com"
                    dir="ltr"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-slate-700 dark:text-slate-300 font-semibold block mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{isEn ? 'Daily Update Schedule Options' : 'خيارات جدولة التحديث اليومي (Schedule)'}</span>
                  </label>
                  <select
                    value={scheduleOption}
                    onChange={(e) => setScheduleOption(e.target.value as ScheduleOption)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="daily_08">
                      {isEn ? 'Daily at 08:00 AM (Yesterday Full Report)' : 'يومياً الساعة 8:00 صباحاً (تقرير أمس الكامل)'}
                    </option>
                    <option value="daily_14">
                      {isEn ? 'Daily at 02:00 PM (Mid-Day Pacing Check)' : 'يومياً الساعة 2:00 ظهراً (متابعة منتصف اليوم)'}
                    </option>
                    <option value="daily_21">
                      {isEn ? 'Daily at 09:00 PM (End-of-Day Close)' : 'يومياً الساعة 9:00 مساءً (إغلاق اليوم)'}
                    </option>
                    <option value="every_6h">
                      {isEn ? 'Every 6 Hours (Continuous Auto-Sync)' : 'كل 6 ساعات (تحديث تلقائي مستمر)'}
                    </option>
                    <option value="weekly_sun">
                      {isEn ? 'Weekly Summary (Every Sunday 09:00 AM)' : 'أسبوعياً (كل أحد الساعة 9:00 صباحاً)'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="text-slate-700 dark:text-slate-300 font-semibold block mb-1">
                    {isEn ? 'Email Subject Filter Keywords' : 'كلمات فلترة عنوان الرسالة في Gmail'}
                  </label>
                  <input
                    type="text"
                    value={gmailSubjectFilter}
                    onChange={(e) => setGmailSubjectFilter(e.target.value)}
                    dir="ltr"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono text-[11px]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={scheduleEnabled}
                      onChange={(e) => setScheduleEnabled(e.target.checked)}
                      className="rounded accent-indigo-600 w-4 h-4"
                    />
                    <span>{isEn ? 'Active' : 'مفعّل'}</span>
                  </label>

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md hover:opacity-95 cursor-pointer"
                  >
                    {isEn ? 'Save Schedule' : 'حفظ الجدولة'}
                  </button>
                </div>
              </div>
            </form>

            {scheduleSavedMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-semibold">
                {scheduleSavedMsg}
              </div>
            )}

            {/* Official Google Apps Script Generator */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>
                      {isEn
                        ? 'Step 2: Official Google Apps Script (Runs inside your Gmail)'
                        : 'الخطوة 2: كود Google Apps Script الرسمي (يعمل داخل حسابك مجاناً)'}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isEn
                      ? 'Open script.google.com → New Project → Paste code → Run installDailyScheduleTrigger() once.'
                      : 'افتح script.google.com ← مشروع جديد ← الصق الكود ← شغّل دالة installDailyScheduleTrigger مرة واحدة فقط.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAppsScript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedScript
                      ? isEn
                        ? 'Script Copied!'
                        : 'تم نسخ الكود!'
                      : isEn
                      ? 'Copy Gmail Script'
                      : 'نسخ كود Gmail الآلي'}
                  </span>
                </button>
              </div>

              <pre
                dir="ltr"
                className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] max-h-40 overflow-y-auto border border-slate-800 leading-relaxed"
              >
                {generatedAppsScript}
              </pre>
            </div>

            {/* Instant Manual Email Report Paste */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                {isEn
                  ? 'Quick Extract: Paste Email Report Table / CSV Attachment Content'
                  : 'استخراج فوري: الصق محتوى تقرير الإيميل أو مرفق الـ CSV مباشرة'}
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
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {emailExtractError && (
                <p className="text-rose-600 dark:text-rose-400 text-[11px]">{emailExtractError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleExtractFromRawEmail}
                  disabled={!rawEmailPaste.trim()}
                  className="px-4 py-2 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-teal-600 text-white disabled:opacity-40 cursor-pointer"
                >
                  {isEn ? 'Extract & Import Now' : 'استخراج واستيراد للوحة الآن'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: Google Sheets / CSV Live URL */}
        {activeTab === 'sheets' && (
          <div className="space-y-4 text-xs">
            <form onSubmit={handleFetchSheet} className="space-y-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {isEn ? (
                  <>
                    Paste a shared <strong>Google Sheets</strong> URL (viewer access) or a direct CSV export link from{' '}
                    <strong>Supermetrics / Funnel / Looker</strong> to pull metrics immediately:
                  </>
                ) : (
                  <>
                    الصق رابط ملف <strong>Google Sheets</strong> (المشارك للمشاهدة) أو رابط تصدير CSV من أي أداة تقارير مثل{' '}
                    <strong>Supermetrics / Funnel / Looker</strong> وسيتم سحب الأرقام فوراً للوحة:
                  </>
                )}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="text-slate-600 dark:text-slate-400 block mb-1">
                    {isEn ? 'Google Sheet or Direct CSV URL' : 'رابط Google Sheet أو CSV المباشر'}
                  </label>
                  <input
                    type="url"
                    required
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-400 block mb-1">
                    {isEn ? 'Data Source' : 'مصدر البيانات'}
                  </label>
                  <select
                    value={platformHint}
                    onChange={(e) => setPlatformHint(e.target.value as AdPlatform | 'auto')}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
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
                  <span className="text-slate-600 dark:text-slate-400">
                    {isEn ? 'On Import:' : 'عند الاستيراد:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                      importMode === 'merge'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {isEn ? 'Merge' : 'دمج مع الشهر'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                      importMode === 'replace'
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {isEn ? 'Replace' : 'استبدال الشهر'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isFetchingSheet}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold bg-gradient-to-r from-cyan-600 to-indigo-600 text-white cursor-pointer"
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
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{sheetError}</span>
              </div>
            )}

            {fetchedCampaigns.length > 0 && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {isEn
                      ? `Fetched ${fetchedCampaigns.length} ad rows!`
                      : `تم سحب ${fetchedCampaigns.length} صف إعلاني بنجاح!`}
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmSheetImport}
                    className="px-4 py-1.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    {isEn ? 'Confirm & Import' : 'اعتماد واستيراد للوحة'}
                  </button>
                </div>
                {resolvedUrl && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate" dir="ltr">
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
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center space-y-3">
                <p className="text-slate-700 dark:text-slate-300">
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
                  className="px-4 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer"
                >
                  {isEn ? 'Sign Up to Enable Webhook' : 'سجّل لتفعيل الـ Webhook'}
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {isEn
                        ? `Dedicated Webhook URL (${activeClient?.name}):`
                        : `رابط Webhook المخصص (${activeClient?.name}):`}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyWebhook}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedWebhook ? (isEn ? 'Copied' : 'تم النسخ') : isEn ? 'Copy URL' : 'نسخ الرابط'}</span>
                    </button>
                  </div>
                  <div
                    className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-cyan-800 dark:text-cyan-300 font-mono text-[11px] break-all"
                    dir="ltr"
                  >
                    POST {webhookEndpoint}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isWebhookLoading}
                      onClick={handleSimulateWebhook}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold bg-indigo-50 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Test Sample Webhook' : 'تجربة إرسال حزمة Webhook'}</span>
                    </button>

                    {pendingWebhookCount > 0 && (
                      <button
                        type="button"
                        disabled={isWebhookLoading}
                        onClick={handleConsumeWebhooks}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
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
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300">
                    {webhookMessage}
                  </div>
                )}

                <div className="space-y-2">
                  <span className="font-bold text-slate-800 dark:text-slate-300 block">
                    {isEn ? 'Incoming Events Log:' : 'سجل الأحداث الواردة:'}
                  </span>
                  {webhookEvents.length === 0 ? (
                    <p className="text-slate-500 text-[11px]">
                      {isEn ? 'No webhook events received yet.' : 'لم تصل أحداث Webhook بعد.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {webhookEvents.map((evt) => (
                        <div
                          key={evt.id}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                        >
                          <div>
                            <strong className="text-slate-900 dark:text-slate-200">{evt.source}</strong>
                            <span className={`text-slate-500 ${isEn ? 'ml-2' : 'mr-2'}`}>
                              ({evt.campaigns.length} {isEn ? 'campaigns' : 'حملات'})
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              evt.consumed
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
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
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {isEn ? 'Select template language:' : 'اختر لغة ملف القالب الجاهز:'}
              </span>
              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]">
                <Languages className="w-3.5 h-3.5 text-slate-500 mx-1" />
                <button
                  type="button"
                  onClick={() => setTemplateLang('ar')}
                  className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                    templateLang === 'ar' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  عربي
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateLang('en')}
                  className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                    templateLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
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
                  className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {platformNames[conn.id]}
                    </h4>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {isEn ? conn.guideEn : conn.guideAr}
                    </p>
                    <p
                      className="text-[10px] text-indigo-700 dark:text-indigo-300 font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded-lg"
                      dir="ltr"
                    >
                      {conn.cols}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPlatformTemplate(conn.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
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

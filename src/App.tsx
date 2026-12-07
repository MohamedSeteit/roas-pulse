/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Upload,
  Link2,
  Sparkles,
  LayoutDashboard,
  Layers,
  Target,
} from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Header } from './components/Header';
import { ClientWorkspaceBar } from './components/ClientWorkspaceBar';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import { AiAnalysisCard } from './components/AiAnalysisCard';
import { PlatformBreakdownCard } from './components/PlatformBreakdownCard';
import { DecisionActionCenter } from './components/DecisionActionCenter';
import { PerformanceCharts } from './components/PerformanceCharts';
import { DailyAdBreakdown } from './components/DailyAdBreakdown';
import { CampaignsTable } from './components/CampaignsTable';
import { CsvUploadModal } from './components/CsvUploadModal';
import { CsvTemplateGuideModal } from './components/CsvTemplateGuideModal';
import { PrintReportModal } from './components/PrintReportModal';
import { ReportCustomizerModal } from './components/ReportCustomizerModal';
import { AuthSubscriptionModal } from './components/AuthSubscriptionModal';
import { IntegrationsModal } from './components/IntegrationsModal';
import { LegalPageView, type LegalPageRoute } from './components/LegalPages';
import type {
  CampaignData,
  AdPlatform,
  AIAnalysisResult,
  UserAccountPublic,
  TrialStatusInfo,
  ReportCustomizationSettings,
  ThemeMode,
} from './types/campaign';
import type {
  ClientRoutingRules,
  ClientWithRouting,
} from './utils/clientRouter';
import {
  generateDemoCampaigns,
  calculateAggregatedMetrics,
  calculatePlatformBreakdown,
  calculateDailyBreakdown,
  calculateAdBreakdown,
  generateRuleBasedAnalysis,
  normalizeDate,
} from './utils/adMetrics';
import {
  DEFAULT_REPORT_SETTINGS,
  buildMonthlyTrendSeries,
  calculateMonthOverMonthComparison,
  formatMonthLabelAr,
  getCurrentMonthKey,
} from './utils/clientAnalytics';

const TOKEN_STORAGE_KEY = 'roas_pulse_session_token';
const THEME_STORAGE_KEY = 'roas_pulse_theme_mode';
const REPORT_SETTINGS_STORAGE_KEY = 'roas_pulse_report_settings';
const LOGO_STORAGE_KEY = 'roas_pulse_brand_logo';
const DEFAULT_LOGO_PATH = '/logo.png';

type ReportSectionId =
  | 'section-kpis'
  | 'section-platforms'
  | 'section-decisions'
  | 'section-ai';

function loadSavedReportSettings(): ReportCustomizationSettings {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY) || '';
    const rawSettings = localStorage.getItem(REPORT_SETTINGS_STORAGE_KEY);
    const parsed = rawSettings ? JSON.parse(rawSettings) : {};

    return {
      ...DEFAULT_REPORT_SETTINGS,
      ...parsed,
      logoUrl: parsed.logoUrl || savedLogo || DEFAULT_LOGO_PATH,
      themeMode:
        parsed.themeMode === 'light' || savedTheme === 'light' ? 'light' : 'dark',
      visibleSections: {
        ...DEFAULT_REPORT_SETTINGS.visibleSections,
        ...(parsed.visibleSections || {}),
      },
    };
  } catch {
    return { ...DEFAULT_REPORT_SETTINGS, logoUrl: DEFAULT_LOGO_PATH };
  }
}

function persistLocalReportSettings(settings: ReportCustomizationSettings) {
  try {
    localStorage.setItem(REPORT_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    localStorage.setItem(THEME_STORAGE_KEY, settings.themeMode);
    if (settings.logoUrl) {
      localStorage.setItem(LOGO_STORAGE_KEY, settings.logoUrl);
    } else {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

function resolveLegalRoute(pathname: string): LegalPageRoute | null {
  const clean = decodeURIComponent(pathname).toLowerCase().replace(/\/+$/, '');
  if (clean === '/privacy') return 'privacy';
  if (
    clean === '/terms-refund' ||
    clean === '/terms refund' ||
    clean === '/terms_refund' ||
    clean === '/terms' ||
    clean === '/refund'
  ) {
    return 'terms-refund';
  }
  return null;
}

/** Normalize date using the unified parser (never parses campaign names) */
function cleanIsoDate(raw?: string): string {
  return normalizeDate(raw);
}

/** Sanitize campaign rows: remove summary/Total rows and resolve exact day dates */
function sanitizeCampaignRows(rows: CampaignData[]): CampaignData[] {
  const todayStr = new Date().toISOString().slice(0, 10);
  return rows
    .filter((row) => {
      const label = String(row.campaignName || (row as any).name || row.adName || '').trim();
      if (!label) return false;
      if (/^(total|grand total|summary|all|المجموع|الإجمالي)(\s+of|\s|$)/i.test(label)) return false;
      return true;
    })
    .map((row) => {
      const campaignName = String(row.campaignName || (row as any).name || 'حملة بدون اسم').trim();
      const exactDay =
        cleanIsoDate(row.startDate) ||
        cleanIsoDate(row.date) ||
        cleanIsoDate(row.endDate);

      const cleanStart = exactDay || todayStr;
      const cleanEnd =
        row.platform === 'snapchat'
          ? cleanStart
          : cleanIsoDate(row.endDate) || cleanStart;

      return {
        ...row,
        campaignName,
        date: cleanStart,
        startDate: cleanStart,
        endDate: cleanEnd,
      };
    });
}

/** Extract YYYY-MM reliably from any date format */
function extractMonthKeyFromRow(row: CampaignData, fallbackMonthKey: string): string {
  const candidates = [row.startDate, row.date, row.endDate];
  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = cleanIsoDate(raw);
    const isoMatch = normalized.match(/^(\d{4}-\d{2})/);
    if (isoMatch) return isoMatch[1];
  }
  return fallbackMonthKey;
}

/** Group campaigns automatically by YYYY-MM based on their exact day dates */
function groupCampaignsByMonthKey(
  rows: CampaignData[],
  fallbackMonthKey: string
): Record<string, CampaignData[]> {
  const groups: Record<string, CampaignData[]> = {};
  for (const row of rows) {
    const key = extractMonthKeyFromRow(row, fallbackMonthKey);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(row);
  }
  return groups;
}

/** Route rows across clients using each client's routingRules fingerprint */
function bucketCampaignsByClientFingerprint(
  rows: CampaignData[],
  allClients: ClientWithRouting[],
  fallbackClientId: string
): Map<string, CampaignData[]> {
  const buckets = new Map<string, CampaignData[]>();
  if (allClients.length <= 1) {
    buckets.set(fallbackClientId, rows);
    return buckets;
  }

  for (const row of rows) {
    const rowText = `${row.campaignName || ''} ${row.adSetName || ''} ${row.adName || ''} ${row.sourceFileName || ''}`.toLowerCase();
    let bestClientId = fallbackClientId;
    let bestScore = 0;

    for (const candidate of allClients) {
      const rules = candidate.routingRules;
      if (!rules) continue;
      let score = 0;
      for (const acc of rules.adAccountIds || []) {
        if (acc && rowText.includes(acc.trim().toLowerCase())) score += 5;
      }
      for (const subj of rules.emailSubjectKeywords || []) {
        if (subj && rowText.includes(subj.trim().toLowerCase())) score += 4;
      }
      for (const kw of rules.campaignKeywords || []) {
        if (kw && rowText.includes(kw.trim().toLowerCase())) score += 3;
      }
      if (score > bestScore) {
        bestScore = score;
        bestClientId = candidate.id;
      }
    }

    const list = buckets.get(bestClientId) || [];
    list.push(row);
    buckets.set(bestClientId, list);
  }

  return buckets;
}

function AppContent() {
  const { isEn } = useLanguage();
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [campaigns, setCampaigns] = useState<CampaignData[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<AdPlatform | 'all'>('all');
  const [currency, setCurrency] = useState('ر.س');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  });
  const [activeNavSection, setActiveNavSection] =
    useState<ReportSectionId>('section-kpis');

  // Auth & $2.95/month subscription state (30-day free trial)
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<UserAccountPublic | null>(null);
  const [trial, setTrial] = useState<TrialStatusInfo | null>(null);

  // Client segmentation & month-over-month tracking state
  const [clients, setClients] = useState<ClientWithRouting[]>([]);
  const [activeClientId, setActiveClientId] = useState<string>('');
  const [activeMonthKey, setActiveMonthKey] = useState<string>(() => getCurrentMonthKey());
  const [selectedMonthKeys, setSelectedMonthKeys] = useState<string[]>([]);
  const [localReportSettings, setLocalReportSettings] = useState<ReportCustomizationSettings>(
    loadSavedReportSettings
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSavingMonth, setIsSavingMonth] = useState(false);
  const [statusToast, setStatusToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  // Modals & AI state
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isTemplateGuideOpen, setIsTemplateGuideOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isIntegrationsOpen, setIsIntegrationsOpen] = useState(false);
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    tab: 'register' | 'login' | 'billing';
  }>({ open: false, tab: 'register' });

  const jumpToSection = useCallback((sectionId: ReportSectionId) => {
    setActiveNavSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const navigateTo = useCallback((targetPath: string) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentPath(targetPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setCurrentPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setStatusToast({ text, tone });
    setTimeout(() => {
      setStatusToast((curr) => (curr?.text === text ? null : curr));
    }, 6500);
  }, []);

  const authHeaders = useMemo<Record<string, string>>(() => {
    const headers: Record<string, string> = {};
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  }, [authToken]);

  const activeClient = useMemo(
    () => clients.find((c) => c.id === activeClientId) || null,
    [clients, activeClientId]
  );

  const isAggregatedView = selectedMonthKeys.length > 1;

  const reportSettings = useMemo<ReportCustomizationSettings>(() => {
    if (activeClient?.reportSettings) {
      return {
        ...DEFAULT_REPORT_SETTINGS,
        ...activeClient.reportSettings,
        logoUrl: activeClient.reportSettings.logoUrl || localReportSettings.logoUrl,
      };
    }
    return localReportSettings;
  }, [activeClient, localReportSettings]);

  const themeMode: ThemeMode = reportSettings.themeMode === 'light' ? 'light' : 'dark';
  const targetCpa = reportSettings.targetCpa || 60;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  const syncDatesFromCampaigns = useCallback((rows: CampaignData[]) => {
    const agg = calculateAggregatedMetrics(rows);
    if (agg.startDate && agg.endDate) {
      setDateRange({
        start: cleanIsoDate(agg.startDate) || agg.startDate,
        end: cleanIsoDate(agg.endDate) || agg.endDate,
      });
    } else {
      setDateRange({ start: '', end: '' });
    }
  }, []);

  const resetToCleanWorkspace = useCallback(() => {
    setCampaigns([]);
    setAiAnalysis(null);
    setDateRange({ start: '', end: '' });
    setSelectedPlatform('all');
    setHasUnsavedChanges(false);
    const currentMk = getCurrentMonthKey();
    setActiveMonthKey(currentMk);
    setSelectedMonthKeys([currentMk]);
  }, []);

  const applyClientAndMonth = useCallback(
    (client: ClientWithRouting, preferredMonth?: string) => {
      setActiveClientId(client.id);
      setCurrency(client.currency || 'ر.س');

      let fallbackLogo = '';
      try {
        fallbackLogo = localStorage.getItem(LOGO_STORAGE_KEY) || '';
      } catch {
        // ignore
      }

      const mergedSettings: ReportCustomizationSettings = {
        ...DEFAULT_REPORT_SETTINGS,
        ...(client.reportSettings || {}),
        logoUrl:
          client.reportSettings?.logoUrl || fallbackLogo || DEFAULT_LOGO_PATH,
        themeMode: client.reportSettings?.themeMode === 'light' ? 'light' : 'dark',
      };
      setLocalReportSettings(mergedSettings);
      persistLocalReportSettings(mergedSettings);

      const monthKeys = Object.keys(client.months || {}).sort();
      const targetMonth =
        preferredMonth && client.months?.[preferredMonth]
          ? preferredMonth
          : monthKeys.length > 0
          ? monthKeys[monthKeys.length - 1]
          : getCurrentMonthKey();

      setActiveMonthKey(targetMonth);
      setSelectedMonthKeys([targetMonth]);
      const snapshot = client.months?.[targetMonth];
      if (snapshot) {
        const cleanRows = sanitizeCampaignRows(snapshot.campaigns || []);
        setCampaigns(cleanRows);
        setAiAnalysis(snapshot.aiAnalysis || null);
        syncDatesFromCampaigns(cleanRows);
      } else {
        setCampaigns([]);
        setAiAnalysis(null);
        setDateRange({ start: '', end: '' });
      }
      setSelectedPlatform('all');
      setHasUnsavedChanges(false);
    },
    [syncDatesFromCampaigns]
  );

  // Boot: restore authenticated session (clean workspace) or load demo dataset for guests
  useEffect(() => {
    let mounted = true;
    async function init() {
      if (authToken) {
        try {
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          if (res.ok && mounted) {
            const data = await res.json();
            setUser(data.user);
            setTrial(data.trial);
            const loadedClients: ClientWithRouting[] = data.clients || [];
            setClients(loadedClients);
            if (loadedClients.length > 0) {
              applyClientAndMonth(loadedClients[0]);
            } else {
              resetToCleanWorkspace();
            }
            return;
          } else if (res.status === 401 && mounted) {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            setAuthToken(null);
          }
        } catch {
          // Fall through to demo view
        }
      }

      if (!mounted) return;
      const initialData = generateDemoCampaigns();
      setCampaigns(initialData);
      syncDatesFromCampaigns(initialData);
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    campaigns.forEach((c) => {
      const s = cleanIsoDate(c.startDate || c.date);
      const e = cleanIsoDate(c.endDate || c.date);
      if (s) dates.add(s);
      if (e) dates.add(e);
    });
    return Array.from(dates).sort();
  }, [campaigns]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (selectedPlatform !== 'all' && c.platform !== selectedPlatform) {
        return false;
      }
      const campStart = cleanIsoDate(c.startDate || c.date);
      const campEnd = cleanIsoDate(c.endDate || c.date);

      if (dateRange.start && campEnd && campEnd < dateRange.start) {
        return false;
      }
      if (dateRange.end && campStart && campStart > dateRange.end) {
        return false;
      }
      return true;
    });
  }, [campaigns, selectedPlatform, dateRange]);

  const overallMetrics = useMemo(
    () => calculateAggregatedMetrics(filteredCampaigns),
    [filteredCampaigns]
  );

  const platformBreakdown = useMemo(
    () => calculatePlatformBreakdown(filteredCampaigns),
    [filteredCampaigns]
  );

  const dailyBreakdown = useMemo(
    () => calculateDailyBreakdown(filteredCampaigns),
    [filteredCampaigns]
  );

  const adBreakdown = useMemo(
    () => calculateAdBreakdown(filteredCampaigns),
    [filteredCampaigns]
  );

  // Month-over-Month comparison & historical client memory
  const previousStoredMonths = useMemo(() => {
    if (!activeClient?.months) return [];
    const cutoffMonth = isAggregatedView
      ? [...selectedMonthKeys].sort()[0]
      : activeMonthKey;
    return Object.values(activeClient.months)
      .filter((m) => m.monthKey < cutoffMonth)
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [activeClient, activeMonthKey, isAggregatedView, selectedMonthKeys]);

  const previousMonthSnapshot = useMemo(() => {
    if (previousStoredMonths.length === 0) return null;
    return previousStoredMonths[previousStoredMonths.length - 1];
  }, [previousStoredMonths]);

  const momComparison = useMemo(
    () => calculateMonthOverMonthComparison(overallMetrics, previousMonthSnapshot),
    [overallMetrics, previousMonthSnapshot]
  );

  const monthlySeries = useMemo(
    () => buildMonthlyTrendSeries(activeClient?.months),
    [activeClient?.months]
  );

  // Auth handlers
  const handleRegister = async (payload: { email: string; password: string; name: string }) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'تعذر التسجيل.');
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setAuthToken(data.token);
    setUser(data.user);
    setTrial(data.trial);
    const loadedClients: ClientWithRouting[] = data.clients || [];
    setClients(loadedClients);
    if (loadedClients.length > 0) {
      applyClientAndMonth(loadedClients[0]);
    } else {
      resetToCleanWorkspace();
    }
    showToast('تم إنشاء حسابك وتفعيل الشهر المجاني (30 يوماً) بنجاح! ابدأ برفع بياناتك الآن.');
  };

  const handleLogin = async (payload: { email: string; password: string }) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'تعذر تسجيل الدخول.');
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setAuthToken(data.token);
    setUser(data.user);
    setTrial(data.trial);
    const loadedClients: ClientWithRouting[] = data.clients || [];
    setClients(loadedClients);
    if (loadedClients.length > 0) {
      applyClientAndMonth(loadedClients[0]);
    } else {
      resetToCleanWorkspace();
    }
    showToast(`مرحباً بعودتك، ${data.user.name}`);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthToken(null);
    setUser(null);
    setTrial(null);
    setClients([]);
    setActiveClientId('');
    setSelectedMonthKeys([]);
    const demo = generateDemoCampaigns();
    setCampaigns(demo);
    syncDatesFromCampaigns(demo);
    setAiAnalysis(null);
  };

  const handleActivateSubscription = async () => {
    const res = await fetch('/api/subscription/activate', {
      method: 'POST',
      headers: authHeaders,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'تعذر التفعيل.');
    setUser(data.user);
    setTrial(data.trial);
    showToast('تم تفعيل اشتراك Pro ($2.95/شهر) بنجاح!');
  };

  const handleCancelSubscription = async () => {
    const res = await fetch('/api/subscription/cancel', {
      method: 'POST',
      headers: authHeaders,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'تعذر الإلغاء.');
    setUser(data.user);
    setTrial(data.trial);
    showToast('تم تحديث إعدادات التجديد التلقائي.');
  };

  // Client & Month handlers
  const handleSelectClient = (clientId: string) => {
    const target = clients.find((c) => c.id === clientId);
    if (target) applyClientAndMonth(target);
  };

  const handleCreateClient = async (payload: {
    name: string;
    industry: string;
    currency: string;
    monthlyBudget: number;
    notes: string;
    routingRules?: ClientRoutingRules;
  }) => {
    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status === 402) {
      setAuthModalState({ open: true, tab: 'billing' });
      return;
    }
    if (!res.ok) {
      showToast(data.error || 'تعذر إنشاء العميل.', 'error');
      return;
    }
    const created: ClientWithRouting = data.client;
    setClients((prev) => [...prev, created]);
    applyClientAndMonth(created, getCurrentMonthKey());
    showToast(`تم إنشاء ملف العميل: ${created.name}`);
  };

  const handleUpdateClientRouting = async (
    clientId: string,
    routingRules: ClientRoutingRules
  ) => {
    if (!user) return;
    const res = await fetch(`/api/clients/${clientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ routingRules }),
    });
    const data = await res.json();
    if (res.status === 402) {
      setAuthModalState({ open: true, tab: 'billing' });
      return;
    }
    if (!res.ok) {
      showToast(data.error || 'تعذر حفظ بصمة العميل.', 'error');
      return;
    }
    if (data.client) {
      setClients((prev) =>
        prev.map((c) => (c.id === data.client.id ? data.client : c))
      );
      showToast(`تم حفظ بصمة التوزيع التلقائي للعميل: ${data.client.name}`);
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    const res = await fetch(`/api/clients/${clientId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      const remaining = clients.filter((c) => c.id !== clientId);
      setClients(remaining);
      if (remaining.length > 0) {
        applyClientAndMonth(remaining[0]);
      } else {
        setActiveClientId('');
        resetToCleanWorkspace();
      }
      showToast('تم حذف ملف العميل.');
    }
  };

  const handleSelectMonth = (monthKey: string) => {
    setActiveMonthKey(monthKey);
    setSelectedMonthKeys([monthKey]);
    if (activeClient?.months?.[monthKey]) {
      const snap = activeClient.months[monthKey];
      const cleanRows = sanitizeCampaignRows(snap.campaigns || []);
      setCampaigns(cleanRows);
      setAiAnalysis(snap.aiAnalysis || null);
      syncDatesFromCampaigns(cleanRows);
      setHasUnsavedChanges(false);
    } else {
      setCampaigns([]);
      setAiAnalysis(null);
      setDateRange({ start: '', end: '' });
      setHasUnsavedChanges(false);
    }
    setSelectedPlatform('all');
  };

  const loadGroupedMonths = useCallback(
    (keys: string[]) => {
      if (!activeClient?.months) return;
      const sorted = [...keys].sort();
      if (sorted.length === 0) return;
      if (sorted.length === 1) {
        handleSelectMonth(sorted[0]);
        return;
      }
      const combinedCampaigns: CampaignData[] = [];
      for (const mk of sorted) {
        const snap = activeClient.months[mk];
        if (snap?.campaigns) {
          combinedCampaigns.push(...sanitizeCampaignRows(snap.campaigns));
        }
      }
      setSelectedMonthKeys(sorted);
      setActiveMonthKey(sorted[sorted.length - 1]);
      setCampaigns(combinedCampaigns);
      setAiAnalysis(null);
      syncDatesFromCampaigns(combinedCampaigns);
      setHasUnsavedChanges(false);
      setSelectedPlatform('all');
    },
    [activeClient, syncDatesFromCampaigns]
  );

  const handleSelectAllMonths = useCallback(() => {
    if (!activeClient?.months) return;
    const allKeys = Object.keys(activeClient.months).sort();
    if (allKeys.length === 0) return;
    loadGroupedMonths(allKeys);
    showToast(`تم تجميع كافة الشهور المحفوظة (${allKeys.length} شهور) للعميل.`);
  }, [activeClient, loadGroupedMonths, showToast]);

  const handleToggleMonthInGroup = useCallback(
    (monthKey: string) => {
      const exists = selectedMonthKeys.includes(monthKey);
      if (exists && selectedMonthKeys.length === 1) {
        showToast('يجب اختيار شهر واحد على الأقل للعرض.', 'error');
        return;
      }
      const nextKeys = exists
        ? selectedMonthKeys.filter((k) => k !== monthKey)
        : [...selectedMonthKeys, monthKey].sort();
      loadGroupedMonths(nextKeys);
    },
    [selectedMonthKeys, loadGroupedMonths, showToast]
  );

  const persistRowsForClient = useCallback(
    async (
      targetClient: ClientWithRouting,
      targetCampaigns: CampaignData[],
      targetAnalysis: AIAnalysisResult | null,
      options: {
        replacePlatformsInMonth?: boolean;
        forceEvenIfAggregated?: boolean;
        silentToast?: boolean;
      } = {}
    ): Promise<{ updatedClient: ClientWithRouting | null; savedMonthKeys: string[] }> => {
      if (!user || !targetClient || targetCampaigns.length === 0) {
        return { updatedClient: null, savedMonthKeys: [] };
      }
      if (isAggregatedView && !options.forceEvenIfAggregated) {
        return { updatedClient: null, savedMonthKeys: [] };
      }

      const cleanIncoming = sanitizeCampaignRows(targetCampaigns);
      if (cleanIncoming.length === 0) {
        if (!options.silentToast) {
          showToast('لم يتم العثور على صفوف صالحة للحفظ.', 'error');
        }
        return { updatedClient: null, savedMonthKeys: [] };
      }

      const groupedByMonth = groupCampaignsByMonthKey(cleanIncoming, activeMonthKey);
      const monthKeys = Object.keys(groupedByMonth).sort();
      let latestUpdatedClient: ClientWithRouting | null = null;
      let failedError = '';

      for (const mKey of monthKeys) {
        const incomingRows = groupedByMonth[mKey];
        const baseClient = latestUpdatedClient || targetClient;
        const existingRows = sanitizeCampaignRows(
          baseClient.months?.[mKey]?.campaigns || []
        );

        const incomingPlatforms = new Set(incomingRows.map((r) => r.platform));
        const keptOtherPlatforms = options.replacePlatformsInMonth
          ? existingRows.filter((r) => !incomingPlatforms.has(r.platform))
          : existingRows;

        const finalRows =
          options.replacePlatformsInMonth || existingRows.length > 0
            ? [...keptOtherPlatforms, ...incomingRows]
            : incomingRows;

        const res = await fetch(
          `/api/clients/${targetClient.id}/months/${mKey}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', ...authHeaders },
            body: JSON.stringify({
              campaigns: finalRows,
              label: formatMonthLabelAr(mKey),
              aiAnalysis:
                mKey === monthKeys[monthKeys.length - 1]
                  ? targetAnalysis
                  : baseClient.months?.[mKey]?.aiAnalysis || null,
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (res.status === 402) {
          setAuthModalState({ open: true, tab: 'billing' });
          return { updatedClient: null, savedMonthKeys: [] };
        }
        if (res.ok && data.client) {
          latestUpdatedClient = data.client;
        } else {
          failedError = data.error || `فشل الحفظ (${res.status})`;
        }
      }

      if (latestUpdatedClient && !options.silentToast) {
        const labels = monthKeys.map((k) => formatMonthLabelAr(k)).join(' • ');
        showToast(
          `تم حفظ ${cleanIncoming.length} سجل للعميل "${latestUpdatedClient.name}" في ${monthKeys.length} شهور (${labels}).`
        );
      } else if (!latestUpdatedClient && failedError && !options.silentToast) {
        showToast(`تعذر الحفظ على الخادم: ${failedError}`, 'error');
      }

      return { updatedClient: latestUpdatedClient, savedMonthKeys: monthKeys };
    },
    [user, activeMonthKey, isAggregatedView, authHeaders, showToast]
  );

  const persistMonthToServer = useCallback(
    async (
      targetCampaigns: CampaignData[],
      targetAnalysis: AIAnalysisResult | null,
      options: { replacePlatformsInMonth?: boolean; forceEvenIfAggregated?: boolean } = {}
    ) => {
      if (!user || !activeClient || targetCampaigns.length === 0) return;
      setIsSavingMonth(true);
      try {
        const { updatedClient, savedMonthKeys } = await persistRowsForClient(
          activeClient,
          targetCampaigns,
          targetAnalysis,
          options
        );
        if (updatedClient) {
          setClients((prev) =>
            prev.map((c) => (c.id === updatedClient.id ? updatedClient : c))
          );
          const allSavedRows: CampaignData[] = [];
          for (const mKey of savedMonthKeys) {
            const snap = updatedClient.months?.[mKey];
            if (snap?.campaigns) {
              allSavedRows.push(...sanitizeCampaignRows(snap.campaigns));
            }
          }
          const lastSavedMonth = savedMonthKeys[savedMonthKeys.length - 1];
          setCampaigns(allSavedRows);
          syncDatesFromCampaigns(allSavedRows);
          setActiveMonthKey(lastSavedMonth);
          setSelectedMonthKeys(savedMonthKeys);
          setHasUnsavedChanges(false);
        }
      } catch (err: any) {
        showToast(`خطأ أثناء الحفظ: ${err?.message || 'غير معروف'}`, 'error');
      } finally {
        setIsSavingMonth(false);
      }
    },
    [user, activeClient, persistRowsForClient, syncDatesFromCampaigns, showToast]
  );

  const handleSaveReportSettings = async (
    nextSettings: ReportCustomizationSettings,
    nextCurrency: string
  ) => {
    setLocalReportSettings(nextSettings);
    persistLocalReportSettings(nextSettings);
    setCurrency(nextCurrency);

    if (user && activeClient) {
      const res = await fetch(`/api/clients/${activeClient.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          reportSettings: nextSettings,
          currency: nextCurrency,
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        setAuthModalState({ open: true, tab: 'billing' });
        return;
      }
      if (res.ok && data.client) {
        setClients((prev) =>
          prev.map((c) => (c.id === data.client.id ? data.client : c))
        );
        showToast('تم حفظ تخصيص التقرير واللوجو والمظهر للعميل.');
      }
    } else {
      showToast('تم حفظ وتطبيق تخصيص التقرير واللوجو والمظهر.');
    }
  };

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    const nextSettings: ReportCustomizationSettings = {
      ...reportSettings,
      themeMode: nextTheme,
    };
    handleSaveReportSettings(nextSettings, currency);
  };

  const handleSaveIntegrationUrl = async (
    url: string,
    rowCount: number,
    targetClientId?: string
  ) => {
    if (!user) return;
    const targetClient =
      (targetClientId ? clients.find((c) => c.id === targetClientId) : null) ||
      activeClient;
    if (!targetClient) return;

    const isGmailUrl = url.startsWith('gmail://');
    const nextIntegrations = [
      ...(targetClient.integrations || []).filter((i) =>
        isGmailUrl ? !i.url?.startsWith('gmail://') : i.type !== 'google_sheet'
      ),
      {
        id: `int_${Date.now().toString(36)}`,
        type: 'google_sheet' as const,
        name: isGmailUrl ? 'Gmail Auto-Sync' : 'Google Sheets Sync',
        url,
        lastSyncedAt: new Date().toISOString(),
        rowCount,
      },
    ];
    const res = await fetch(`/api/clients/${targetClient.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ integrations: nextIntegrations }),
    });
    if (res.ok) {
      const data = await res.json();
      setClients((prev) =>
        prev.map((c) => (c.id === data.client.id ? data.client : c))
      );
    }
  };

  const handleRunAiAnalysis = useCallback(async () => {
    if (filteredCampaigns.length === 0) return;

    const currentLang: 'en' | 'ar' = isEn ? 'en' : 'ar';
    setIsAiLoading(true);
    try {
      const response = await fetch('/api/ai-analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          campaigns: filteredCampaigns,
          dateRange,
          targetCpa,
          lang: currentLang,
          clientProfile: activeClient
            ? {
                name: activeClient.name,
                industry: activeClient.industry,
                targetCpa: activeClient.reportSettings?.targetCpa,
                targetRoas: activeClient.reportSettings?.targetRoas,
                notes: activeClient.notes,
              }
            : undefined,
          historicalMonths: previousStoredMonths.map((m) => ({
            monthKey: m.monthKey,
            label: m.label,
            summaryMetrics: m.summaryMetrics,
            learnedTakeaways: m.learnedTakeaways,
          })),
        }),
      });

      if (response.status === 401) {
        const errData = await response.json().catch(() => ({}));
        setAuthModalState({ open: true, tab: 'register' });
        showToast(
          errData.error ||
            (isEn
              ? 'Please sign in or start your free trial to run AI campaign analysis.'
              : 'يرجى تسجيل الدخول أو بدء شهرك المجاني لتشغيل تحليل الذكاء الاصطناعي.'),
          'error'
        );
        return;
      }

      if (response.status === 402) {
        const errData = await response.json().catch(() => ({}));
        setAuthModalState({ open: true, tab: 'billing' });
        showToast(
          errData.error ||
            (isEn
              ? 'Your 30-day free trial has ended. Please subscribe ($2.95/mo) to continue.'
              : 'انتهت الفترة التجريبية (30 يوماً). يرجى الاشتراك ($2.95/شهر) للمتابعة.'),
          'error'
        );
        return;
      }

      if (response.status === 429) {
        const errData = await response.json().catch(() => ({}));
        showToast(
          errData.error ||
            (isEn
              ? 'Hourly/daily AI analysis rate limit reached.'
              : 'تم الوصول للحد الأقصى لطلبات الذكاء الاصطناعي في الساعة/اليوم.'),
          'error'
        );
        return;
      }

      if (!response.ok) {
        throw new Error(`Server response error: ${response.status}`);
      }

      const data: AIAnalysisResult = await response.json();
      setAiAnalysis(data);
      if (!isAggregatedView) {
        setHasUnsavedChanges(true);
      }
    } catch (err) {
      console.error('AI Analysis failed, applying local fallback:', err);
      const fallback = generateRuleBasedAnalysis(filteredCampaigns, currentLang);
      if (previousStoredMonths.length > 0 && previousMonthSnapshot) {
        const roasDiff = Number(
          (overallMetrics.roas - previousMonthSnapshot.summaryMetrics.roas).toFixed(2)
        );
        fallback.historicalComparison = isEn
          ? {
              trendVsPreviousMonths: `Compared to ${previousMonthSnapshot.label}, ROAS changed by ${roasDiff >= 0 ? '+' : ''}${roasDiff}x and revenue moved to ${overallMetrics.totalRevenue}.`,
              learnedPatterns: previousStoredMonths.flatMap((h) => h.learnedTakeaways || []).slice(-4),
              nextMonthTargets: `Maintain CPA below ${targetCpa} and scale ROAS above ${reportSettings.targetRoas}x.`,
            }
          : {
              trendVsPreviousMonths: `مقارنة بشهر ${previousMonthSnapshot.label}، تغيّر العائد (ROAS) بمقدار ${roasDiff >= 0 ? '+' : ''}${roasDiff}x والمبيعات إلى ${overallMetrics.totalRevenue}.`,
              learnedPatterns: previousStoredMonths.flatMap((h) => h.learnedTakeaways || []).slice(-4),
              nextMonthTargets: `الحفاظ على CPA أقل من ${targetCpa} ورفع العائد فوق ${reportSettings.targetRoas}x.`,
            };
      }
      setAiAnalysis(fallback);
    } finally {
      setIsAiLoading(false);
    }
  }, [
    isEn,
    filteredCampaigns,
    authHeaders,
    dateRange,
    targetCpa,
    activeClient,
    previousStoredMonths,
    previousMonthSnapshot,
    overallMetrics,
    reportSettings.targetRoas,
    isAggregatedView,
    showToast,
  ]);

  const handleImportData = useCallback(
    async (
      newCampaigns: CampaignData[],
      mode: 'replace' | 'merge' = 'replace',
      targetClientId?: string
    ) => {
      const cleanedIncoming = sanitizeCampaignRows(newCampaigns);
      if (cleanedIncoming.length === 0) {
        showToast('لم يتم العثور على صفوف حملات صالحة للاستيراد.', 'error');
        return;
      }

      if (!user || !activeClient) {
        const groupedByMonth = groupCampaignsByMonthKey(cleanedIncoming, activeMonthKey);
        const detectedMonths = Object.keys(groupedByMonth).sort();
        const latestMonth =
          detectedMonths.length > 0 ? detectedMonths[detectedMonths.length - 1] : activeMonthKey;

        const incomingPlatforms = new Set(cleanedIncoming.map((r) => r.platform));
        const keptCurrentOtherPlatforms = campaigns.filter(
          (r) => !incomingPlatforms.has(r.platform)
        );
        const nextDisplayDataset =
          mode === 'merge'
            ? [...campaigns, ...cleanedIncoming]
            : [...keptCurrentOtherPlatforms, ...cleanedIncoming];

        setCampaigns(nextDisplayDataset);
        setSelectedPlatform('all');
        syncDatesFromCampaigns(nextDisplayDataset);
        setAiAnalysis(null);
        setActiveMonthKey(latestMonth);
        setSelectedMonthKeys(detectedMonths.length > 0 ? detectedMonths : [latestMonth]);
        setHasUnsavedChanges(true);
        showToast(`تم استيراد ${cleanedIncoming.length} سجل بنجاح.`);
        return;
      }

      if (targetClientId === 'auto' && clients.length > 1) {
        setIsSavingMonth(true);
        try {
          const buckets = bucketCampaignsByClientFingerprint(
            cleanedIncoming,
            clients,
            activeClient.id
          );
          const updatedMap = new Map<string, ClientWithRouting>();
          const summaryParts: string[] = [];
          let activeClientSavedMonths: string[] = [];

          for (const [cid, clientRows] of buckets.entries()) {
            const targetC = clients.find((c) => c.id === cid);
            if (!targetC) continue;
            const { updatedClient, savedMonthKeys } = await persistRowsForClient(
              targetC,
              clientRows,
              null,
              {
                replacePlatformsInMonth: mode === 'replace',
                forceEvenIfAggregated: true,
                silentToast: true,
              }
            );
            if (updatedClient) {
              updatedMap.set(updatedClient.id, updatedClient);
              summaryParts.push(`${updatedClient.name} (${clientRows.length})`);
              if (updatedClient.id === activeClient.id) {
                activeClientSavedMonths = savedMonthKeys;
              }
            }
          }

          if (updatedMap.size > 0) {
            setClients((prev) =>
              prev.map((c) => updatedMap.get(c.id) || c)
            );

            const refreshedActive = updatedMap.get(activeClient.id);
            if (refreshedActive && activeClientSavedMonths.length > 0) {
              const allSavedRows: CampaignData[] = [];
              for (const mKey of activeClientSavedMonths) {
                const snap = refreshedActive.months?.[mKey];
                if (snap?.campaigns) {
                  allSavedRows.push(...sanitizeCampaignRows(snap.campaigns));
                }
              }
              setCampaigns(allSavedRows);
              syncDatesFromCampaigns(allSavedRows);
              setActiveMonthKey(activeClientSavedMonths[activeClientSavedMonths.length - 1]);
              setSelectedMonthKeys(activeClientSavedMonths);
              setSelectedPlatform('all');
              setAiAnalysis(null);
              setHasUnsavedChanges(false);
            } else {
              const firstUpdated = Array.from(updatedMap.values())[0];
              if (firstUpdated) {
                applyClientAndMonth(firstUpdated);
              }
            }

            showToast(
              `تم التوزيع التلقائي الذكي وحفظ البيانات: ${summaryParts.join(' • ')}`
            );
          }
        } finally {
          setIsSavingMonth(false);
        }
        return;
      }

      const resolvedClient =
        (targetClientId ? clients.find((c) => c.id === targetClientId) : null) ||
        activeClient;

      setIsSavingMonth(true);
      try {
        const { updatedClient, savedMonthKeys } = await persistRowsForClient(
          resolvedClient,
          cleanedIncoming,
          null,
          {
            replacePlatformsInMonth: mode === 'replace',
            forceEvenIfAggregated: true,
          }
        );

        if (updatedClient) {
          setClients((prev) =>
            prev.map((c) => (c.id === updatedClient.id ? updatedClient : c))
          );

          const allSavedRows: CampaignData[] = [];
          for (const mKey of savedMonthKeys) {
            const snap = updatedClient.months?.[mKey];
            if (snap?.campaigns) {
              allSavedRows.push(...sanitizeCampaignRows(snap.campaigns));
            }
          }
          const lastSavedMonth = savedMonthKeys[savedMonthKeys.length - 1];
          setActiveClientId(updatedClient.id);
          setCurrency(updatedClient.currency || 'ر.س');
          setCampaigns(allSavedRows);
          syncDatesFromCampaigns(allSavedRows);
          setActiveMonthKey(lastSavedMonth);
          setSelectedMonthKeys(savedMonthKeys);
          setSelectedPlatform('all');
          setAiAnalysis(null);
          setHasUnsavedChanges(false);
        }
      } finally {
        setIsSavingMonth(false);
      }
    },
    [
      campaigns,
      syncDatesFromCampaigns,
      activeMonthKey,
      user,
      activeClient,
      clients,
      persistRowsForClient,
      applyClientAndMonth,
      showToast,
    ]
  );

  const handleLoadDemo = useCallback(() => {
    const demo = generateDemoCampaigns();
    setCampaigns(demo);
    setSelectedPlatform('all');
    syncDatesFromCampaigns(demo);
    setAiAnalysis(null);
    setHasUnsavedChanges(true);
  }, [syncDatesFromCampaigns]);

  const handleDownloadSample = useCallback(() => {
    setIsTemplateGuideOpen(true);
  }, []);

  const activePeriodDisplayLabel = useMemo(() => {
    if (isAggregatedView) {
      const storedCount = activeClient ? Object.keys(activeClient.months || {}).length : 0;
      if (storedCount > 0 && selectedMonthKeys.length === storedCount) {
        return isEn
          ? `All Stored Months (${storedCount} months)`
          : `إجمالي كافة الشهور (${storedCount} شهور)`;
      }
      return selectedMonthKeys.map((k) => formatMonthLabelAr(k)).join(' + ');
    }
    return formatMonthLabelAr(activeMonthKey);
  }, [isAggregatedView, activeClient, selectedMonthKeys, activeMonthKey, isEn]);

  const legalRoute = resolveLegalRoute(currentPath);
  if (legalRoute) {
    return (
      <LegalPageView
        page={legalRoute}
        brandName={reportSettings.brandName}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        onNavigate={navigateTo}
      />
    );
  }

  return (
    <div
      className="min-h-screen bg-[#F9FAFB] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F9FAFB] flex flex-col font-sans transition-colors duration-200 pb-20 sm:pb-0"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      <div className="no-print flex-1 flex flex-col">
        {/* Top Header */}
        <Header
          onOpenUpload={() => setIsUploadModalOpen(true)}
          onLoadDemo={handleLoadDemo}
          onDownloadSample={handleDownloadSample}
          onOpenPrintReport={() => setIsPrintModalOpen(true)}
          onOpenAuthModal={(tab) => setAuthModalState({ open: true, tab: tab || 'register' })}
          onOpenCustomizer={() => setIsCustomizerOpen(true)}
          onOpenIntegrations={() => setIsIntegrationsOpen(true)}
          themeMode={themeMode}
          onToggleTheme={handleToggleTheme}
          logoUrl={reportSettings.logoUrl}
          selectedPlatform={selectedPlatform}
          onSelectPlatform={setSelectedPlatform}
          dateRange={dateRange}
          onDateChange={setDateRange}
          currency={currency}
          onCurrencyChange={setCurrency}
          availableDates={availableDates}
          brandName={reportSettings.brandName}
          user={user}
          trial={trial}
        />

        {/* Status Toast */}
        {statusToast && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3">
            <div
              role="status"
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-sm ${
                statusToast.tone === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-200'
                  : 'bg-[#111827] dark:bg-[#1F2937] border-[#374151] text-[#F9FAFB]'
              }`}
            >
              <span>{statusToast.text}</span>
              <button
                type="button"
                onClick={() => setStatusToast(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer px-1"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
          {/* Client Segmentation & Month-over-Month Bar */}
          <ClientWorkspaceBar
            isAuthenticated={Boolean(user)}
            clients={clients}
            activeClient={activeClient}
            activeMonthKey={activeMonthKey}
            selectedMonthKeys={selectedMonthKeys}
            isAggregatedView={isAggregatedView}
            currency={currency}
            hasUnsavedChanges={hasUnsavedChanges}
            isSavingMonth={isSavingMonth}
            themeMode={themeMode}
            onToggleTheme={handleToggleTheme}
            momComparison={reportSettings.visibleSections.momComparison ? momComparison : null}
            monthlySeries={monthlySeries}
            onSelectClient={handleSelectClient}
            onCreateClient={handleCreateClient}
            onUpdateClientRouting={handleUpdateClientRouting}
            onDeleteClient={handleDeleteClient}
            onSelectMonth={handleSelectMonth}
            onSelectAllMonths={handleSelectAllMonths}
            onToggleMonthInGroup={handleToggleMonthInGroup}
            onSaveMonth={() => persistMonthToServer(campaigns, aiAnalysis)}
            onOpenCustomizer={() => setIsCustomizerOpen(true)}
            onOpenIntegrations={() => setIsIntegrationsOpen(true)}
            onOpenAuthModal={(tab) => setAuthModalState({ open: true, tab: tab || 'register' })}
          />

          {/* Clean Empty State (Modern Neutral Luxury Styling) */}
          {user && campaigns.length === 0 ? (
            <div className="rounded-2xl border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] p-8 sm:p-12 text-center space-y-5 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center mx-auto shadow-md">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="max-w-lg mx-auto space-y-2">
                <h2 className="text-lg sm:text-xl font-black text-[#111827] dark:text-[#F9FAFB]">
                  {isEn
                    ? `Welcome to your executive workspace, ${user.name}`
                    : `أهلاً بك في مساحة عملك التنفيذية، ${user.name}`}
                </h2>
                <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
                  {isEn
                    ? 'Your dashboard is clean and ready for your real Snapchat, TikTok, Meta, and Google campaign reports. Upload a CSV/Excel file or sync Google Sheets / Gmail to begin.'
                    : 'لوحتك نظيفة وجاهزة الآن لاستقبال بيانات حملاتك الفعلية من سناب شات، تيك توك، ميتا، وجوجل. ارفع أول ملف تقرير أو اربط شيت جوجل / Gmail للبدء فوراً.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-sm transition-all cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isEn ? 'Upload First CSV / Excel' : 'ارفع أول ملف CSV / Excel'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsIntegrationsOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#F9FAFB] hover:bg-[#E5E7EB] dark:bg-[#1F2937] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] transition-all cursor-pointer"
                >
                  <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{isEn ? 'Connect Google Sheets / Gmail' : 'اربط Google Sheets / Gmail'}</span>
                </button>
              </div>

              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                {isEn ? (
                  <>
                    Need a quick preview first? Load the <strong>Demo Dataset</strong> from the top bar anytime.
                  </>
                ) : (
                  <>
                    تحتاج لتجربة سريعة أولاً؟ يمكنك تحميل <strong>عينة البيانات</strong> من الشريط العلوي في أي وقت.
                  </>
                )}
              </p>
            </div>
          ) : (
            <>
              {/* Row 1: Executive KPI Summary Cards */}
              {reportSettings.visibleSections.kpis && (
                <section id="section-kpis" className="scroll-mt-20">
                  <ExecutiveSummary
                    metrics={overallMetrics}
                    currency={currency}
                    targetCpa={targetCpa}
                  />
                </section>
              )}

              {/* Row 2: Platform Breakdown (Snapchat, TikTok, Meta, Google) */}
              {reportSettings.visibleSections.platforms && (
                <section id="section-platforms" className="scroll-mt-20">
                  <PlatformBreakdownCard
                    platforms={platformBreakdown}
                    currency={currency}
                    selectedPlatform={selectedPlatform}
                    onSelectPlatform={setSelectedPlatform}
                  />
                </section>
              )}

              {/* Row 3: Interactive Charts */}
              {reportSettings.visibleSections.charts && (
                <section id="section-charts" className="scroll-mt-20">
                  <PerformanceCharts
                    campaigns={filteredCampaigns}
                    dailyDays={dailyBreakdown.days}
                    hasExactDailyData={dailyBreakdown.summary.hasExactDailyData}
                    currency={currency}
                  />
                </section>
              )}

              {/* Row 4: Day-by-Day & Ad-Level Breakdown */}
              {reportSettings.visibleSections.dailyBreakdown && (
                <section id="section-daily" className="scroll-mt-20">
                  <DailyAdBreakdown
                    days={dailyBreakdown.days}
                    summary={dailyBreakdown.summary}
                    adBreakdown={adBreakdown}
                    currency={currency}
                  />
                </section>
              )}

              {/* Row 5: Detailed Campaigns Data Table */}
              {reportSettings.visibleSections.campaignsTable && (
                <section id="section-campaigns" className="scroll-mt-20">
                  <CampaignsTable
                    campaigns={filteredCampaigns}
                    currency={currency}
                    avgCpa={overallMetrics.cpa}
                  />
                </section>
              )}

              {/* Row 6: AI Decision & Growth Center */}
              <section id="section-decisions" className="scroll-mt-20">
                <DecisionActionCenter
                  adBreakdown={adBreakdown}
                  platforms={platformBreakdown}
                  overallMetrics={overallMetrics}
                  currency={currency}
                  targetCpa={targetCpa}
                  targetRoas={reportSettings.targetRoas}
                />
              </section>

              {/* Row 7: AI Campaign Intelligence & Historical Learning */}
              {reportSettings.visibleSections.aiInsights && (
                <section id="section-ai" className="scroll-mt-20">
                  <AiAnalysisCard
                    analysis={aiAnalysis}
                    isLoading={isAiLoading}
                    onRunAnalysis={handleRunAiAnalysis}
                    campaigns={filteredCampaigns}
                    currency={currency}
                    historicalMonthsCount={previousStoredMonths.length}
                    clientName={activeClient?.name}
                  />
                </section>
              )}
            </>
          )}
        </main>

        {/* Footer with /privacy & /terms-refund links */}
        <footer className="border-t border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] py-4 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
            <p>
              {isEn
                ? `${reportSettings.brandName || 'ROAS Pulse'} Ad Analytics & ROAS Intelligence • 1-Month Free Trial then $2.95/mo`
                : `نظام ${reportSettings.brandName || 'ROAS Pulse'} لتحليل الحملات الإعلانية وعائد الإنفاق • شهر مجاني بعد التسجيل بالايميل ثم $2.95 شهرياً`}
            </p>
            <div className="flex items-center gap-3 font-semibold">
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/privacy');
                }}
                className="text-[#111827] dark:text-[#F9FAFB] hover:underline"
              >
                {isEn ? 'Privacy Policy' : 'سياسة الخصوصية'}
              </a>
              <span className="text-[#D1D5DB] dark:text-[#374151]">•</span>
              <a
                href="/terms-refund"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/terms-refund');
                }}
                className="text-[#111827] dark:text-[#F9FAFB] hover:underline"
              >
                {isEn ? 'Terms & Refund Policy' : 'الشروط والأحكام والاسترداد'}
              </a>
            </div>
          </div>
        </footer>

        {/* Executive Mobile Quick-Jump Dock (Direct Navigation to High-Value Report Sections) */}
        {campaigns.length > 0 && (
          <nav
            aria-label={isEn ? 'Report Sections' : 'أقسام التقرير التنفيذية'}
            className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-t border-[#E5E7EB] dark:border-[#374151] px-2 py-1.5 grid grid-cols-4 gap-1 shadow-[0_-4px_20px_rgba(17,24,39,0.06)]"
          >
            <button
              type="button"
              onClick={() => jumpToSection('section-kpis')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                activeNavSection === 'section-kpis'
                  ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{isEn ? 'KPIs' : 'الملخص'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToSection('section-platforms')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                activeNavSection === 'section-platforms'
                  ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isEn ? 'Platforms' : 'المنصات'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToSection('section-decisions')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                activeNavSection === 'section-decisions'
                  ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>{isEn ? 'Decisions' : 'القرارات'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToSection('section-ai')}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                activeNavSection === 'section-ai'
                  ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isEn ? 'AI Advisor' : 'مستشار AI'}</span>
            </button>
          </nav>
        )}
      </div>

      {/* Modals */}
      <CsvUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onImportData={handleImportData}
        onLoadDemo={handleLoadDemo}
        existingCount={campaigns.length}
        authToken={authToken}
        clients={clients}
        activeClient={activeClient}
        onAuthRequired={(tab, msg) => {
          setIsUploadModalOpen(false);
          setAuthModalState({ open: true, tab });
          showToast(msg, 'error');
        }}
      />

      <CsvTemplateGuideModal
        isOpen={isTemplateGuideOpen}
        onClose={() => setIsTemplateGuideOpen(false)}
      />

      <PrintReportModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        metrics={overallMetrics}
        platforms={platformBreakdown}
        analysis={aiAnalysis}
        currency={currency}
        dateRange={dateRange}
        campaigns={filteredCampaigns}
        reportSettings={reportSettings}
        clientName={activeClient?.name}
        activeMonthLabel={activePeriodDisplayLabel}
        monthlySeries={monthlySeries}
      />

      <ReportCustomizerModal
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        settings={reportSettings}
        currency={currency}
        clientName={activeClient?.name || 'المساحة الافتراضية'}
        onSave={handleSaveReportSettings}
      />

      <AuthSubscriptionModal
        isOpen={authModalState.open}
        initialTab={authModalState.tab}
        onClose={() => setAuthModalState((s) => ({ ...s, open: false }))}
        user={user}
        trial={trial}
        onRegister={handleRegister}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onActivateSubscription={handleActivateSubscription}
        onCancelSubscription={handleCancelSubscription}
        onNavigate={navigateTo}
      />

      <IntegrationsModal
        isOpen={isIntegrationsOpen}
        onClose={() => setIsIntegrationsOpen(false)}
        isAuthenticated={Boolean(user)}
        clients={clients}
        activeClient={activeClient}
        authToken={authToken}
        onImportCampaigns={handleImportData}
        onSaveIntegrationUrl={handleSaveIntegrationUrl}
        onOpenAuth={() => setAuthModalState({ open: true, tab: 'register' })}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Plus,
  CalendarRange,
  Save,
  Check,
  SlidersHorizontal,
  Plug,
  Trash2,
  Building2,
  Sparkles,
  Lock,
  Sun,
  Moon,
  Layers,
  CheckSquare,
  Square,
  Fingerprint,
  ChevronDown,
} from 'lucide-react';
import type {
  MonthOverMonthComparison,
  MonthlyTrendPoint,
  ThemeMode,
} from '../types/campaign';
import { formatMonthLabelAr } from '../utils/clientAnalytics';
import { useLanguage } from '../context/LanguageContext';
import {
  type ClientRoutingRules,
  type ClientWithRouting,
  parseRuleInput,
  formatRuleInput,
} from '../utils/clientRouter';

const CURRENCY_OPTIONS = [
  { value: 'ر.س', label: 'ر.س (SAR)' },
  { value: '$', label: '$ (USD)' },
  { value: 'د.إ', label: 'د.إ (AED)' },
  { value: 'د.ك', label: 'د.ك (KWD)' },
  { value: 'ج.م', label: 'ج.م (EGP)' },
];

interface ClientWorkspaceBarProps {
  isAuthenticated: boolean;
  clients: ClientWithRouting[];
  activeClient: ClientWithRouting | null;
  activeMonthKey: string;
  selectedMonthKeys: string[];
  isAggregatedView: boolean;
  currency: string;
  hasUnsavedChanges: boolean;
  isSavingMonth: boolean;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  momComparison: MonthOverMonthComparison | null;
  monthlySeries: MonthlyTrendPoint[];
  onSelectClient: (clientId: string) => void;
  onCreateClient: (payload: {
    name: string;
    industry: string;
    currency: string;
    monthlyBudget: number;
    notes: string;
    routingRules?: ClientRoutingRules;
  }) => Promise<void>;
  onUpdateClientRouting?: (
    clientId: string,
    routingRules: ClientRoutingRules
  ) => Promise<void>;
  onDeleteClient: (clientId: string) => Promise<void>;
  onSelectMonth: (monthKey: string) => void;
  onSelectAllMonths: () => void;
  onToggleMonthInGroup: (monthKey: string) => void;
  onSaveMonth: () => Promise<void>;
  onOpenCustomizer: () => void;
  onOpenIntegrations: () => void;
  onOpenAuthModal: (tab?: 'register' | 'login' | 'billing') => void;
}

export const ClientWorkspaceBar: React.FC<ClientWorkspaceBarProps> = ({
  isAuthenticated,
  clients,
  activeClient,
  activeMonthKey,
  selectedMonthKeys,
  isAggregatedView,
  currency,
  hasUnsavedChanges,
  isSavingMonth,
  themeMode,
  onToggleTheme,
  momComparison,
  monthlySeries,
  onSelectClient,
  onCreateClient,
  onUpdateClientRouting,
  onDeleteClient,
  onSelectMonth,
  onSelectAllMonths,
  onToggleMonthInGroup,
  onSaveMonth,
  onOpenCustomizer,
  onOpenIntegrations,
  onOpenAuthModal,
}) => {
  const { isEn } = useLanguage();
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [showRoutingEditor, setShowRoutingEditor] = useState(false);
  const [showNewMonthInput, setShowNewMonthInput] = useState(false);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [newMonthKey, setNewMonthKey] = useState('2026-12');

  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [newCurrencyDropdownOpen, setNewCurrencyDropdownOpen] = useState(false);
  const clientDropdownRef = useRef<HTMLDivElement>(null);
  const newCurrencyRef = useRef<HTMLDivElement>(null);

  const [newName, setNewName] = useState('');
  const [newIndustry, setNewIndustry] = useState(isEn ? 'E-Commerce' : 'تجارة إلكترونية');
  const [newCurrency, setNewCurrency] = useState('ر.س');
  const [newBudget, setNewBudget] = useState('5000');
  const [newNotes, setNewNotes] = useState('');
  const [newCampaignKeywords, setNewCampaignKeywords] = useState('');
  const [newEmailKeywords, setNewEmailKeywords] = useState('');
  const [newAccountIds, setNewAccountIds] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [editCampaignKeywords, setEditCampaignKeywords] = useState('');
  const [editEmailKeywords, setEditEmailKeywords] = useState('');
  const [editAccountIds, setEditAccountIds] = useState('');
  const [isSavingRouting, setIsSavingRouting] = useState(false);

  useEffect(() => {
    setEditCampaignKeywords(formatRuleInput(activeClient?.routingRules?.campaignKeywords));
    setEditEmailKeywords(formatRuleInput(activeClient?.routingRules?.emailSubjectKeywords));
    setEditAccountIds(formatRuleInput(activeClient?.routingRules?.adAccountIds));
  }, [activeClient]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (clientDropdownRef.current && !clientDropdownRef.current.contains(e.target as Node)) {
        setClientDropdownOpen(false);
      }
      if (newCurrencyRef.current && !newCurrencyRef.current.contains(e.target as Node)) {
        setNewCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  const activeRulesCount =
    (activeClient?.routingRules?.campaignKeywords?.length || 0) +
    (activeClient?.routingRules?.emailSubjectKeywords?.length || 0) +
    (activeClient?.routingRules?.adAccountIds?.length || 0);

  const storedMonthKeys = activeClient
    ? Object.keys(activeClient.months || {}).sort()
    : [];
  const allMonthKeys = Array.from(
    new Set([...storedMonthKeys, ...(isAggregatedView ? [] : [activeMonthKey])])
  ).sort();

  const formatMonthDisplay = (mk: string) => {
    if (!isEn) return formatMonthLabelAr(mk);
    const [year, month] = mk.split('-');
    const date = new Date(Number(year), Number(month) - 1, 1);
    if (Number.isNaN(date.getTime())) return mk;
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setIsCreating(true);
    try {
      await onCreateClient({
        name: newName.trim(),
        industry: newIndustry.trim(),
        currency: newCurrency,
        monthlyBudget: Number(newBudget) || 0,
        notes: newNotes.trim(),
        routingRules: {
          campaignKeywords: parseRuleInput(newCampaignKeywords),
          emailSubjectKeywords: parseRuleInput(newEmailKeywords),
          adAccountIds: parseRuleInput(newAccountIds),
        },
      });
      setNewName('');
      setNewNotes('');
      setNewCampaignKeywords('');
      setNewEmailKeywords('');
      setNewAccountIds('');
      setShowNewClientForm(false);
    } finally {
      setIsCreating(false);
    }
  };

  const handleSaveRoutingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !onUpdateClientRouting) return;
    setIsSavingRouting(true);
    try {
      await onUpdateClientRouting(activeClient.id, {
        campaignKeywords: parseRuleInput(editCampaignKeywords),
        emailSubjectKeywords: parseRuleInput(editEmailKeywords),
        adAccountIds: parseRuleInput(editAccountIds),
      });
      setShowRoutingEditor(false);
    } finally {
      setIsSavingRouting(false);
    }
  };

  const renderTickerBadge = (val: number | null, invertGood = false) => {
    if (val === null) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#6B7280] tabular-nums">
          ▬ 0.0%
        </span>
      );
    }
    const isZero = Math.abs(val) < 0.1;
    const isUp = val > 0;
    const isGood = invertGood ? val < 0 : val > 0;

    if (isZero) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 tabular-nums">
          <span>▬</span>
          <span>0.0%</span>
        </span>
      );
    }

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold border tabular-nums ${
          isGood
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
        }`}
      >
        <span>{isUp ? '▲' : '▼'}</span>
        <span>
          {isUp ? '+' : ''}
          {val}%
        </span>
      </span>
    );
  };

  const selectedNewCurrencyLabel =
    CURRENCY_OPTIONS.find((c) => c.value === newCurrency)?.label || newCurrency;

  return (
    <section
      aria-label={isEn ? 'Client Management & Monthly Tracking' : 'إدارة العملاء والمتابعة الشهرية'}
      className="rounded-2xl border border-[#E5E7EB]/80 dark:border-white/10 bg-white/80 dark:bg-[#111827]/80 backdrop-blur-xl p-3.5 sm:p-4 space-y-3 shadow-sm transition-colors text-xs sm:text-sm"
    >
      {/* Row 1: Client Selector & Uniform h-9 Action Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 inline-flex items-center gap-2 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] bg-white/75 dark:bg-[#1F2937]/75 backdrop-blur-md border border-[#D1D5DB]/80 dark:border-white/10 px-3 rounded-xl shrink-0">
            <Users className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
            <span>{isEn ? 'Client:' : 'العميل:'}</span>
          </div>

          {isAuthenticated && activeClient ? (
            <>
              {/* Transparent In-App Client Selector */}
              <div ref={clientDropdownRef} className="relative min-w-[185px]">
                <button
                  type="button"
                  aria-label={isEn ? 'Select Client' : 'اختر العميل'}
                  aria-expanded={clientDropdownOpen}
                  onClick={() => setClientDropdownOpen((o) => !o)}
                  className="h-9 w-full flex items-center justify-between gap-2 bg-white/80 dark:bg-[#1F2937]/80 hover:bg-white dark:hover:bg-[#1F2937] backdrop-blur-md border border-[#D1D5DB]/80 dark:border-white/15 text-[#111827] dark:text-[#F9FAFB] text-xs font-bold rounded-xl px-3 transition-colors cursor-pointer"
                >
                  <span className="truncate">
                    {activeClient.name} ({Object.keys(activeClient.months || {}).length}{' '}
                    {isEn ? 'mos' : 'أشهر'})
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                      clientDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {clientDropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute z-50 mt-1.5 w-full min-w-[220px] rounded-2xl border border-[#E5E7EB]/80 dark:border-white/15 bg-white/85 dark:bg-[#111827]/85 backdrop-blur-xl shadow-xl py-1 max-h-60 overflow-y-auto"
                  >
                    {clients.map((c) => {
                      const active = c.id === activeClient.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setIsMultiSelectMode(false);
                            onSelectClient(c.id);
                            setClientDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-start flex items-center justify-between gap-2 text-xs cursor-pointer ${
                            active
                              ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] font-black'
                              : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-black/5 dark:hover:bg-white/10 font-semibold'
                          }`}
                        >
                          <span className="truncate">{c.name}</span>
                          <span className="text-[11px] opacity-75 shrink-0 tabular-nums">
                            {Object.keys(c.months || {}).length} {isEn ? 'mos' : 'أشهر'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowRoutingEditor((v) => !v);
                  setShowNewClientForm(false);
                }}
                title={
                  isEn
                    ? 'Configure auto-routing fingerprint (Campaign keywords, Gmail subject, Account ID)'
                    : 'تحديد بصمة العميل للربط التلقائي من نفس الإيميل أو ملفات CSV'
                }
                className={`h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold border backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap ${
                  showRoutingEditor
                    ? 'bg-[#111827] text-[#F9FAFB] border-[#111827] dark:bg-[#F9FAFB] dark:text-[#111827] dark:border-[#F9FAFB]'
                    : 'bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border-[#D1D5DB]/80 dark:border-white/10'
                }`}
              >
                <Fingerprint className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
                <span>{isEn ? 'Auto-Route' : 'بصمة التوزيع'}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-xs font-black tabular-nums ${
                    activeRulesCount > 0
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {activeRulesCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowNewClientForm((v) => !v);
                  setShowRoutingEditor(false);
                }}
                className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/10 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isEn ? 'New Client' : 'عميل جديد'}</span>
              </button>

              {clients.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteClient(activeClient.id)}
                  title={isEn ? 'Delete this client' : 'حذف هذا العميل'}
                  aria-label={isEn ? 'Delete current client' : 'حذف العميل الحالي'}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-[#6B7280] hover:text-rose-600 dark:hover:text-rose-400 bg-white/75 dark:bg-[#1F2937]/75 hover:bg-rose-500/10 border border-[#D1D5DB]/80 dark:border-white/10 hover:border-rose-500/30 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {isEn
                  ? 'Public Preview — Sign up to save clients & track Month-over-Month'
                  : 'وضع المعاينة — سجّل بإيميلك لحفظ بيانات كل عميل ومتابعتها شهرياً'}
              </span>
              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-sm cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? 'Start 1-Month Free ($2.95/mo)'
                    : 'ابدأ شهر مجاني ($2.95/شهر)'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Workspace Action Controls — Strictly Uniform h-9 Height */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              themeMode === 'dark'
                ? isEn
                  ? 'Switch to Light Mode'
                  : 'التبديل للثيم الفاتح'
                : isEn
                ? 'Switch to Dark Mode'
                : 'التبديل للثيم الغامق'
            }
            className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/10 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>{isEn ? 'Light' : 'ثيم فاتح'}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#111827]" />
                <span>{isEn ? 'Dark' : 'ثيم غامق'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCustomizer}
            className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/10 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
            <span>{isEn ? 'Customize' : 'تخصيص التقرير'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenIntegrations}
            className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/10 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plug className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
            <span>{isEn ? 'Sync & Sheets' : 'ربط الأدوات'}</span>
          </button>

          {isAuthenticated ? (
            isAggregatedView ? (
              <span
                title={
                  isEn
                    ? 'Aggregated mode displays merged months for reading and PDF export'
                    : 'وضع تجميع الشهور يعرض البيانات المدمجة للقراءة وتصدير التقارير'
                }
                className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? `Merged (${selectedMonthKeys.length} mos)`
                    : `مجمّع (${selectedMonthKeys.length} شهور)`}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onSaveMonth}
                disabled={isSavingMonth}
                className={`h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  hasUnsavedChanges
                    ? 'bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-sm'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                }`}
              >
                {hasUnsavedChanges ? (
                  <Save className="w-3.5 h-3.5" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>
                  {isSavingMonth
                    ? isEn
                      ? 'Saving...'
                      : 'جاري الحفظ...'
                    : hasUnsavedChanges
                    ? isEn
                      ? `Save ${formatMonthDisplay(activeMonthKey)}`
                      : `حفظ ${formatMonthDisplay(activeMonthKey)}`
                    : isEn
                    ? `Saved (${formatMonthDisplay(activeMonthKey)})`
                    : `محفوظ (${formatMonthDisplay(activeMonthKey)})`}
                </span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuthModal('register')}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isEn ? 'Save Client' : 'حفظ العميل'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Edit Active Client Routing Fingerprint Panel */}
      {showRoutingEditor && isAuthenticated && activeClient && (
        <form
          onSubmit={handleSaveRoutingSubmit}
          className="rounded-2xl bg-white/75 dark:bg-[#0B0F17]/75 backdrop-blur-xl border border-[#D1D5DB]/80 dark:border-white/10 p-3.5 space-y-3 text-xs shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[#111827] dark:text-[#F9FAFB]">
              <Fingerprint className="w-4 h-4 text-[#374151] dark:text-[#D1D5DB]" />
              <span>
                {isEn
                  ? `Auto-Routing Fingerprint for "${activeClient.name}" (Filling any 1 field is enough)`
                  : `بصمة التوزيع التلقائي للعميل "${activeClient.name}" (يكفي ملء حقل واحد للتمييز من نفس الإيميل)`}
              </span>
            </div>
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'Separate multiple values with a comma (,)' : 'افصل بين أكثر من كلمة بفاصلة (,)'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
                {isEn ? '1. Campaign Name Keywords' : '1. كلمات مفتاحية في اسم الحملة'}
              </label>
              <input
                type="text"
                value={editCampaignKeywords}
                onChange={(e) => setEditCampaignKeywords(e.target.value)}
                placeholder={isEn ? 'e.g. Anaqa, Store_A' : 'مثال: Anaqa, الاناقة'}
                className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-1 focus:ring-[#111827] dark:focus:ring-[#F9FAFB]"
              />
            </div>

            <div>
              <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
                {isEn ? '2. Gmail Subject Keywords' : '2. كلمة في عنوان الإيميل (Gmail)'}
              </label>
              <input
                type="text"
                value={editEmailKeywords}
                onChange={(e) => setEditEmailKeywords(e.target.value)}
                placeholder={isEn ? 'e.g. Scheduled Report - Client B' : 'مثال: Scheduled Report - Client B'}
                className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-1 focus:ring-[#111827] dark:focus:ring-[#F9FAFB]"
              />
            </div>

            <div>
              <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
                {isEn ? '3. Ad Account ID / Name' : '3. رقم أو اسم الحساب الإعلاني'}
              </label>
              <input
                type="text"
                value={editAccountIds}
                onChange={(e) => setEditAccountIds(e.target.value)}
                placeholder={isEn ? 'e.g. act_123456, 987-654' : 'مثال: act_123456, 987-654'}
                className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-1 focus:ring-[#111827] dark:focus:ring-[#F9FAFB]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRoutingEditor(false)}
              className="h-9 px-4 rounded-xl font-bold text-[#374151] dark:text-[#D1D5DB] bg-[#E5E7EB] dark:bg-[#1F2937] cursor-pointer"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
            <button
              type="submit"
              disabled={isSavingRouting}
              className="h-9 px-4 rounded-xl font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isSavingRouting
                ? isEn
                  ? 'Saving...'
                  : 'جاري الحفظ...'
                : isEn
                ? 'Save Fingerprint'
                : 'حفظ بصمة العميل'}
            </button>
          </div>
        </form>
      )}

      {/* Inline New Client Form */}
      {showNewClientForm && isAuthenticated && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl bg-white/75 dark:bg-[#0B0F17]/75 backdrop-blur-xl border border-[#D1D5DB]/80 dark:border-white/10 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs shadow-sm"
        >
          <div>
            <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
              {isEn ? 'Client / Store Name *' : 'اسم العميل / المتجر *'}
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isEn ? 'e.g., Atyaf Perfumes' : 'مثال: متجر أطياف للعطور'}
              className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-1 focus:ring-[#111827] dark:focus:ring-[#F9FAFB]"
            />
          </div>
          <div>
            <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
              {isEn ? 'Industry / Niche' : 'النشاط / القطاع'}
            </label>
            <input
              type="text"
              value={newIndustry}
              onChange={(e) => setNewIndustry(e.target.value)}
              placeholder={isEn ? 'E-Commerce / Beauty' : 'تجارة إلكترونية / عطور'}
              className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:ring-1 focus:ring-[#111827] dark:focus:ring-[#F9FAFB]"
            />
          </div>

          {/* Transparent In-App Currency Dropdown */}
          <div ref={newCurrencyRef} className="relative">
            <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
              {isEn ? 'Currency' : 'العملة'}
            </label>
            <button
              type="button"
              aria-expanded={newCurrencyDropdownOpen}
              onClick={() => setNewCurrencyDropdownOpen((o) => !o)}
              className="h-9 w-full flex items-center justify-between gap-2 bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] font-bold focus:outline-none cursor-pointer"
            >
              <span className="truncate">{selectedNewCurrencyLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  newCurrencyDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {newCurrencyDropdownOpen && (
              <div
                role="listbox"
                className="absolute z-50 mt-1.5 w-full rounded-2xl border border-[#E5E7EB]/80 dark:border-white/15 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl shadow-xl py-1"
              >
                {CURRENCY_OPTIONS.map((opt) => {
                  const active = opt.value === newCurrency;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setNewCurrency(opt.value);
                        setNewCurrencyDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-start flex items-center justify-between text-xs cursor-pointer ${
                        active
                          ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] font-black'
                          : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-black/5 dark:hover:bg-white/10 font-semibold'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="text-[#374151] dark:text-[#D1D5DB] font-semibold block mb-1">
              {isEn ? 'Monthly Budget' : 'الميزانية الشهرية'}
            </label>
            <input
              type="number"
              min="0"
              value={newBudget}
              onChange={(e) => setNewBudget(e.target.value)}
              className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none tabular-nums"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={isCreating}
              className="h-9 flex-1 px-3 rounded-xl font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] cursor-pointer"
            >
              {isCreating ? (isEn ? 'Creating...' : 'جاري الإنشاء...') : isEn ? 'Add Client' : 'إضافة العميل'}
            </button>
            <button
              type="button"
              onClick={() => setShowNewClientForm(false)}
              className="h-9 px-3 rounded-xl font-bold text-[#374151] dark:text-[#D1D5DB] bg-[#E5E7EB] dark:bg-[#1F2937] cursor-pointer"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
          </div>

          {/* 3 Auto-Routing Fingerprint Fields */}
          <div className="sm:col-span-2 lg:col-span-5 pt-2.5 border-t border-[#E5E7EB]/80 dark:border-white/10 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
              <Fingerprint className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
              <span>
                {isEn
                  ? 'Auto-Routing Fingerprint (Optional — filling 1 field separates this client even from the same Gmail):'
                  : 'بصمة تعريف العميل للربط التلقائي (اختياري — يكفي ملء حقل واحد لفصل العميل حتى لو من نفس الإيميل):'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[#6B7280] dark:text-[#9CA3AF] block mb-1">
                  {isEn ? 'Campaign Name Keywords' : 'كلمات مفتاحية في اسم الحملة'}
                </label>
                <input
                  type="text"
                  value={newCampaignKeywords}
                  onChange={(e) => setNewCampaignKeywords(e.target.value)}
                  placeholder={isEn ? 'e.g. Anaqa, Atyaf' : 'مثال: Anaqa, الاناقة'}
                  className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[#6B7280] dark:text-[#9CA3AF] block mb-1">
                  {isEn ? 'Email Subject Keyword' : 'كلمة في عنوان الإيميل'}
                </label>
                <input
                  type="text"
                  value={newEmailKeywords}
                  onChange={(e) => setNewEmailKeywords(e.target.value)}
                  placeholder={isEn ? 'e.g. Scheduled Report - Client B' : 'مثال: Scheduled Report - Client B'}
                  className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[#6B7280] dark:text-[#9CA3AF] block mb-1">
                  {isEn ? 'Ad Account ID / Name' : 'رقم أو اسم الحساب الإعلاني'}
                </label>
                <input
                  type="text"
                  value={newAccountIds}
                  onChange={(e) => setNewAccountIds(e.target.value)}
                  placeholder={isEn ? 'e.g. act_123456, 987-654' : 'مثال: act_123456, 987-654'}
                  className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-5">
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder={
                isEn
                  ? 'AI context notes for this client (e.g., profit margin, best-selling products, target audience)...'
                  : 'ملاحظات للذكاء الاصطناعي حول هذا العميل (مثل: هامش الربح، المنتجات الأعلى مبيعاً، الجمهور المستهدف)...'
              }
              className="h-9 w-full bg-white/85 dark:bg-[#111827]/85 border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-3 text-[#111827] dark:text-[#F9FAFB] focus:outline-none"
            />
          </div>
        </form>
      )}

      {/* Row 2: Month-over-Month Tabs & Client Profile Meta */}
      {isAuthenticated && activeClient && (
        <div className="pt-2.5 border-t border-[#E5E7EB]/80 dark:border-white/10 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-w-full">
              <span className={`text-[#6B7280] dark:text-[#9CA3AF] font-bold flex items-center gap-1.5 shrink-0 ${isEn ? 'mr-1' : 'ml-1'}`}>
                <CalendarRange className="w-3.5 h-3.5 text-[#111827] dark:text-[#F9FAFB]" />
                {isEn ? 'Months:' : 'الشهور:'}
              </span>

              {storedMonthKeys.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMultiSelectMode(false);
                    onSelectAllMonths();
                  }}
                  className={`h-8 px-3 rounded-xl font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    isAggregatedView && selectedMonthKeys.length === storedMonthKeys.length
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-sm'
                      : 'bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/10'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    {isEn ? `All (${storedMonthKeys.length})` : `كل الشهور (${storedMonthKeys.length})`}
                  </span>
                </button>
              )}

              {allMonthKeys.map((mk) => {
                const isSelected = isAggregatedView
                  ? selectedMonthKeys.includes(mk)
                  : mk === activeMonthKey;
                const isStored = Boolean(activeClient.months?.[mk]);
                return (
                  <button
                    key={mk}
                    type="button"
                    onClick={() => {
                      if (isMultiSelectMode && isStored) {
                        onToggleMonthInGroup(mk);
                      } else {
                        setIsMultiSelectMode(false);
                        onSelectMonth(mk);
                      }
                    }}
                    className={`h-8 px-3 rounded-xl font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-sm'
                        : 'bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB]/80 dark:border-white/10'
                    }`}
                  >
                    {isMultiSelectMode && isStored && (
                      isSelected ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-[#6B7280]" />
                      )
                    )}
                    <span>{formatMonthDisplay(mk)}</span>
                    {!isMultiSelectMode && isStored && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                        title={isEn ? 'Saved Month' : 'شهر محفوظ'}
                      />
                    )}
                  </button>
                );
              })}

              {storedMonthKeys.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setIsMultiSelectMode((prev) => !prev)}
                  className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isMultiSelectMode
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB]/80 dark:border-white/10'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>
                    {isMultiSelectMode
                      ? isEn
                        ? 'Done'
                        : 'إنهاء التحديد'
                      : isEn
                      ? 'Select Months'
                      : 'تجميع شهور محددة'}
                  </span>
                </button>
              )}

              {showNewMonthInput ? (
                <div className="h-8 inline-flex items-center gap-1.5 bg-white/80 dark:bg-[#1F2937]/80 backdrop-blur-md border border-[#D1D5DB]/80 dark:border-white/15 rounded-xl px-2.5 shrink-0">
                  <input
                    type="month"
                    aria-label={isEn ? 'Select new month' : 'اختر شهر جديد'}
                    value={newMonthKey}
                    onChange={(e) => setNewMonthKey(e.target.value)}
                    className="bg-transparent text-[#111827] dark:text-[#F9FAFB] text-xs font-bold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (/^\d{4}-\d{2}$/.test(newMonthKey)) {
                        setIsMultiSelectMode(false);
                        onSelectMonth(newMonthKey);
                        setShowNewMonthInput(false);
                      }
                    }}
                    className="text-emerald-600 dark:text-emerald-400 font-bold px-1.5 cursor-pointer"
                  >
                    {isEn ? 'Open' : 'فتح'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewMonthInput(false)}
                    className="text-[#6B7280] px-1 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsMultiSelectMode(false);
                    setShowNewMonthInput(true);
                  }}
                  className="h-8 inline-flex items-center gap-1 px-2.5 rounded-xl text-xs font-bold bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#374151] dark:text-[#D1D5DB] border border-dashed border-[#D1D5DB] dark:border-white/20 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Add Month' : 'إضافة شهر'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <Building2 className="w-3.5 h-3.5" />
              <span className="font-semibold">{activeClient.industry}</span>
              {activeClient.monthlyBudget > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-white/75 dark:bg-[#1F2937]/75 border border-[#E5E7EB]/80 dark:border-white/10 text-[#111827] dark:text-[#F9FAFB] font-bold tabular-nums">
                  {isEn ? 'Budget:' : 'الميزانية:'} {activeClient.monthlyBudget.toLocaleString()} {currency}
                </span>
              )}
            </div>
          </div>

          {/* Month-over-Month Live Financial Ticker Strip */}
          {!isAggregatedView && momComparison && (
            <div className="rounded-xl bg-[#F9FAFB]/80 dark:bg-[#0B0F17]/80 border border-[#E5E7EB]/80 dark:border-white/10 p-2.5 grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              <div className="flex items-center justify-between gap-2 bg-white/85 dark:bg-[#111827]/85 px-2.5 py-2 rounded-lg border border-[#E5E7EB]/80 dark:border-white/10">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block truncate">
                    {isEn
                      ? `Spend vs ${momComparison.previousMonthLabel}`
                      : `المصروف / ${momComparison.previousMonthLabel}`}
                  </span>
                  <span className="font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                    {momComparison.spendDiff >= 0 ? '+' : ''}
                    {momComparison.spendDiff.toLocaleString()} {currency}
                  </span>
                </div>
                {renderTickerBadge(momComparison.spendDeltaPercent)}
              </div>

              <div className="flex items-center justify-between gap-2 bg-white/85 dark:bg-[#111827]/85 px-2.5 py-2 rounded-lg border border-[#E5E7EB]/80 dark:border-white/10">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block truncate">
                    {isEn
                      ? `Sales vs ${momComparison.previousMonthLabel}`
                      : `المبيعات / ${momComparison.previousMonthLabel}`}
                  </span>
                  <span
                    className={`font-black tabular-nums ${
                      momComparison.revenueDiff >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {momComparison.revenueDiff >= 0 ? '+' : ''}
                    {momComparison.revenueDiff.toLocaleString()} {currency}
                  </span>
                </div>
                {renderTickerBadge(momComparison.revenueDeltaPercent)}
              </div>

              <div className="flex items-center justify-between gap-2 bg-white/85 dark:bg-[#111827]/85 px-2.5 py-2 rounded-lg border border-[#E5E7EB]/80 dark:border-white/10">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block truncate">
                    {isEn ? 'ROAS Change' : 'تغيّر العائد (ROAS)'}
                  </span>
                  <span
                    className={`font-black tabular-nums ${
                      momComparison.roasDiff >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {momComparison.roasDiff >= 0 ? '+' : ''}
                    {momComparison.roasDiff}x
                  </span>
                </div>
                {renderTickerBadge(momComparison.roasDeltaPercent)}
              </div>

              <div className="flex items-center justify-between gap-2 bg-white/85 dark:bg-[#111827]/85 px-2.5 py-2 rounded-lg border border-[#E5E7EB]/80 dark:border-white/10">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block truncate">
                    {isEn ? 'CPA Change' : 'تغيّر البيعة (CPA)'}
                  </span>
                  <span
                    className={`font-black tabular-nums ${
                      momComparison.cpaDiff <= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {momComparison.cpaDiff >= 0 ? '+' : ''}
                    {momComparison.cpaDiff} {currency}
                  </span>
                </div>
                {renderTickerBadge(momComparison.cpaDeltaPercent, true)}
              </div>
            </div>
          )}

          {/* Compact Multi-Month Memory Strip */}
          {monthlySeries.length >= 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="text-[#111827] dark:text-[#F9FAFB] font-bold shrink-0">
                {isEn ? 'Stored Monthly Log:' : 'سجل الشهور:'}
              </span>
              {monthlySeries.map((pt) => {
                const roasColor =
                  pt.roas >= 3
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : pt.roas >= 1.5
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400';
                return (
                  <span
                    key={pt.monthKey}
                    className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#1F2937]/80 border border-[#E5E7EB]/80 dark:border-white/10 text-[#374151] dark:text-[#D1D5DB] tabular-nums whitespace-nowrap shrink-0"
                  >
                    {isEn
                      ? `${formatMonthDisplay(pt.monthKey)}: Spend ${pt.spend.toLocaleString()} • Sales ${pt.revenue.toLocaleString()} • ROAS `
                      : `${pt.label}: صرف ${pt.spend.toLocaleString()} • مبيعات ${pt.revenue.toLocaleString()} • عائد `}
                    <strong className={roasColor}>{pt.roas}x</strong>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

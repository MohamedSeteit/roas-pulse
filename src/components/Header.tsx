import React, { useState } from 'react';
import {
  Users,
  Plus,
  CalendarRange,
  Save,
  Check,
  TrendingUp,
  TrendingDown,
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
} from 'lucide-react';
import type {
  ClientProfile,
  MonthOverMonthComparison,
  MonthlyTrendPoint,
  ThemeMode,
} from '../types/campaign';
import { formatMonthLabelAr } from '../utils/clientAnalytics';
import { useLanguage } from '../context/LanguageContext';

interface ClientWorkspaceBarProps {
  isAuthenticated: boolean;
  clients: ClientProfile[];
  activeClient: ClientProfile | null;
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
  }) => Promise<void>;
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
  const [showNewMonthInput, setShowNewMonthInput] = useState(false);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [newMonthKey, setNewMonthKey] = useState('2026-12');
  const [newName, setNewName] = useState('');
  const [newIndustry, setNewIndustry] = useState(isEn ? 'E-Commerce' : 'تجارة إلكترونية');
  const [newCurrency, setNewCurrency] = useState('ر.س');
  const [newBudget, setNewBudget] = useState('5000');
  const [newNotes, setNewNotes] = useState('');
  const [isCreating, setIsCreating] = useState(false);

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
      });
      setNewName('');
      setNewNotes('');
      setShowNewClientForm(false);
    } finally {
      setIsCreating(false);
    }
  };

  const renderDeltaBadge = (val: number | null, invertGood = false) => {
    if (val === null) return <span className="text-[10px] text-slate-400 dark:text-slate-500">—</span>;
    const isPositive = val >= 0;
    const isGood = invertGood ? val <= 0 : val >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded tabular-nums shrink-0 ${
          isGood
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
        }`}
      >
        {isPositive ? <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> : <TrendingDown className="w-2.5 h-2.5 sm:w-3 sm:h-3" />}
        {isPositive ? '+' : ''}
        {val}%
      </span>
    );
  };

  return (
    <section
      aria-label={isEn ? 'Client Management & Monthly Tracking' : 'إدارة العملاء والمتابعة الشهرية'}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-3 sm:p-4 space-y-2.5 sm:space-y-3 shadow-sm dark:shadow-lg transition-colors"
    >
      {/* Top Row: Compact Single Row on Mobile */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="flex items-center gap-1.5 sm:gap-2.5 w-full lg:w-auto">
          <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1.5 rounded-xl shrink-0">
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isEn ? 'Client Workspace:' : 'مساحة العملاء:'}</span>
          </div>

          {isAuthenticated && activeClient ? (
            <>
              <select
                aria-label={isEn ? 'Select Client' : 'اختر العميل'}
                value={activeClient.id}
                onChange={(e) => {
                  setIsMultiSelectMode(false);
                  onSelectClient(e.target.value);
                }}
                className="flex-1 sm:flex-initial min-w-0 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold rounded-xl px-2.5 sm:px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer truncate"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    {c.name} ({Object.keys(c.months || {}).length} {isEn ? 'mos' : 'أشهر'})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowNewClientForm((v) => !v)}
                title={isEn ? 'New Client' : 'عميل جديد'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">{isEn ? 'New Client' : 'عميل جديد'}</span>
              </button>

              {/* Mobile Save Button directly inline so it doesn't wrap */}
              {!isAggregatedView && (
                <button
                  type="button"
                  onClick={onSaveMonth}
                  disabled={isSavingMonth}
                  className={`lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    hasUnsavedChanges
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {hasUnsavedChanges ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                  <span>{hasUnsavedChanges ? (isEn ? 'Save' : 'حفظ') : isEn ? 'Saved' : 'محفوظ'}</span>
                </button>
              )}

              {clients.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteClient(activeClient.id)}
                  title={isEn ? 'Delete this client' : 'حذف هذا العميل'}
                  aria-label={isEn ? 'Delete current client' : 'حذف العميل الحالي'}
                  className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-all cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <span className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
                {isEn
                  ? 'Preview Mode — Sign up to save client data'
                  : 'وضع المعاينة — سجّل لحفظ بيانات كل عميل'}
              </span>
              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isEn ? '1-Month Free' : 'شهر مجاني'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Desktop Right Controls (Hidden on mobile because they live cleanly in Header Tools) */}
        <div className="hidden lg:flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>{isEn ? 'Light Theme' : 'ثيم فاتح'}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
                <span>{isEn ? 'Dark Theme' : 'ثيم غامق'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCustomizer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>{isEn ? 'Customize Report' : 'تخصيص التقرير'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenIntegrations}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-50 dark:bg-slate-800 hover:bg-cyan-100 dark:hover:bg-slate-700 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 transition-all cursor-pointer"
          >
            <Plug className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>{isEn ? 'Integrations (Sheets & Webhook)' : 'ربط الأدوات (Sheets & Webhook)'}</span>
          </button>

          {isAuthenticated ? (
            isAggregatedView ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? `Aggregated (${selectedMonthKeys.length} mos)`
                    : `عرض مجمّع (${selectedMonthKeys.length} شهور)`}
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onSaveMonth}
                disabled={isSavingMonth}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  hasUnsavedChanges
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                }`}
              >
                {hasUnsavedChanges ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                <span>
                  {isSavingMonth
                    ? isEn
                      ? 'Saving...'
                      : 'جاري الحفظ...'
                    : hasUnsavedChanges
                    ? isEn
                      ? `Save ${formatMonthDisplay(activeMonthKey)}`
                      : `حفظ بيانات ${formatMonthDisplay(activeMonthKey)}`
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>{isEn ? 'Save Client' : 'حفظ العميل'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline New Client Form */}
      {showNewClientForm && isAuthenticated && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-indigo-200 dark:border-indigo-500/30 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs"
        >
          <div>
            <label className="text-slate-600 dark:text-slate-400 block mb-1">
              {isEn ? 'Client / Store Name *' : 'اسم العميل / المتجر *'}
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isEn ? 'e.g., Atyaf Perfumes' : 'مثال: متجر أطياف للعطور'}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="text-slate-600 dark:text-slate-400 block mb-1">
              {isEn ? 'Industry / Niche' : 'النشاط / القطاع'}
            </label>
            <input
              type="text"
              value={newIndustry}
              onChange={(e) => setNewIndustry(e.target.value)}
              placeholder={isEn ? 'E-Commerce / Beauty' : 'تجارة إلكترونية / عطور'}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="text-slate-600 dark:text-slate-400 block mb-1">
              {isEn ? 'Currency' : 'العملة'}
            </label>
            <select
              value={newCurrency}
              onChange={(e) => setNewCurrency(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none"
            >
              <option value="ر.س">ر.س (SAR)</option>
              <option value="$">$ (USD)</option>
              <option value="د.إ">د.إ (AED)</option>
              <option value="د.ك">د.ك (KWD)</option>
              <option value="ج.م">ج.م (EGP)</option>
            </select>
          </div>
          <div>
            <label className="text-slate-600 dark:text-slate-400 block mb-1">
              {isEn ? 'Monthly Budget' : 'الميزانية الشهرية'}
            </label>
            <input
              type="number"
              min="0"
              value={newBudget}
              onChange={(e) => setNewBudget(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={isCreating}
              className="flex-1 px-3 py-1.5 rounded-lg font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            >
              {isCreating ? (isEn ? 'Creating...' : 'جاري الإنشاء...') : isEn ? 'Add Client' : 'إضافة العميل'}
            </button>
            <button
              type="button"
              onClick={() => setShowNewClientForm(false)}
              className="px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-200 dark:bg-slate-800 cursor-pointer"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder={
                isEn
                  ? 'AI context notes for this client (e.g., profit margin, best-selling products)...'
                  : 'ملاحظات للذكاء الاصطناعي حول هذا العميل (مثل: هامش الربح، المنتجات الأعلى مبيعاً)...'
              }
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </form>
      )}

      {/* Month-over-Month Tabs: Single Horizontal Scrollable Strip on Mobile */}
      {isAuthenticated && activeClient && (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full lg:w-auto">
              <span className={`hidden sm:flex text-slate-600 dark:text-slate-400 items-center gap-1 shrink-0 ${isEn ? 'mr-1' : 'ml-1'}`}>
                <CalendarRange className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {isEn ? 'Monthly Tracking:' : 'متابعة الشهور:'}
              </span>

              {storedMonthKeys.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMultiSelectMode(false);
                    onSelectAllMonths();
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] sm:text-xs ${
                    isAggregatedView && selectedMonthKeys.length === storedMonthKeys.length
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>
                    {isEn ? `All (${storedMonthKeys.length})` : `الكل (${storedMonthKeys.length})`}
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
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] sm:text-xs ${
                      isSelected
                        ? isAggregatedView
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60'
                    }`}
                  >
                    {isMultiSelectMode && isStored && (
                      isSelected ? (
                        <CheckSquare className="w-3 h-3 text-white" />
                      ) : (
                        <Square className="w-3 h-3 text-slate-400" />
                      )
                    )}
                    <span>{formatMonthDisplay(mk)}</span>
                    {!isMultiSelectMode && isStored && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-500 dark:bg-emerald-300'}`}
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
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isMultiSelectMode
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30'
                  }`}
                >
                  <CheckSquare className="w-3 h-3" />
                  <span>
                    {isMultiSelectMode
                      ? isEn
                        ? 'Done'
                        : 'تم'
                      : isEn
                      ? 'Group'
                      : 'تجميع'}
                  </span>
                </button>
              )}

              {showNewMonthInput ? (
                <div className="inline-flex items-center gap-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-0.5 shrink-0">
                  <input
                    type="month"
                    aria-label={isEn ? 'Select new month' : 'اختر شهر جديد'}
                    value={newMonthKey}
                    onChange={(e) => setNewMonthKey(e.target.value)}
                    className="bg-transparent text-slate-900 dark:text-white text-xs focus:outline-none"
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
                    className="text-slate-500 px-1 cursor-pointer"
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
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-600 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isEn ? 'Month' : 'شهر'}</span>
                </button>
              )}
            </div>

            <div className="hidden lg:flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{activeClient.industry}</span>
              {activeClient.monthlyBudget > 0 && (
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
                  {isEn ? 'Budget:' : 'الميزانية:'} {activeClient.monthlyBudget.toLocaleString()} {currency}
                </span>
              )}
            </div>
          </div>

          {/* Month-over-Month Comparison Strip (Clean 2x2 grid on mobile) */}
          {!isAggregatedView && momComparison && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/90 p-2.5 sm:p-3 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 text-xs">
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {isEn ? 'Spend Diff' : 'فرق المصروف'}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-200 tabular-nums text-[11px] sm:text-xs">
                    {momComparison.spendDiff >= 0 ? '+' : ''}
                    {momComparison.spendDiff.toLocaleString()} {currency}
                  </span>
                </div>
                {renderDeltaBadge(momComparison.spendDeltaPercent)}
              </div>

              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {isEn ? 'Sales Diff' : 'فرق المبيعات'}
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums text-[11px] sm:text-xs">
                    {momComparison.revenueDiff >= 0 ? '+' : ''}
                    {momComparison.revenueDiff.toLocaleString()} {currency}
                  </span>
                </div>
                {renderDeltaBadge(momComparison.revenueDeltaPercent)}
              </div>

              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {isEn ? 'ROAS Change' : 'تغيّر ROAS'}
                  </span>
                  <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums text-[11px] sm:text-xs">
                    {momComparison.roasDiff >= 0 ? '+' : ''}
                    {momComparison.roasDiff}x
                  </span>
                </div>
                {renderDeltaBadge(momComparison.roasDeltaPercent)}
              </div>

              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="min-w-0">
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {isEn ? 'CPA Change' : 'تغيّر CPA'}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-200 tabular-nums text-[11px] sm:text-xs">
                    {momComparison.cpaDiff >= 0 ? '+' : ''}
                    {momComparison.cpaDiff} {currency}
                  </span>
                </div>
                {renderDeltaBadge(momComparison.cpaDeltaPercent, true)}
              </div>
            </div>
          )}

          {/* Compact Multi-Month Memory Strip (Desktop only to prevent mobile clutter) */}
          {monthlySeries.length >= 2 && (
            <div className="hidden sm:flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                {isEn ? 'Stored Monthly Learning Log:' : 'سجل التعلم الشهري المخزن:'}
              </span>
              {monthlySeries.map((pt) => (
                <span
                  key={pt.monthKey}
                  className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 tabular-nums"
                >
                  {isEn
                    ? `${formatMonthDisplay(pt.monthKey)}: Spend ${pt.spend.toLocaleString()} • Sales ${pt.revenue.toLocaleString()} • ROAS `
                    : `${pt.label}: صرف ${pt.spend.toLocaleString()} • مبيعات ${pt.revenue.toLocaleString()} • عائد `}
                  <strong className="text-indigo-700 dark:text-indigo-300">{pt.roas}x</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

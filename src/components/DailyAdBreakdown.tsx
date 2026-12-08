import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Sparkles,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Layers,
  Activity,
  Search,
  Filter,
  Check,
} from 'lucide-react';
import type {
  DailyBreakdownItem,
  DailyIntelligenceSummary,
  AdBreakdownItem,
  AdPlatform,
} from '../types/campaign';
import { PLATFORM_NAMES_AR, PLATFORM_NAMES_EN } from '../utils/adMetrics';
import { useLanguage } from '../context/LanguageContext';

interface DailyAdBreakdownProps {
  days: DailyBreakdownItem[];
  summary: DailyIntelligenceSummary;
  adBreakdown: AdBreakdownItem[];
  currency: string;
}

type FatigueFilterValue = 'all' | AdBreakdownItem['fatigueSignal'];

interface FatigueOption {
  value: FatigueFilterValue;
  label: string;
  toneClass: string;
}

const SHORT_PLATFORM_LABEL_AR: Record<AdPlatform, string> = {
  snapchat: 'سناب شات',
  tiktok: 'تيك توك',
  meta: 'ميتا',
  google: 'جوجل',
  other: 'أخرى',
};

const SHORT_PLATFORM_LABEL_EN: Record<AdPlatform, string> = {
  snapchat: 'Snapchat',
  tiktok: 'TikTok',
  meta: 'Meta',
  google: 'Google',
  other: 'Other',
};

function GlassFatigueDropdown({
  value,
  onChange,
  options,
}: {
  value: FatigueFilterValue;
  onChange: (next: FatigueFilterValue) => void;
  options: FatigueOption[];
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  const currentOption = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={dropdownRef} className="relative w-full sm:w-52 shrink-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="h-10 w-full flex items-center justify-between gap-2 px-3.5 rounded-xl text-xs font-bold border border-[#D1D5DB]/80 dark:border-white/15 bg-white/80 dark:bg-[#1F2937]/80 hover:bg-white dark:hover:bg-[#1F2937] backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Filter className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
          <span className="truncate">{currentOption?.label}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-[215px] rounded-2xl border border-[#E5E7EB]/90 dark:border-white/15 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl shadow-2xl p-1.5 space-y-1"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2.5 rounded-xl text-start flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] font-black'
                    : `${opt.toneClass} hover:bg-black/5 dark:hover:bg-white/10 font-bold`
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BrandBadge({ platform, label }: { platform: AdPlatform; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] whitespace-nowrap">
      {platform === 'snapchat' && (
        <span className="w-2.5 h-2.5 rounded-xs bg-[#FFFC00] border border-black/20 shrink-0" />
      )}
      {platform === 'tiktok' && (
        <span className="w-2.5 h-2.5 rounded-xs bg-[#111827] border border-[#25F4EE] shrink-0" />
      )}
      {platform === 'meta' && (
        <span className="w-2.5 h-2.5 rounded-xs bg-[#0668E1] shrink-0" />
      )}
      {platform === 'google' && (
        <span className="w-2.5 h-2.5 rounded-xs bg-[#4285F4] shrink-0" />
      )}
      {platform === 'other' && (
        <span className="w-2.5 h-2.5 rounded-xs bg-[#6B7280] shrink-0" />
      )}
      <span>{label}</span>
    </span>
  );
}

export const DailyAdBreakdown: React.FC<DailyAdBreakdownProps> = ({
  days,
  summary,
  adBreakdown,
  currency,
}) => {
  const { isEn } = useLanguage();
  const [viewMode, setViewMode] = useState<'daily' | 'ads'>('daily');
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});
  const [dayPage, setDayPage] = useState(1);
  const [adPage, setAdPage] = useState(1);
  const [adSearch, setAdSearch] = useState('');
  const [fatigueFilter, setFatigueFilter] = useState<FatigueFilterValue>('all');
  const pageSize = 10;

  const shortPlatformLabels = isEn ? SHORT_PLATFORM_LABEL_EN : SHORT_PLATFORM_LABEL_AR;
  const fullPlatformNames = isEn ? PLATFORM_NAMES_EN : PLATFORM_NAMES_AR;

  const fatigueOptions: FatigueOption[] = useMemo(
    () => [
      {
        value: 'all',
        label: isEn ? 'All Signals' : 'كل الإشارات',
        toneClass: 'text-[#111827] dark:text-[#F9FAFB]',
      },
      {
        value: 'healthy',
        label: isEn ? '▲ Healthy & Stable' : '▲ سليم ومستقر',
        toneClass: 'text-emerald-700 dark:text-emerald-400',
      },
      {
        value: 'watch',
        label: isEn ? '▬ Watch Closely' : '▬ تحت المراقبة',
        toneClass: 'text-amber-700 dark:text-amber-400',
      },
      {
        value: 'fatigued',
        label: isEn ? '▼ Fatigued / Declining' : '▼ إجهاد / تراجع',
        toneClass: 'text-rose-700 dark:text-rose-400',
      },
    ],
    [isEn]
  );

  useEffect(() => {
    setDayPage(1);
    setAdPage(1);
    setExpandedDates({});
  }, [days.length, adBreakdown.length]);

  const toggleDateExpand = (date: string) => {
    setExpandedDates((prev) => ({
      ...prev,
      [date]: !prev[date],
    }));
  };

  const orderedDays = useMemo(() => [...days].reverse(), [days]);
  const totalDayPages = Math.ceil(orderedDays.length / pageSize) || 1;
  const visibleDays = orderedDays.slice((dayPage - 1) * pageSize, dayPage * pageSize);

  const filteredAds = useMemo(() => {
    const q = adSearch.trim().toLowerCase();
    return adBreakdown.filter((a) => {
      if (fatigueFilter !== 'all' && a.fatigueSignal !== fatigueFilter) {
        return false;
      }
      if (!q) return true;
      return (
        a.adName.toLowerCase().includes(q) ||
        (a.adSetName && a.adSetName.toLowerCase().includes(q)) ||
        a.campaignName.toLowerCase().includes(q)
      );
    });
  }, [adBreakdown, adSearch, fatigueFilter]);

  const totalAdPages = Math.ceil(filteredAds.length / pageSize) || 1;
  const visibleAds = filteredAds.slice((adPage - 1) * pageSize, adPage * pageSize);

  const getFatigueBadge = (signal: AdBreakdownItem['fatigueSignal']) => {
    if (signal === 'fatigued') {
      return (
        <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
          {isEn ? '▼ Fatigued / Declining' : '▼ إجهاد / تراجع'}
        </span>
      );
    }
    if (signal === 'watch') {
      return (
        <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          {isEn ? '▬ Watch Closely' : '▬ تحت المراقبة'}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
        {isEn ? '▲ Healthy & Stable' : '▲ سليم ومستقر'}
      </span>
    );
  };

  return (
    <section
      aria-label={
        isEn ? 'Day-by-Day & Ad Breakdown' : 'التفصيل اليومي وتفاصيل الإعلانات'
      }
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4 shadow-xs"
    >
      {/* Section Header & View Toggle */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
            <h3 className="text-base sm:text-lg font-black text-[#111827] dark:text-[#F9FAFB]">
              {isEn
                ? 'Day-by-Day & Creative Ad Breakdown'
                : 'التفصيل اليومي وتفاصيل الإعلانات (Day-by-Day & Ad Breakdown)'}
            </h3>
            <span
              className={`h-6 inline-flex items-center text-xs px-2.5 rounded-lg font-bold border ${
                summary.hasExactDailyData
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
              }`}
            >
              {summary.hasExactDailyData
                ? isEn
                  ? `▲ Exact Daily Data (${summary.totalDays} days)`
                  : `▲ تفصيل يومي فعلي (${summary.totalDays} ${
                      summary.totalDays >= 3 && summary.totalDays <= 10 ? 'أيام' : 'يوم'
                    })`
                : isEn
                ? `▬ Estimated Period Split (${summary.totalDays} days)`
                : `▬ توزيع تقديري للفترة (${summary.totalDays} ${
                    summary.totalDays >= 3 && summary.totalDays <= 10 ? 'أيام' : 'يوم'
                  })`}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            {isEn
              ? 'Monitor day-by-day performance, ROAS/CPA fluctuations, and ad fatigue signals across every creative and ad set'
              : 'متابعة الأداء يوم بيوم واكتشاف تقلبات الـ ROAS والـ CPA وإشارات إجهاد الإعلانات على مستوى كل إعلان ومجموعة'}
          </p>
        </div>

        {/* Uniform Mode Switcher */}
        <div className="flex items-center bg-[#F9FAFB] dark:bg-[#0B0F17] p-1 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] text-xs sm:text-sm self-start md:self-auto gap-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`flex-1 sm:flex-initial h-10 px-3.5 rounded-lg font-bold transition-colors cursor-pointer ${
              viewMode === 'daily'
                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
            }`}
          >
            {isEn ? `Day by Day (${days.length})` : `يوم بيوم (${days.length})`}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('ads')}
            className={`flex-1 sm:flex-initial h-10 px-3.5 rounded-lg font-bold transition-colors cursor-pointer ${
              viewMode === 'ads'
                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
            }`}
          >
            {isEn
              ? `Ad Breakdown (${adBreakdown.length})`
              : `تفصيل الإعلانات (${adBreakdown.length})`}
          </button>
        </div>
      </div>

      {/* Daily Intelligence Strip */}
      {days.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5">
            <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'Best Performing Day' : 'أفضل يوم أداءً ومبيعاً'}
            </span>
            {summary.bestDay ? (
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  ▲ {summary.bestDay.date}
                </span>
                <span className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                  {summary.bestDay.revenue.toLocaleString()} {currency} ({summary.bestDay.roas}x)
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#6B7280]">
                {isEn ? 'No data' : 'لا توجد بيانات'}
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5">
            <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'Lowest Efficiency / Highest CPA Day' : 'اليوم الأقل كفاءة / الأعلى تكلفة'}
            </span>
            {summary.worstDay ? (
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-sm font-black text-amber-600 dark:text-amber-400 font-mono">
                  ▬ {summary.worstDay.date}
                </span>
                <span className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                  {isEn
                    ? `ROAS ${summary.worstDay.roas}x • CPA ${summary.worstDay.cpa}`
                    : `عائد ${summary.worstDay.roas}x • CPA ${summary.worstDay.cpa}`}
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#6B7280]">
                {isEn ? 'No data' : 'لا توجد بيانات'}
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5">
            <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'Average Daily Pacing' : 'متوسط الوتيرة اليومية (Daily Pacing)'}
            </span>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-sm font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                {summary.avgDailySpend.toLocaleString()} {currency}/
                {isEn ? 'day' : 'يوم'}
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
                {isEn ? 'Rev' : 'دخل'} {summary.avgDailyRevenue.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5">
            <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'Trajectory & Ad Fatigue Status' : 'حالة المسار وإجهاد الإعلانات'}
            </span>
            <div className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm font-black">
              {summary.trendDirection === 'improving' && (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  {isEn ? '▲ Upward & Improving Trend' : '▲ مسار صاعد ومتحسن'}
                </span>
              )}
              {summary.trendDirection === 'declining' && (
                <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <TrendingDown className="w-4 h-4 shrink-0" />
                  {isEn ? '▼ Declining • Refresh Creatives' : '▼ تراجع يحتاج تدخل وتجديد'}
                </span>
              )}
              {summary.trendDirection === 'stable' && (
                <span className="text-[#111827] dark:text-[#F9FAFB] flex items-center gap-1">
                  <Activity className="w-4 h-4 shrink-0" />
                  {isEn ? '▬ Stable Performance' : '▬ أداء مستقر خلال الفترة'}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fatigue Alert Banner if detected */}
      {summary.fatigueAlert && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed font-medium">{summary.fatigueAlert}</p>
        </div>
      )}

      {/* Prompt notice if data is period-aggregated rather than exact daily */}
      {!summary.hasExactDailyData && days.length > 0 && (
        <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#374151] dark:text-[#D1D5DB]">
          <Sparkles className="w-4 h-4 text-[#111827] dark:text-[#F9FAFB] shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            {isEn
              ? 'Current report is aggregated by date range; export platform CSVs with "Breakdown: By Day" to unlock 100% exact daily numbers per ad.'
              : 'التقرير الحالي مجمّع على مستوى الفترة الزمنية؛ عند تصدير ملفات المنصات بتفصيل يومي (Breakdown: By Day / اليوم)، ستظهر الأرقام الفعلية لكل يوم ولكل إعلان على حدة بدقة 100%.'}
          </span>
        </div>
      )}

      {/* VIEW 1: DAY-BY-DAY EXPANDABLE TABLE & MOBILE CARDS */}
      {viewMode === 'daily' && (
        <div className="space-y-3">
          {/* Mobile Cards (md:hidden) */}
          <div className="md:hidden space-y-3">
            {visibleDays.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#6B7280] rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937]">
                {isEn
                  ? 'No daily breakdown data available.'
                  : 'لا توجد بيانات يومية متاحة للعرض.'}
              </div>
            ) : (
              visibleDays.map((day) => {
                const isExpanded = Boolean(expandedDates[day.date]);
                const isBullishRoas = day.roas >= 3.0;
                const isWatchRoas = day.roas >= 1.5 && day.roas < 3.0;
                return (
                  <div
                    key={day.date}
                    className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleDateExpand(day.date)}
                        className="inline-flex items-center gap-1.5 font-mono text-sm font-black text-[#111827] dark:text-[#F9FAFB] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#6B7280] shrink-0" />
                        )}
                        <span>{day.date}</span>
                      </button>

                      <span
                        className={`text-sm font-black tabular-nums ${
                          isBullishRoas
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isWatchRoas
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼'} {day.roas}x ROAS
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {day.platforms.map((p) => (
                        <BrandBadge
                          key={p}
                          platform={p}
                          label={shortPlatformLabels[p] || p}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                          {isEn ? 'Spend' : 'المصروف'}
                        </span>
                        <span className="font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                          {day.spend.toLocaleString()} {currency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                          {isEn ? 'Revenue' : 'المبيعات'}
                        </span>
                        <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {day.revenue.toLocaleString()} {currency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">CPA</span>
                        <span className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                          {day.cpa} {currency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                          {isEn ? 'Orders • CTR' : 'الطلبات • CTR'}
                        </span>
                        <span className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                          {day.purchases} • {day.ctr}%
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-2 pt-1 border-t border-[#E5E7EB] dark:border-[#1F2937]">
                        <p className="text-xs font-black text-[#111827] dark:text-[#F9FAFB]">
                          {isEn
                            ? `Ads on ${day.date} (${day.items.length})`
                            : `إعلانات يوم ${day.date} (${day.items.length})`}
                        </p>
                        {day.items.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] p-2.5 space-y-1 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-[#111827] dark:text-[#F9FAFB]">
                                {item.adName || item.campaignName}
                              </span>
                              <BrandBadge
                                platform={item.platform}
                                label={shortPlatformLabels[item.platform]}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                              <span>
                                {isEn ? 'Spend' : 'صرف'}: {item.spend.toLocaleString()} {currency}
                              </span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                {item.revenue.toLocaleString()} {currency} ({item.roas}x)
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (hidden md:block) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
            <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs`}>
              <thead className="bg-[#F9FAFB] dark:bg-[#0B0F17] text-[#6B7280] dark:text-[#9CA3AF] font-bold border-b border-[#E5E7EB] dark:border-[#1F2937]">
                <tr>
                  <th className="py-3 px-3">{isEn ? 'Date / Day' : 'التاريخ / اليوم'}</th>
                  <th className="py-3 px-3">{isEn ? 'Active Channels' : 'المنصات النشطة'}</th>
                  <th className="py-3 px-3">{isEn ? 'Ads' : 'الإعلانات'}</th>
                  <th className="py-3 px-3">{isEn ? 'Spend' : 'المصروف'}</th>
                  <th className="py-3 px-3">{isEn ? 'Revenue' : 'المبيعات'}</th>
                  <th className="py-3 px-3">ROAS</th>
                  <th className="py-3 px-3">CPA</th>
                  <th className="py-3 px-3">{isEn ? 'Orders' : 'الطلبات'}</th>
                  <th className="py-3 px-3">CTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] text-[#111827] dark:text-[#F9FAFB]">
                {visibleDays.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[#6B7280]">
                      {isEn
                        ? 'No daily breakdown data available.'
                        : 'لا توجد بيانات يومية متاحة للعرض.'}
                    </td>
                  </tr>
                ) : (
                  visibleDays.map((day) => {
                    const isExpanded = Boolean(expandedDates[day.date]);
                    const isBullishRoas = day.roas >= 3.0;
                    const isWatchRoas = day.roas >= 1.5 && day.roas < 3.0;
                    return (
                      <React.Fragment key={day.date}>
                        <tr className="hover:bg-[#F9FAFB] dark:hover:bg-[#0B0F17]/70 transition-colors">
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-label={
                                isEn
                                  ? `Expand ads for ${day.date}`
                                  : `عرض تفاصيل إعلانات يوم ${day.date}`
                              }
                              onClick={() => toggleDateExpand(day.date)}
                              className="inline-flex items-center gap-1.5 font-mono font-bold text-[#111827] dark:text-[#F9FAFB] hover:opacity-75 cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 text-[#111827] dark:text-[#F9FAFB]" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
                              )}
                              <span>{day.date}</span>
                            </button>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1">
                              {day.platforms.map((p) => (
                                <BrandBadge
                                  key={p}
                                  platform={p}
                                  label={shortPlatformLabels[p] || p}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-[#374151] dark:text-[#D1D5DB] font-semibold whitespace-nowrap tabular-nums">
                            {day.adsCount} {isEn ? 'ads' : 'إعلان'}
                          </td>
                          <td className="py-2.5 px-3 font-bold whitespace-nowrap tabular-nums">
                            {day.spend.toLocaleString()} {currency}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                            {day.revenue.toLocaleString()} {currency}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-black ${
                                  isBullishRoas
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isWatchRoas
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼'} {day.roas}x
                              </span>
                              {day.roasChangePercent !== null &&
                                day.roasChangePercent !== 0 && (
                                  <span
                                    className={`text-[11px] font-bold ${
                                      day.roasChangePercent > 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                  >
                                    ({day.roasChangePercent > 0 ? '+' : ''}
                                    {day.roasChangePercent}%)
                                  </span>
                                )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-semibold whitespace-nowrap tabular-nums">
                            {day.cpa} {currency}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                            {day.purchases}
                          </td>
                          <td className="py-2.5 px-3 text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap tabular-nums">
                            {day.ctr}%
                          </td>
                        </tr>

                        {/* Nested expanded ad-level rows */}
                        {isExpanded && (
                          <tr className="bg-[#F9FAFB] dark:bg-[#0B0F17]">
                            <td
                              colSpan={9}
                              className="p-3.5 border-t border-[#E5E7EB] dark:border-[#1F2937]"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                                  <span className="font-black text-[#111827] dark:text-[#F9FAFB] flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5" />
                                    {isEn
                                      ? `Ads & Ad Sets breakdown on ${day.date}${
                                          day.isEstimated ? ' (Estimated)' : ''
                                        }`
                                      : `تفاصيل الإعلانات والمجموعات في يوم ${day.date}${
                                          day.isEstimated ? ' (توزيع تقديري)' : ''
                                        }`}
                                  </span>
                                  <span className="font-bold">
                                    {day.items.length} {isEn ? 'records' : 'سجل'}
                                  </span>
                                </div>
                                <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
                                  <table
                                    className={`w-full ${
                                      isEn ? 'text-left' : 'text-right'
                                    } text-xs`}
                                  >
                                    <thead className="bg-[#F9FAFB] dark:bg-[#0B0F17] text-[#6B7280] dark:text-[#9CA3AF] font-bold">
                                      <tr>
                                        <th className="p-2.5">
                                          {isEn ? 'Ad / Campaign' : 'الإعلان / الحملة'}
                                        </th>
                                        <th className="p-2.5">
                                          {isEn ? 'Ad Set' : 'المجموعة الإعلانية'}
                                        </th>
                                        <th className="p-2.5">{isEn ? 'Channel' : 'المنصة'}</th>
                                        <th className="p-2.5">{isEn ? 'Spend' : 'المصروف'}</th>
                                        <th className="p-2.5">
                                          {isEn ? 'Revenue' : 'المبيعات'}
                                        </th>
                                        <th className="p-2.5">ROAS</th>
                                        <th className="p-2.5">CPA</th>
                                        <th className="p-2.5">{isEn ? 'Orders' : 'الطلبات'}</th>
                                        <th className="p-2.5">CTR</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] text-[#111827] dark:text-[#F9FAFB]">
                                      {day.items.map((item) => (
                                        <tr
                                          key={item.id}
                                          className="hover:bg-[#F9FAFB] dark:hover:bg-[#0B0F17]/60"
                                        >
                                          <td className="p-2.5 font-bold max-w-[220px]">
                                            <div className="truncate">
                                              {item.adName || item.campaignName}
                                            </div>
                                            {item.adName && item.campaignName && (
                                              <span className="text-[11px] text-[#6B7280] truncate block">
                                                {item.campaignName}
                                              </span>
                                            )}
                                          </td>
                                          <td className="p-2.5 text-[#6B7280] dark:text-[#9CA3AF] max-w-[160px] truncate">
                                            {item.adSetName || '—'}
                                          </td>
                                          <td className="p-2.5 whitespace-nowrap">
                                            <BrandBadge
                                              platform={item.platform}
                                              label={shortPlatformLabels[item.platform]}
                                            />
                                          </td>
                                          <td className="p-2.5 whitespace-nowrap tabular-nums">
                                            {item.spend.toLocaleString()} {currency}
                                          </td>
                                          <td className="p-2.5 text-emerald-600 dark:text-emerald-400 font-bold whitespace-nowrap tabular-nums">
                                            {item.revenue.toLocaleString()} {currency}
                                          </td>
                                          <td className="p-2.5 font-black whitespace-nowrap tabular-nums">
                                            {item.roas}x
                                          </td>
                                          <td className="p-2.5 whitespace-nowrap tabular-nums">
                                            {item.cpa} {currency}
                                          </td>
                                          <td className="p-2.5 whitespace-nowrap tabular-nums">
                                            {item.purchases}
                                          </td>
                                          <td className="p-2.5 text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap tabular-nums">
                                            {item.ctr}%
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalDayPages > 1 && (
            <div className="flex items-center justify-between text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="font-semibold">
                {isEn
                  ? `Page ${dayPage} of ${totalDayPages}`
                  : `الصفحة ${dayPage} من ${totalDayPages}`}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDayPage((p) => Math.max(1, p - 1))}
                  disabled={dayPage === 1}
                  className="h-10 px-3.5 rounded-xl font-bold border border-[#D1D5DB] dark:border-[#374151] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                >
                  {isEn ? 'Previous' : 'السابق'}
                </button>
                <button
                  type="button"
                  onClick={() => setDayPage((p) => Math.min(totalDayPages, p + 1))}
                  disabled={dayPage === totalDayPages}
                  className="h-10 px-3.5 rounded-xl font-bold border border-[#D1D5DB] dark:border-[#374151] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                >
                  {isEn ? 'Next' : 'التالي'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: AD & AD SET LEVEL BREAKDOWN */}
      {viewMode === 'ads' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-80">
                <Search
                  className={`w-4 h-4 text-[#6B7280] absolute ${
                    isEn ? 'left-3' : 'right-3'
                  } top-1/2 -translate-y-1/2 pointer-events-none`}
                />
                <input
                  type="text"
                  placeholder={
                    isEn
                      ? 'Search by ad, ad set, or campaign...'
                      : 'ابحث باسم الإعلان أو المجموعة أو الحملة...'
                  }
                  value={adSearch}
                  onChange={(e) => {
                    setAdSearch(e.target.value);
                    setAdPage(1);
                  }}
                  className={`h-10 w-full bg-white/80 dark:bg-[#1F2937]/80 backdrop-blur-md border border-[#D1D5DB]/80 dark:border-white/15 text-[#111827] dark:text-[#F9FAFB] text-xs sm:text-sm rounded-xl ${
                    isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
                  } focus:outline-none placeholder:text-[#9CA3AF]`}
                />
              </div>

              <GlassFatigueDropdown
                value={fatigueFilter}
                onChange={(next) => {
                  setFatigueFilter(next);
                  setAdPage(1);
                }}
                options={fatigueOptions}
              />
            </div>

            <span className="text-xs sm:text-sm font-semibold text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
              {isEn
                ? `Showing ${filteredAds.length} ads / ad sets`
                : `عرض ${filteredAds.length} إعلان / مجموعة`}
            </span>
          </div>

          {/* Mobile Cards for Ads (md:hidden) */}
          <div className="md:hidden space-y-3">
            {visibleAds.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#6B7280] rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937]">
                {isEn ? 'No matching ads found.' : 'لا توجد إعلانات مطابقة.'}
              </div>
            ) : (
              visibleAds.map((ad) => {
                const isBullishRoas = ad.roas >= 3.0;
                const isWatchRoas = ad.roas >= 1.5 && ad.roas < 3.0;
                return (
                  <div
                    key={ad.key}
                    className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] dark:text-[#F9FAFB] break-words">
                          {ad.adName}
                        </p>
                        <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                          {ad.campaignName}
                        </p>
                      </div>
                      <BrandBadge
                        platform={ad.platform}
                        label={shortPlatformLabels[ad.platform] || ad.platform}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-black tabular-nums ${
                          isBullishRoas
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isWatchRoas
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼'} {ad.roas}x ROAS
                      </span>
                      {getFatigueBadge(ad.fatigueSignal)}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                          {isEn ? 'Spend' : 'المصروف'}
                        </span>
                        <span className="font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                          {ad.spend.toLocaleString()} {currency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                          {isEn ? 'Revenue' : 'المبيعات'}
                        </span>
                        <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {ad.revenue.toLocaleString()} {currency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">CPA</span>
                        <span className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                          {ad.cpa} {currency}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                          {isEn ? 'Days • CTR' : 'أيام • CTR'}
                        </span>
                        <span className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                          {ad.daysActive} {isEn ? 'd' : 'ي'} • {ad.ctr}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table for Ads (hidden md:block) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
            <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs`}>
              <thead className="bg-[#F9FAFB] dark:bg-[#0B0F17] text-[#6B7280] dark:text-[#9CA3AF] font-bold border-b border-[#E5E7EB] dark:border-[#1F2937]">
                <tr>
                  <th className="py-3 px-3">{isEn ? 'Ad Name' : 'الإعلان (Ad Name)'}</th>
                  <th className="py-3 px-3">
                    {isEn ? 'Ad Set / Campaign' : 'المجموعة / الحملة'}
                  </th>
                  <th className="py-3 px-3">{isEn ? 'Channel' : 'المنصة'}</th>
                  <th className="py-3 px-3">{isEn ? 'Active Days' : 'أيام النشاط'}</th>
                  <th className="py-3 px-3">{isEn ? 'Spend' : 'المصروف'}</th>
                  <th className="py-3 px-3">{isEn ? 'Revenue' : 'المبيعات'}</th>
                  <th className="py-3 px-3">ROAS</th>
                  <th className="py-3 px-3">CPA</th>
                  <th className="py-3 px-3">CTR</th>
                  <th className="py-3 px-3 text-center">
                    {isEn ? 'Fatigue Signal' : 'إشارة الإجهاد'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] text-[#111827] dark:text-[#F9FAFB]">
                {visibleAds.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-[#6B7280]">
                      {isEn ? 'No matching ads found.' : 'لا توجد إعلانات مطابقة.'}
                    </td>
                  </tr>
                ) : (
                  visibleAds.map((ad) => {
                    const isBullishRoas = ad.roas >= 3.0;
                    const isWatchRoas = ad.roas >= 1.5 && ad.roas < 3.0;
                    return (
                      <tr
                        key={ad.key}
                        className="hover:bg-[#F9FAFB] dark:hover:bg-[#0B0F17]/70 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-bold max-w-[200px]">
                          <div className="truncate" title={ad.adName}>
                            {ad.adName}
                          </div>
                          <span className="text-[11px] text-[#6B7280] font-mono">
                            {ad.firstDate === ad.lastDate
                              ? ad.firstDate
                              : `${ad.firstDate} ↔ ${ad.lastDate}`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 max-w-[200px]">
                          <div
                            className="truncate text-[#374151] dark:text-[#D1D5DB]"
                            title={ad.campaignName}
                          >
                            {ad.campaignName}
                          </div>
                          {ad.adSetName && (
                            <span
                              className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate block"
                              title={ad.adSetName}
                            >
                              {ad.adSetName}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <BrandBadge
                            platform={ad.platform}
                            label={fullPlatformNames[ad.platform] || ad.platform}
                          />
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                          {ad.daysActive} {isEn ? 'days' : 'يوم'}
                        </td>
                        <td className="py-2.5 px-3 font-bold whitespace-nowrap tabular-nums">
                          {ad.spend.toLocaleString()} {currency}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                          {ad.revenue.toLocaleString()} {currency}
                        </td>
                        <td className="py-2.5 px-3 font-black whitespace-nowrap tabular-nums">
                          <span
                            className={
                              isBullishRoas
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isWatchRoas
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼'} {ad.roas}x
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                          {ad.cpa} {currency}
                        </td>
                        <td className="py-2.5 px-3 text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap tabular-nums">
                          {ad.ctr}%
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {getFatigueBadge(ad.fatigueSignal)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalAdPages > 1 && (
            <div className="flex items-center justify-between text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="font-semibold">
                {isEn
                  ? `Page ${adPage} of ${totalAdPages}`
                  : `الصفحة ${adPage} من ${totalAdPages}`}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAdPage((p) => Math.max(1, p - 1))}
                  disabled={adPage === 1}
                  className="h-10 px-3.5 rounded-xl font-bold border border-[#D1D5DB] dark:border-[#374151] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                >
                  {isEn ? 'Previous' : 'السابق'}
                </button>
                <button
                  type="button"
                  onClick={() => setAdPage((p) => Math.min(totalAdPages, p + 1))}
                  disabled={adPage === totalAdPages}
                  className="h-10 px-3.5 rounded-xl font-bold border border-[#D1D5DB] dark:border-[#374151] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
                >
                  {isEn ? 'Next' : 'التالي'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

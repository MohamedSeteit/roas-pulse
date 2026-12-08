import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { CampaignData, DailyBreakdownItem } from '../types/campaign';
import { Activity, ChevronDown, Calendar, Layers, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface PerformanceChartsProps {
  campaigns: CampaignData[];
  dailyDays: DailyBreakdownItem[];
  hasExactDailyData: boolean;
  currency: string;
}

type ChartModeValue = 'timeline' | 'roas_cpa' | 'matrix';
type GranularityOptionValue = 'daily' | 'campaign';

interface GlassOption<T extends string> {
  value: T;
  label: string;
}

function GlassSelectDropdown<T extends string>({
  value,
  onChange,
  options,
  icon: Icon,
  ariaLabel,
}: {
  value: T;
  onChange: (next: T) => void;
  options: GlassOption<T>[];
  icon: React.ComponentType<{ className?: string }>;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="h-10 w-full flex items-center justify-between gap-2 px-3.5 rounded-xl text-xs font-bold border border-[#D1D5DB]/80 dark:border-white/15 bg-white/80 dark:bg-[#1F2937]/80 hover:bg-white dark:hover:bg-[#1F2937] backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Icon className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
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
          className="absolute z-50 mt-1.5 w-full rounded-2xl border border-[#E5E7EB]/90 dark:border-white/15 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl shadow-2xl p-1.5 space-y-1"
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
                    : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-black/5 dark:hover:bg-white/10 font-bold'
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

export const PerformanceCharts: React.FC<PerformanceChartsProps> = ({
  campaigns,
  dailyDays,
  hasExactDailyData,
  currency,
}) => {
  const { isEn } = useLanguage();
  const [chartMode, setChartMode] = useState<ChartModeValue>('timeline');
  const [granularity, setGranularity] = useState<'auto' | GranularityOptionValue>('auto');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const effectiveGranularity: GranularityOptionValue = useMemo(() => {
    if (granularity === 'daily') return 'daily';
    if (granularity === 'campaign') return 'campaign';
    return hasExactDailyData ? 'daily' : 'campaign';
  }, [granularity, hasExactDailyData]);

  const chartModeOptions: GlassOption<ChartModeValue>[] = useMemo(
    () => [
      {
        value: 'timeline',
        label: isEn ? '📊 Spend vs Sales' : '📊 المصروف مقابل المبيعات',
      },
      {
        value: 'roas_cpa',
        label: isEn ? '📈 ROAS Trend' : '📈 مسار العائد على الإنفاق (ROAS)',
      },
      {
        value: 'matrix',
        label: isEn ? '⚡ Efficiency Matrix' : '⚡ مصفوفة الكفاءة (الرابحة والمتعثرة)',
      },
    ],
    [isEn]
  );

  const granularityOptions: GlassOption<GranularityOptionValue>[] = useMemo(
    () => [
      {
        value: 'daily',
        label: isEn ? '📅 Day-by-Day View' : '📅 عرض يوم بيوم',
      },
      {
        value: 'campaign',
        label: isEn ? '🎯 By Campaign View' : '🎯 عرض حسب الحملة',
      },
    ],
    [isEn]
  );

  const timelineData = useMemo(() => {
    if (effectiveGranularity === 'daily' && dailyDays.length > 0) {
      return dailyDays.slice(-24).map((d) => ({
        label: d.date.slice(5),
        fullLabel: isEn
          ? `Day ${d.date}${d.isEstimated ? ' (Est.)' : ''}`
          : `يوم ${d.date}${d.isEstimated ? ' (تقديري)' : ''}`,
        period: isEn ? `${d.adsCount} active ads` : `${d.adsCount} إعلان نشط`,
        spend: d.spend,
        revenue: d.revenue,
        purchases: d.purchases,
        roas: d.roas,
        cpa: d.cpa,
        addToCart: d.addToCart,
      }));
    }

    return campaigns.slice(0, 14).map((c) => {
      const periodLabel =
        c.startDate && c.endDate && c.startDate !== c.endDate
          ? `${c.startDate.slice(5)} ↔ ${c.endDate.slice(5)}`
          : c.date;
      const displayTitle = c.adName ? `${c.adName}` : c.campaignName;

      return {
        label: displayTitle.length > 14 ? displayTitle.slice(0, 12) + '…' : displayTitle,
        fullLabel: displayTitle,
        period: periodLabel,
        spend: c.spend,
        revenue: c.revenue,
        purchases: c.purchases,
        roas: c.roas,
        cpa: c.cpa,
        addToCart: c.addToCart || 0,
      };
    });
  }, [effectiveGranularity, dailyDays, campaigns, isEn]);

  const maxSpendRevenue = useMemo(
    () => Math.max(...timelineData.map((d) => Math.max(d.spend, d.revenue)), 100),
    [timelineData]
  );

  const maxRoasScale = useMemo(() => {
    const highest = Math.max(...timelineData.map((d) => d.roas), 4);
    return Math.min(Math.max(highest, 7), 150);
  }, [timelineData]);

  const inspectedItem =
    activeIndex !== null && timelineData[activeIndex]
      ? timelineData[activeIndex]
      : timelineData[timelineData.length - 1] || null;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-5 shadow-xs">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0 shadow-xs">
            <Activity className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-base sm:text-lg font-black text-[#111827] dark:text-[#F9FAFB] leading-snug">
              {isEn
                ? 'Visual Performance & Timeline'
                : 'تحليلات الأداء البصري والمسار الزمني'}
            </h3>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {isEn
                ? 'Tap any bar to inspect daily spend, sales, and ROAS'
                : 'اضغط على أي عمود لعرض تفاصيل الصرف والمبيعات والعائد بوضوح'}
            </p>
          </div>
        </div>

        {/* MOBILE VIEW: Glass Dropdowns */}
        <div className="grid grid-cols-1 gap-2 sm:hidden">
          <GlassSelectDropdown
            ariaLabel={isEn ? 'Select chart view' : 'اختر نوع التحليل'}
            value={chartMode}
            onChange={(nextMode) => setChartMode(nextMode)}
            options={chartModeOptions}
            icon={Layers}
          />

          {chartMode !== 'matrix' && (
            <GlassSelectDropdown
              ariaLabel={isEn ? 'Select grouping' : 'اختر طريقة العرض'}
              value={effectiveGranularity}
              onChange={(nextGranularity) => {
                setGranularity(nextGranularity);
                setActiveIndex(null);
              }}
              options={granularityOptions}
              icon={Calendar}
            />
          )}
        </div>

        {/* DESKTOP / TABLET VIEW: Single-Line Pill Controls */}
        <div className="hidden sm:flex sm:flex-nowrap items-center gap-2 shrink-0">
          {chartMode !== 'matrix' && (
            <div className="flex items-center bg-[#F9FAFB] dark:bg-[#0B0F17] p-1 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] text-xs shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGranularity('daily');
                  setActiveIndex(null);
                }}
                className={`h-8 px-2.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                  effectiveGranularity === 'daily'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                }`}
              >
                {isEn ? 'Day-by-Day' : 'يوم بيوم'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGranularity('campaign');
                  setActiveIndex(null);
                }}
                className={`h-8 px-2.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                  effectiveGranularity === 'campaign'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                }`}
              >
                {isEn ? 'By Campaign' : 'حسب الحملة'}
              </button>
            </div>
          )}

          <div className="flex items-center bg-[#F9FAFB] dark:bg-[#0B0F17] p-1 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] text-xs shrink-0">
            <button
              type="button"
              onClick={() => setChartMode('timeline')}
              className={`h-8 px-3 rounded-lg font-bold whitespace-nowrap transition-all cursor-pointer ${
                chartMode === 'timeline'
                  ? 'bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              {isEn ? 'Spend vs Sales' : 'المصروف مقابل المبيعات'}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('roas_cpa')}
              className={`h-8 px-3 rounded-lg font-bold whitespace-nowrap transition-all cursor-pointer ${
                chartMode === 'roas_cpa'
                  ? 'bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              {isEn ? 'ROAS Trend' : 'مسار العائد (ROAS)'}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('matrix')}
              className={`h-8 px-3 rounded-lg font-bold whitespace-nowrap transition-all cursor-pointer ${
                chartMode === 'matrix'
                  ? 'bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              {isEn ? 'Efficiency Matrix' : 'مصفوفة الكفاءة'}
            </button>
          </div>
        </div>
      </div>

      {/* Executive Readability Inspector Card */}
      {chartMode !== 'matrix' && inspectedItem && (
        <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0">
            <span className="text-sm sm:text-base font-black text-[#111827] dark:text-[#F9FAFB] truncate">
              {inspectedItem.fullLabel}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
              {inspectedItem.period}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 sm:gap-4 tabular-nums">
            <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] px-2.5 py-1.5 sm:border-0 sm:bg-transparent sm:p-0">
              <span className="block sm:inline text-[11px] sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] font-medium">
                {isEn ? 'Spend: ' : 'المصروف: '}
              </span>
              <span className="text-sm sm:text-base font-black text-[#374151] dark:text-[#D1D5DB]">
                {inspectedItem.spend.toLocaleString()} {currency}
              </span>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] px-2.5 py-1.5 sm:border-0 sm:bg-transparent sm:p-0">
              <span className="block sm:inline text-[11px] sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] font-medium">
                {isEn ? 'Sales: ' : 'المبيعات: '}
              </span>
              <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400">
                {inspectedItem.revenue.toLocaleString()} {currency}
              </span>
            </div>

            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1.5 flex flex-col sm:flex-row sm:items-center justify-center">
              <span className="sm:hidden text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                {isEn ? 'ROAS' : 'العائد'}
              </span>
              <span className="text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-300">
                ROAS: {inspectedItem.roas}x
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODE 1: Spend vs Revenue Timeline */}
      {chartMode === 'timeline' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            <div className="flex items-center gap-5">
              <span className="flex items-center gap-2 font-semibold">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#374151] dark:bg-[#9CA3AF] inline-block" />
                {isEn ? `Spend (${currency})` : `المصروف (${currency})`}
              </span>
              <span className="flex items-center gap-2 font-semibold">
                <span className="w-3.5 h-3.5 rounded-sm bg-emerald-500 inline-block" />
                {isEn ? `Sales (${currency})` : `المبيعات (${currency})`}
              </span>
            </div>
            <span className="font-semibold tabular-nums">
              {isEn ? 'Peak:' : 'القيمة القصوى:'} {maxSpendRevenue.toLocaleString()} {currency}
            </span>
          </div>

          {timelineData.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'No time-series data available' : 'لا توجد بيانات زمنية للعرض'}
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div
                className="h-64 flex items-end gap-2.5 sm:gap-3.5 pt-4 pb-2 px-2 border-b border-[#E5E7EB] dark:border-[#1F2937]"
                style={{ minWidth: timelineData.length > 7 ? `${timelineData.length * 52}px` : '100%' }}
              >
                {timelineData.map((item, idx) => {
                  const spendHeight = Math.max(8, (item.spend / maxSpendRevenue) * 100);
                  const revHeight = Math.max(8, (item.revenue / maxSpendRevenue) * 100);
                  const isSelected = activeIndex === idx;

                  return (
                    <button
                      type="button"
                      key={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => setActiveIndex(idx)}
                      className={`flex-1 min-w-[44px] flex flex-col items-center h-full justify-end rounded-xl px-1 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#111827]/[0.04] dark:bg-white/[0.06] ring-1 ring-[#111827]/20 dark:ring-white/25'
                          : 'hover:bg-[#F9FAFB] dark:hover:bg-[#0B0F17]/60'
                      }`}
                    >
                      <div className="w-full flex items-end justify-center gap-1.5 h-44">
                        <div
                          style={{ height: `${spendHeight}%` }}
                          className="w-1/2 max-w-[18px] bg-[#374151] dark:bg-[#9CA3AF] rounded-t-md transition-all"
                        />
                        <div
                          style={{ height: `${revHeight}%` }}
                          className="w-1/2 max-w-[18px] bg-emerald-500 rounded-t-md transition-all"
                        />
                      </div>
                      <span
                        className={`text-xs mt-2.5 truncate w-full text-center font-mono ${
                          isSelected
                            ? 'font-black text-[#111827] dark:text-[#F9FAFB]'
                            : 'font-semibold text-[#6B7280] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: ROAS Progression */}
      {chartMode === 'roas_cpa' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            <span>
              {isEn
                ? 'ROAS Progression (Profitability Threshold = 2.5x)'
                : 'مسار عائد الإنفاق (ROAS) — حد الربحية الآمن = 2.5x'}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              {isEn ? 'Target > 2.5x' : 'المستهدف > 2.5x'}
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="h-64 flex items-end gap-2.5 sm:gap-3.5 pt-4 pb-2 px-2 border-b border-[#E5E7EB] dark:border-[#1F2937] relative"
              style={{ minWidth: timelineData.length > 7 ? `${timelineData.length * 52}px` : '100%' }}
            >
              {timelineData.map((item, idx) => {
                const clampedRoas = Math.min(item.roas, maxRoasScale);
                const roasHeight = Math.max(10, (clampedRoas / maxRoasScale) * 100);
                const isWinner = item.roas >= 3.0;
                const isWatch = item.roas >= 1.5 && item.roas < 3.0;
                const isSelected = activeIndex === idx;

                return (
                  <button
                    type="button"
                    key={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    className={`flex-1 min-w-[44px] flex flex-col items-center h-full justify-end rounded-xl px-1 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#111827]/[0.04] dark:bg-white/[0.06] ring-1 ring-[#111827]/20 dark:ring-white/25'
                        : 'hover:bg-[#F9FAFB] dark:hover:bg-[#0B0F17]/60'
                    }`}
                  >
                    <span className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] mb-1.5 tabular-nums">
                      {item.roas}x
                    </span>
                    <div
                      style={{ height: `${roasHeight}%` }}
                      className={`w-full max-w-[26px] rounded-t-md transition-all ${
                        isWinner
                          ? 'bg-emerald-500'
                          : isWatch
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    <span
                      className={`text-xs mt-2.5 truncate w-full text-center font-mono ${
                        isSelected
                          ? 'font-black text-[#111827] dark:text-[#F9FAFB]'
                          : 'font-semibold text-[#6B7280] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: Efficiency Matrix */}
      {chartMode === 'matrix' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 p-4">
            <h4 className="text-sm font-black text-emerald-700 dark:text-emerald-400 mb-3">
              {isEn
                ? '⭐ Top Scaling Winners (ROAS ≥ 4x)'
                : '⭐ إعلانات رابحة بامتياز (ROAS ≥ 4x — جاهزة للتوسع)'}
            </h4>
            <div className="space-y-2">
              {campaigns
                .filter((c) => c.roas >= 4)
                .slice(0, 5)
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 text-sm bg-white dark:bg-[#0B0F17] border border-emerald-200/80 dark:border-[#1F2937] px-3 py-2.5 rounded-xl"
                  >
                    <span className="font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                      {c.adName || c.campaignName}
                    </span>
                    <span className="font-black text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                      {c.roas}x ROAS
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 p-4">
            <h4 className="text-sm font-black text-rose-700 dark:text-rose-400 mb-3">
              {isEn ? '🛑 High Spend / Low ROAS (< 2x)' : '🛑 أعلى صرف مع عائد منخفض (< 2x)'}
            </h4>
            <div className="space-y-2">
              {campaigns
                .filter((c) => c.roas < 2 && c.spend > 0)
                .slice(0, 5)
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 text-sm bg-white dark:bg-[#0B0F17] border border-rose-200/80 dark:border-[#1F2937] px-3 py-2.5 rounded-xl"
                  >
                    <span className="font-semibold text-rose-700 dark:text-rose-300 truncate">
                      {c.adName || c.campaignName}
                    </span>
                    <span className="font-black text-rose-700 dark:text-rose-400 shrink-0 tabular-nums">
                      {c.roas}x ({c.spend} {currency})
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import type { CampaignData, DailyBreakdownItem } from '../types/campaign';
import { Activity } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Icon3D } from './Icons3D';

interface PerformanceChartsProps {
  campaigns: CampaignData[];
  dailyDays: DailyBreakdownItem[];
  hasExactDailyData: boolean;
  currency: string;
}

export const PerformanceCharts: React.FC<PerformanceChartsProps> = ({
  campaigns,
  dailyDays,
  hasExactDailyData,
  currency,
}) => {
  const { isEn } = useLanguage();
  const [chartMode, setChartMode] = useState<'timeline' | 'roas_cpa' | 'matrix'>('timeline');
  const [granularity, setGranularity] = useState<'auto' | 'daily' | 'campaign'>('auto');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const effectiveGranularity = useMemo(() => {
    if (granularity === 'daily') return 'daily';
    if (granularity === 'campaign') return 'campaign';
    return hasExactDailyData ? 'daily' : 'campaign';
  }, [granularity, hasExactDailyData]);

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
          ? `${c.startDate.slice(5)}↔${c.endDate.slice(5)}`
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
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 sm:p-5 space-y-4 shadow-sm">
      {/* Chart Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-200 dark:border-slate-800/80 pb-3">
        <div className="flex items-center gap-3">
          <Icon3D icon={Activity} variant="indigo" size="md" />
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {isEn
              ? 'Visual Performance & Time-Series Analytics'
              : 'تحليلات الأداء البصري والمسار الزمني (Performance Analytics)'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {chartMode !== 'matrix' && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-950/70 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setGranularity('daily');
                  setActiveIndex(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  effectiveGranularity === 'daily'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  effectiveGranularity === 'campaign'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isEn ? 'By Campaign' : 'حسب الحملة'}
              </button>
            </div>
          )}

          {/* Mobile-friendly scrollable mode switcher */}
          <div className="flex items-center overflow-x-auto max-w-full bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs">
            <button
              type="button"
              onClick={() => setChartMode('timeline')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                chartMode === 'timeline'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Spend vs Revenue' : 'المصروف مقابل المبيعات'}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('roas_cpa')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                chartMode === 'roas_cpa'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isEn ? 'ROAS Trend' : 'مسار العائد (ROAS)'}
            </button>
            <button
              type="button"
              onClick={() => setChartMode('matrix')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                chartMode === 'matrix'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Efficiency Matrix' : 'مصفوفة الكفاءة'}
            </button>
          </div>
        </div>
      </div>

      {/* Zero-Clipping Interactive Inspector Bar (Works seamlessly on Touch & Hover) */}
      {chartMode !== 'matrix' && inspectedItem && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950/75 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-xs">
              {inspectedItem.fullLabel}
            </span>
            <span className="text-[11px] text-slate-500 font-mono">{inspectedItem.period}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-semibold tabular-nums">
            <span className="text-indigo-600 dark:text-indigo-400">
              {isEn ? 'Spend:' : 'المصروف:'} {inspectedItem.spend.toLocaleString()} {currency}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {isEn ? 'Sales:' : 'المبيعات:'} {inspectedItem.revenue.toLocaleString()} {currency}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
              ROAS: {inspectedItem.roas}x
            </span>
          </div>
        </div>
      )}

      {/* MODE 1: Spend vs Revenue Timeline */}
      {chartMode === 'timeline' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-gradient-to-t from-indigo-600 to-indigo-400 inline-block" />
                {isEn ? `Spend (${currency})` : `المصروف (${currency})`}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-gradient-to-t from-emerald-600 to-emerald-400 inline-block" />
                {isEn ? `Revenue (${currency})` : `المبيعات (${currency})`}
              </span>
            </div>
            <span className="tabular-nums">
              {isEn ? 'Peak:' : 'القيمة القصوى:'} {maxSpendRevenue.toLocaleString()} {currency}
            </span>
          </div>

          {timelineData.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {isEn ? 'No time-series data available' : 'لا توجد بيانات زمنية للعرض'}
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div
                className="h-60 flex items-end gap-2 sm:gap-3 pt-4 pb-2 px-2 border-b border-slate-200 dark:border-slate-800"
                style={{ minWidth: timelineData.length > 8 ? `${timelineData.length * 44}px` : '100%' }}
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
                      className={`flex-1 min-w-[34px] flex flex-col items-center h-full justify-end rounded-lg px-0.5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-indigo-500/10 ring-1 ring-indigo-500/30' : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="w-full flex items-end justify-center gap-1 h-44">
                        <div
                          style={{ height: `${spendHeight}%` }}
                          className="w-1/2 max-w-[18px] bg-gradient-to-t from-indigo-600 to-indigo-400 rounded-t-md shadow-sm transition-all"
                        />
                        <div
                          style={{ height: `${revHeight}%` }}
                          className="w-1/2 max-w-[18px] bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-md shadow-sm transition-all"
                        />
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 truncate w-full text-center font-mono">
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
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              {isEn
                ? 'ROAS Progression (Profitability Threshold = 2.5x)'
                : 'مقارنة عائد الإنفاق الإعلاني (ROAS) — حد الربحية الآمن = 2.5x'}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {isEn ? 'Target > 2.5x' : 'المستهدف > 2.5x'}
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="h-60 flex items-end gap-2 sm:gap-3 pt-4 pb-2 px-2 border-b border-slate-200 dark:border-slate-800 relative"
              style={{ minWidth: timelineData.length > 8 ? `${timelineData.length * 44}px` : '100%' }}
            >
              {timelineData.map((item, idx) => {
                const clampedRoas = Math.min(item.roas, maxRoasScale);
                const roasHeight = Math.max(10, (clampedRoas / maxRoasScale) * 100);
                const isWinner = item.roas >= 4;
                const isGood = item.roas >= 2.5 && item.roas < 4;
                const isSelected = activeIndex === idx;

                return (
                  <button
                    type="button"
                    key={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    className={`flex-1 min-w-[34px] flex flex-col items-center h-full justify-end rounded-lg px-0.5 cursor-pointer ${
                      isSelected ? 'bg-indigo-500/10 ring-1 ring-indigo-500/30' : ''
                    }`}
                  >
                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 mb-1 tabular-nums">
                      {item.roas}x
                    </span>
                    <div
                      style={{ height: `${roasHeight}%` }}
                      className={`w-full max-w-[26px] rounded-t-md shadow-sm transition-all ${
                        isWinner
                          ? 'bg-gradient-to-t from-emerald-600 to-teal-400'
                          : isGood
                          ? 'bg-gradient-to-t from-indigo-600 to-violet-400'
                          : 'bg-gradient-to-t from-rose-600 to-amber-500'
                      }`}
                    />
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 truncate w-full text-center font-mono">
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 p-3.5">
            <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2">
              {isEn ? '⭐ Top Scaling Winners (ROAS ≥ 4x)' : '⭐ إعلانات رابحة بامتياز (ROAS ≥ 4x — جاهزة للتوسع)'}
            </h4>
            <div className="space-y-1.5">
              {campaigns
                .filter((c) => c.roas >= 4)
                .slice(0, 5)
                .map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900/70 border border-emerald-200/70 dark:border-slate-800 px-2.5 py-1.5 rounded-lg">
                    <span className="truncate">{c.adName || c.campaignName}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">{c.roas}x ROAS</span>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 p-3.5">
            <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 mb-2">
              {isEn ? '🛑 High Spend / Low ROAS (< 2x)' : '🛑 أعلى صرف مع عائد منخفض (< 2x)'}
            </h4>
            <div className="space-y-1.5">
              {campaigns
                .filter((c) => c.roas < 2 && c.spend > 0)
                .slice(0, 5)
                .map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900/70 border border-rose-200/70 dark:border-slate-800 px-2.5 py-1.5 rounded-lg">
                    <span className="truncate text-rose-700 dark:text-rose-300">{c.adName || c.campaignName}</span>
                    <span className="font-bold text-rose-700 dark:text-rose-400 shrink-0 tabular-nums">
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

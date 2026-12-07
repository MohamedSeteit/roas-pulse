import React from 'react';
import {
  DollarSign,
  TrendingUp,
  Percent,
  ShoppingBag,
  Eye,
  Wallet,
  Target,
} from 'lucide-react';
import { AggregatedMetrics } from '../types/campaign';
import { useLanguage } from '../context/LanguageContext';

interface ExecutiveSummaryProps {
  metrics: AggregatedMetrics;
  currency: string;
  targetCpa?: number;
}

type MarketSignal = 'bullish' | 'watch' | 'bearish';

function getSignalStyles(signal: MarketSignal) {
  if (signal === 'bullish') {
    return {
      cardBorder: 'border-emerald-500/35 hover:border-emerald-500/70',
      topBar: 'bg-emerald-500',
      valueText: 'text-emerald-600 dark:text-emerald-400',
      badge:
        'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      iconBox:
        'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
      gaugeFill: 'bg-emerald-500',
      arrow: '▲',
    };
  }
  if (signal === 'watch') {
    return {
      cardBorder: 'border-amber-500/35 hover:border-amber-500/70',
      topBar: 'bg-amber-500',
      valueText: 'text-amber-600 dark:text-amber-400',
      badge:
        'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      iconBox:
        'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
      gaugeFill: 'bg-amber-500',
      arrow: '▬',
    };
  }
  return {
    cardBorder: 'border-rose-500/40 hover:border-rose-500/75',
    topBar: 'bg-rose-500',
    valueText: 'text-rose-600 dark:text-rose-400',
    badge:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    iconBox:
      'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
    gaugeFill: 'bg-rose-500',
    arrow: '▼',
  };
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  metrics,
  currency,
  targetCpa = 60,
}) => {
  const { isEn } = useLanguage();

  // 1. Spend Ticker Signal (Evaluates capital efficiency)
  const spendSignal: MarketSignal =
    metrics.roas >= 2.5 ? 'bullish' : metrics.roas >= 1.5 ? 'watch' : 'bearish';
  const spendStyle = getSignalStyles(spendSignal);
  const spendEfficiencyRatio =
    metrics.totalRevenue > 0
      ? Math.min(100, Math.round((metrics.totalSpend / metrics.totalRevenue) * 100))
      : 100;

  // 2. Sales & Net Profit Ticker Signal
  const profitMargin =
    metrics.totalRevenue > 0
      ? Math.round((metrics.netProfitEstimate / metrics.totalRevenue) * 100)
      : 0;
  const salesSignal: MarketSignal =
    metrics.netProfitEstimate > 0 && profitMargin >= 40
      ? 'bullish'
      : metrics.netProfitEstimate > 0
      ? 'watch'
      : 'bearish';
  const salesStyle = getSignalStyles(salesSignal);

  // 3. ROAS Ticker Signal
  const roasSignal: MarketSignal =
    metrics.roas >= 3.0 ? 'bullish' : metrics.roas >= 1.5 ? 'watch' : 'bearish';
  const roasStyle = getSignalStyles(roasSignal);
  const roasGaugePercent = Math.min(100, Math.round((metrics.roas / 5) * 100));

  // 4. CPA Ticker Signal
  const cpaDiffPercent =
    targetCpa > 0 && metrics.cpa > 0
      ? Math.round(((metrics.cpa - targetCpa) / targetCpa) * 100)
      : 0;
  const cpaSignal: MarketSignal =
    metrics.cpa > 0 && metrics.cpa <= targetCpa * 0.85
      ? 'bullish'
      : metrics.cpa > 0 && metrics.cpa <= targetCpa
      ? 'watch'
      : 'bearish';
  const cpaStyle = getSignalStyles(cpaSignal);
  const cpaGaugePercent =
    targetCpa > 0 ? Math.min(100, Math.round((metrics.cpa / (targetCpa * 1.4)) * 100)) : 50;

  // Secondary ticker signals
  const ctrSignal: MarketSignal =
    metrics.ctr >= 1.5 ? 'bullish' : metrics.ctr >= 0.8 ? 'watch' : 'bearish';
  const ctrStyle = getSignalStyles(ctrSignal);

  const cartSignal: MarketSignal =
    metrics.cartConversionRate >= 25
      ? 'bullish'
      : metrics.cartConversionRate >= 12
      ? 'watch'
      : 'bearish';
  const cartStyle = getSignalStyles(cartSignal);

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-black text-[#111827] dark:text-[#F9FAFB] flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </span>
          <span>
            {isEn
              ? 'Executive Market Ticker & Strategic KPIs'
              : 'مؤشرات الأداء المالي الحية (Executive KPIs)'}
          </span>
        </h2>

        <span className="h-7 inline-flex items-center text-xs font-bold px-3 rounded-xl bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] tabular-nums">
          {isEn
            ? `${metrics.campaignCount} Active Campaigns`
            : `إجمالي ${metrics.campaignCount} حملة إعلانية`}
        </span>
      </div>

      {/* Primary 4 Interactive Financial Ticker Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Ad Spend */}
        <div
          className={`group relative overflow-hidden rounded-2xl border bg-white dark:bg-[#111827] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${spendStyle.cardBorder}`}
        >
          <div className={`absolute top-0 inset-x-0 h-1 ${spendStyle.topBar}`} />
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'Total Ad Spend' : 'المصروف الإعلاني (Spend)'}
            </span>
            <span
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${spendStyle.iconBox}`}
            >
              <DollarSign className="w-4 h-4" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-2xl font-black tracking-tight ${spendStyle.valueText}`}>
              {metrics.totalSpend.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {currency}
            </span>
          </div>

          <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            {isEn
              ? `Ad Cost Share: ${spendEfficiencyRatio}% of Revenue`
              : `نسبة الصرف للمبيعات: ${spendEfficiencyRatio}%`}
          </p>

          <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${spendStyle.badge}`}
            >
              <span>{spendStyle.arrow}</span>
              <span>
                {spendSignal === 'bullish'
                  ? isEn
                    ? 'High-Yield Spend'
                    : 'صرف استثماري رابح'
                  : spendSignal === 'watch'
                  ? isEn
                    ? 'Moderate Burn'
                    : 'تحت المراقبة'
                  : isEn
                  ? 'High Burn Risk'
                  : 'استنزاف ميزانية'}
              </span>
            </span>

            <div className="w-16 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${spendStyle.gaugeFill}`}
                style={{ width: `${Math.max(12, 100 - spendEfficiencyRatio)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 2. Total Sales & Net Profit */}
        <div
          className={`group relative overflow-hidden rounded-2xl border bg-white dark:bg-[#111827] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${salesStyle.cardBorder}`}
        >
          <div className={`absolute top-0 inset-x-0 h-1 ${salesStyle.topBar}`} />
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'Total Sales & Revenue' : 'المبيعات والإيرادات (Sales)'}
            </span>
            <span
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${salesStyle.iconBox}`}
            >
              <Wallet className="w-4 h-4" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-2xl font-black tracking-tight ${salesStyle.valueText}`}>
              {metrics.totalRevenue.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {currency}
            </span>
          </div>

          <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            {isEn
              ? `Net Surplus: ${metrics.netProfitEstimate.toLocaleString()} ${currency}`
              : `صافي تقريبي: ${metrics.netProfitEstimate.toLocaleString()} ${currency}`}
          </p>

          <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border tabular-nums ${salesStyle.badge}`}
            >
              <span>{salesStyle.arrow}</span>
              <span>
                {metrics.netProfitEstimate >= 0
                  ? isEn
                    ? `+${profitMargin}% Net Margin`
                    : `فائض ربحي +${profitMargin}%`
                  : isEn
                  ? 'Net Deficit'
                  : 'عجز مالي'}
              </span>
            </span>

            <div className="w-16 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${salesStyle.gaugeFill}`}
                style={{ width: `${Math.max(10, Math.min(100, profitMargin))}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3. Overall ROAS */}
        <div
          className={`group relative overflow-hidden rounded-2xl border bg-white dark:bg-[#111827] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${roasStyle.cardBorder}`}
        >
          <div className={`absolute top-0 inset-x-0 h-1 ${roasStyle.topBar}`} />
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'Return on Ad Spend (ROAS)' : 'العائد على الإنفاق (ROAS)'}
            </span>
            <span
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${roasStyle.iconBox}`}
            >
              <Percent className="w-4 h-4" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-2xl font-black tracking-tight ${roasStyle.valueText}`}>
              {metrics.roas}x
            </span>
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              ROAS
            </span>
          </div>

          <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            {isEn
              ? `1 ${currency} spent → ${metrics.roas} ${currency} back`
              : `كل 1 ${currency} مصروف = ${metrics.roas} ${currency} مبيعات`}
          </p>

          <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${roasStyle.badge}`}
            >
              <span>{roasStyle.arrow}</span>
              <span>
                {roasSignal === 'bullish'
                  ? isEn
                    ? 'Strong Growth (> 3.0x)'
                    : 'صعود قوي (> 3.0x)'
                  : roasSignal === 'watch'
                  ? isEn
                    ? 'Moderate (1.5x–3.0x)'
                    : 'مقبول يحتاج تحسين'
                  : isEn
                  ? 'Loss Zone (< 1.5x)'
                  : 'منطقة خطر (< 1.5x)'}
              </span>
            </span>

            <div className="w-16 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${roasStyle.gaugeFill}`}
                style={{ width: `${Math.max(10, roasGaugePercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 4. Cost Per Acquisition (CPA) */}
        <div
          className={`group relative overflow-hidden rounded-2xl border bg-white dark:bg-[#111827] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${cpaStyle.cardBorder}`}
        >
          <div className={`absolute top-0 inset-x-0 h-1 ${cpaStyle.topBar}`} />
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'Cost Per Acquisition (CPA)' : 'ثمن البيعة / تكلفة الشراء (CPA)'}
            </span>
            <span
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${cpaStyle.iconBox}`}
            >
              <Target className="w-4 h-4" />
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className={`text-2xl font-black tracking-tight ${cpaStyle.valueText}`}>
              {metrics.cpa}
            </span>
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#9CA3AF]">
              {currency}
            </span>
          </div>

          <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            {isEn
              ? `Target Cap: ${targetCpa} ${currency}`
              : `السقف المستهدف: ${targetCpa} ${currency}`}
          </p>

          <div className="mt-3 pt-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border tabular-nums ${cpaStyle.badge}`}
            >
              <span>{cpaStyle.arrow}</span>
              <span>
                {cpaSignal === 'bullish'
                  ? isEn
                    ? `${Math.abs(cpaDiffPercent)}% Under Cap`
                    : `ممتاز (${cpaDiffPercent}%)`
                  : cpaSignal === 'watch'
                  ? isEn
                    ? 'Near Target Cap'
                    : 'قريب من السقف'
                  : isEn
                  ? `+${cpaDiffPercent}% Over Cap`
                  : `تجاوز السقف +${cpaDiffPercent}%`}
              </span>
            </span>

            <div className="w-16 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${cpaStyle.gaugeFill}`}
                style={{ width: `${Math.max(12, cpaGaugePercent)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Secondary 4 Operational Metrics Row */}
      <div
        className={`grid grid-cols-1 ${
          metrics.totalAddToCart > 0 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
        } gap-4`}
      >
        {/* 5. Impressions & CPM */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-3.5 flex items-center justify-between gap-3 hover:border-[#D1D5DB] dark:hover:border-[#374151] transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#374151] flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-semibold truncate">
                {isEn ? 'Impressions' : 'الانتشار والظهور'}
              </p>
              <p className="text-base font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                {metrics.totalImpressions.toLocaleString()}
              </p>
            </div>
          </div>
          <div className={`${isEn ? 'text-right' : 'text-left'} text-xs shrink-0`}>
            <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'CPM:' : 'تكلفة الألف:'}
            </span>
            <p className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
              {metrics.cpm} {currency}
            </p>
          </div>
        </div>

        {/* 6. Orders & AOV */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-3.5 flex items-center justify-between gap-3 hover:border-[#D1D5DB] dark:hover:border-[#374151] transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-semibold truncate">
                {isEn ? 'Completed Orders' : 'المشتريات والطلبات'}
              </p>
              <p className="text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {metrics.totalPurchases.toLocaleString()} {isEn ? 'Orders' : 'طلب'}
              </p>
            </div>
          </div>
          <div className={`${isEn ? 'text-right' : 'text-left'} text-xs shrink-0`}>
            <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'AOV:' : 'متوسط السلة:'}
            </span>
            <p className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
              {metrics.aov} {currency}
            </p>
          </div>
        </div>

        {/* 7. Add to Cart */}
        {metrics.totalAddToCart > 0 && (
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-3.5 flex items-center justify-between gap-3 hover:border-[#D1D5DB] dark:hover:border-[#374151] transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${cartStyle.iconBox}`}>
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-semibold truncate">
                  {isEn ? 'Add to Cart' : 'الإضافة للسلة'}
                </p>
                <p className="text-base font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                  {metrics.totalAddToCart.toLocaleString()}
                </p>
              </div>
            </div>
            <div className={`${isEn ? 'text-right' : 'text-left'} text-xs shrink-0`}>
              <span className={`font-bold tabular-nums ${cartStyle.valueText}`}>
                {cartStyle.arrow} {metrics.cartConversionRate}%
              </span>
              <p className="text-[10px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                {isEn ? 'Cart→Buy' : 'تحويل للشراء'}
              </p>
            </div>
          </div>
        )}

        {/* 8. CTR & CPC */}
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-3.5 flex items-center justify-between gap-3 hover:border-[#D1D5DB] dark:hover:border-[#374151] transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${ctrStyle.iconBox}`}>
              <Percent className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-semibold truncate">
                {isEn ? 'Click Rate (CTR)' : 'نسبة النقر (CTR)'}
              </p>
              <p className={`text-base font-black tabular-nums ${ctrStyle.valueText}`}>
                {ctrStyle.arrow} {metrics.ctr}%
              </p>
            </div>
          </div>
          <div className={`${isEn ? 'text-right' : 'text-left'} text-xs shrink-0`}>
            <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] block">
              {isEn ? 'CPC:' : 'تكلفة النقرة:'}
            </span>
            <p className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
              {metrics.cpc} {currency}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

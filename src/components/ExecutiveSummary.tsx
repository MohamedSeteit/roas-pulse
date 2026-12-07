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
import { MetricCard } from './MetricCard';
import { AggregatedMetrics } from '../types/campaign';
import { useLanguage } from '../context/LanguageContext';

interface ExecutiveSummaryProps {
  metrics: AggregatedMetrics;
  currency: string;
  targetCpa?: number;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  metrics,
  currency,
  targetCpa = 60,
}) => {
  const { isEn } = useLanguage();

  // Determine ROAS status
  let roasBadge: { text: string; variant: 'emerald' | 'indigo' | 'amber' | 'rose' } = {
    text: isEn ? 'Excellent (> 4.0x)' : 'ممتاز جداً (> 4.0x)',
    variant: 'emerald',
  };
  if (metrics.roas < 1.5) {
    roasBadge = {
      text: isEn ? 'Loss / Bleeding (< 1.5x)' : 'خسارة / مهدور (< 1.5x)',
      variant: 'rose',
    };
  } else if (metrics.roas < 2.5) {
    roasBadge = {
      text: isEn ? 'Fair • Needs Optimization' : 'مقبول يحتاج ترقية',
      variant: 'amber',
    };
  } else if (metrics.roas < 4.0) {
    roasBadge = {
      text: isEn ? 'Strong & Profitable' : 'أداء قوي وناجح',
      variant: 'indigo',
    };
  }

  // Determine CPA status
  const cpaDifference = metrics.cpa > 0 ? Number((metrics.cpa - targetCpa).toFixed(1)) : 0;
  const isCpaHealthy = metrics.cpa > 0 && metrics.cpa <= targetCpa;

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
          <span className="p-1.5 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25">
            <TrendingUp className="w-4 h-4" />
          </span>
          <span>
            {isEn ? 'Executive Strategic KPIs' : 'المؤشرات الاستراتيجية الرئيسية (Executive KPIs)'}
          </span>
        </h2>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 tabular-nums">
          {isEn
            ? `Total ${metrics.campaignCount} Ad Campaigns`
            : `إجمالي ${metrics.campaignCount} حملة إعلانية`}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Spend */}
        <MetricCard
          title={isEn ? 'Total Ad Spend' : 'المصروف الإعلاني (Total Spend)'}
          value={`${metrics.totalSpend.toLocaleString()} ${currency}`}
          subtitle={isEn ? 'Total budget spent across campaigns' : 'إجمالي ما تم إنفاقه على الحملات'}
          icon={DollarSign}
          colorTheme="indigo"
          badge={{ text: isEn ? 'Consumed Budget' : 'ميزانية مستهلكة', variant: 'slate' }}
        />

        {/* 2. Total Sales */}
        <MetricCard
          title={isEn ? 'Total Sales & Revenue' : 'المبيعات والإيرادات (Total Sales)'}
          value={`${metrics.totalRevenue.toLocaleString()} ${currency}`}
          subtitle={
            isEn
              ? `Est. Net Profit: ${metrics.netProfitEstimate.toLocaleString()} ${currency}`
              : `صافي تقريبي: ${metrics.netProfitEstimate.toLocaleString()} ${currency}`
          }
          icon={Wallet}
          colorTheme="emerald"
          badge={{
            text:
              metrics.netProfitEstimate >= 0
                ? isEn
                  ? 'Profitable Surplus'
                  : 'فائض ربحي'
                : isEn
                ? 'Financial Deficit'
                : 'عجز مالي',
            variant: metrics.netProfitEstimate >= 0 ? 'emerald' : 'rose',
          }}
        />

        {/* 3. Overall ROAS */}
        <MetricCard
          title={isEn ? 'Return on Ad Spend (ROAS)' : 'العائد على الإنفاق (Overall ROAS)'}
          value={`${metrics.roas}x`}
          subtitle={
            isEn
              ? `Every 1 ${currency} spent = ${metrics.roas} ${currency} revenue`
              : `لكل 1 ${currency} مصروف = ${metrics.roas} ${currency} مبيعات`
          }
          icon={Percent}
          colorTheme={metrics.roas >= 2.5 ? 'emerald' : metrics.roas >= 1.5 ? 'amber' : 'rose'}
          badge={roasBadge}
        />

        {/* 4. Cost Per Acquisition (CPA) */}
        <MetricCard
          title={isEn ? 'Cost Per Acquisition (CPA)' : 'ثمن البيعة / تكلفة الشراء (CPA)'}
          value={`${metrics.cpa} ${currency}`}
          subtitle={
            isEn
              ? `Target Benchmark: ${targetCpa} ${currency}`
              : `الهدف المرجعي: ${targetCpa} ${currency}`
          }
          icon={Target}
          colorTheme={isCpaHealthy ? 'emerald' : 'amber'}
          badge={{
            text: isCpaHealthy
              ? isEn
                ? 'Within Target Cap'
                : 'ضمن السقف المستهدف'
              : isEn
              ? `+${cpaDifference} ${currency} Above Target`
              : `فوق الهدف بـ +${cpaDifference} ${currency}`,
            variant: isCpaHealthy ? 'emerald' : 'amber',
          }}
        />
      </div>

      {/* Secondary metrics row: Impressions, Orders, Cart Adds, CTR & CPM */}
      <div
        className={`grid grid-cols-1 ${
          metrics.totalAddToCart > 0 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
        } gap-4 pt-1`}
      >
        {/* 5. Impressions */}
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-br from-white via-white to-indigo-50/40 dark:from-slate-900/90 dark:via-slate-900/70 dark:to-indigo-950/30 p-3.5 flex items-center justify-between shadow-sm hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500/15 to-blue-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                {isEn ? 'Reach & Impressions' : 'الانتشار والظهور (Impressions)'}
              </p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {metrics.totalImpressions.toLocaleString()}
              </p>
            </div>
          </div>
          <div className={`${isEn ? 'text-right' : 'text-left'} text-xs`}>
            <span className="text-slate-500 dark:text-slate-400">
              {isEn ? 'Cost / 1K (CPM):' : 'تكلفة الـ 1000 (CPM):'}
            </span>
            <p className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
              {metrics.cpm} {currency}
            </p>
          </div>
        </div>

        {/* 6. Orders & AOV */}
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-br from-white via-white to-emerald-50/40 dark:from-slate-900/90 dark:via-slate-900/70 dark:to-emerald-950/25 p-3.5 flex items-center justify-between shadow-sm hover:border-emerald-300 dark:hover:border-emerald-500/40 transition-all">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                {isEn ? 'Purchases & Orders' : 'عدد المشتريات والطلبات'}
              </p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {metrics.totalPurchases.toLocaleString()} {isEn ? 'Orders' : 'طلب'}
              </p>
            </div>
          </div>
          <div className={`${isEn ? 'text-right' : 'text-left'} text-xs`}>
            <span className="text-slate-500 dark:text-slate-400">
              {isEn ? 'Avg. Order (AOV):' : 'متوسط السلة (AOV):'}
            </span>
            <p className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
              {metrics.aov} {currency}
            </p>
          </div>
        </div>

        {/* 7. Add to Cart */}
        {metrics.totalAddToCart > 0 && (
          <div className="rounded-xl border border-purple-200/90 dark:border-purple-500/30 bg-gradient-to-br from-purple-50/70 via-indigo-50/40 to-white dark:from-purple-950/30 dark:via-indigo-950/20 dark:to-slate-900/80 p-3.5 flex items-center justify-between shadow-sm hover:border-purple-400/60 transition-all">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-purple-700 dark:text-purple-300 font-semibold">
                  {isEn ? 'Add to Cart' : 'الإضافة للسلة (Add to Cart)'}
                </p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {metrics.totalAddToCart.toLocaleString()}
                </p>
              </div>
            </div>
            <div className={`${isEn ? 'text-right' : 'text-left'} text-xs`}>
              <span className="text-slate-600 dark:text-slate-400">
                {isEn ? 'Cost/Cart: ' : 'تكلفة السلة: '}
              </span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {metrics.costPerAddToCart} {currency}
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {isEn
                  ? `${metrics.cartConversionRate}% cart-to-buy`
                  : `تحويل ${metrics.cartConversionRate}% للشراء`}
              </p>
            </div>
          </div>
        )}

        {/* 8. CTR & CPC */}
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-br from-white via-white to-violet-50/40 dark:from-slate-900/90 dark:via-slate-900/70 dark:to-violet-950/25 p-3.5 flex items-center justify-between shadow-sm hover:border-violet-300 dark:hover:border-violet-500/40 transition-all">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500/15 to-purple-500/15 text-violet-600 dark:text-violet-400 border border-violet-500/20">
              <Percent className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                {isEn ? 'Click-Through Rate (CTR)' : 'نسبة النقر للظهور (CTR)'}
              </p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {metrics.ctr}%
              </p>
            </div>
          </div>
          <div className={`${isEn ? 'text-right' : 'text-left'} text-xs`}>
            <span className="text-slate-500 dark:text-slate-400">
              {isEn ? 'Cost / Click (CPC):' : 'تكلفة النقرة (CPC):'}
            </span>
            <p className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
              {metrics.cpc} {currency}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useMemo, useEffect } from 'react';
import {
  Zap,
  OctagonAlert,
  RefreshCw,
  Rocket,
  SlidersHorizontal,
  Filter,
  ArrowLeftRight,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ShoppingCart,
  MousePointerClick,
  Eye,
  CreditCard,
} from 'lucide-react';
import type {
  AdBreakdownItem,
  PlatformMetrics,
  AggregatedMetrics,
  AdPlatform,
} from '../types/campaign';
import { PLATFORM_NAMES_AR, PLATFORM_NAMES_EN } from '../utils/adMetrics';
import { useLanguage } from '../context/LanguageContext';

interface DecisionActionCenterProps {
  adBreakdown: AdBreakdownItem[];
  platforms: PlatformMetrics[];
  overallMetrics: AggregatedMetrics;
  currency: string;
  targetCpa?: number;
  targetRoas?: number;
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

function MiniPlatformTag({ platform, label }: { platform: AdPlatform; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] shrink-0">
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

export const DecisionActionCenter: React.FC<DecisionActionCenterProps> = ({
  adBreakdown,
  platforms,
  overallMetrics,
  currency,
  targetCpa = 60,
  targetRoas = 3.0,
}) => {
  const { isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'actions' | 'simulator' | 'funnel'>('actions');

  const shortLabel = isEn ? SHORT_PLATFORM_LABEL_EN : SHORT_PLATFORM_LABEL_AR;
  const fullPlatformName = isEn ? PLATFORM_NAMES_EN : PLATFORM_NAMES_AR;

  // 1. Categorize Ads into Stop / Refresh Creative / Scale Up
  const actionBuckets = useMemo(() => {
    const stopAds: AdBreakdownItem[] = [];
    const refreshAds: AdBreakdownItem[] = [];
    const scaleAds: AdBreakdownItem[] = [];

    for (const ad of adBreakdown) {
      if (ad.spend <= 0) continue;

      const isZeroSalesWithSpend =
        ad.purchases === 0 && ad.spend >= Math.max(40, targetCpa * 0.8);
      const isLowRoas = ad.roas < 1.5 && ad.spend >= 50;
      const isDoubleCpa = ad.purchases > 0 && ad.cpa > targetCpa * 1.8 && ad.roas < 2.0;

      if (isZeroSalesWithSpend || isLowRoas || isDoubleCpa) {
        stopAds.push(ad);
      } else if (ad.fatigueSignal === 'fatigued' || ad.fatigueSignal === 'watch') {
        refreshAds.push(ad);
      } else if (
        ad.roas >= Math.max(3.5, targetRoas) &&
        ad.purchases >= 2 &&
        (ad.cpa <= targetCpa * 1.15 || ad.roas >= 5.0)
      ) {
        scaleAds.push(ad);
      }
    }

    const totalWastedSpend = stopAds.reduce((sum, a) => sum + a.spend, 0);
    const totalScaleRevenue = scaleAds.reduce((sum, a) => sum + a.revenue, 0);

    return {
      stopAds: stopAds.sort((a, b) => b.spend - a.spend),
      refreshAds: refreshAds.sort((a, b) => b.spend - a.spend),
      scaleAds: scaleAds.sort((a, b) => b.roas - a.roas),
      totalWastedSpend: Number(totalWastedSpend.toFixed(2)),
      totalScaleRevenue: Number(totalScaleRevenue.toFixed(2)),
    };
  }, [adBreakdown, targetCpa, targetRoas]);

  // 2. What-If Budget Reallocation Simulator
  const sortedPlatformsByRoas = useMemo(
    () => [...platforms].filter((p) => p.totalSpend > 0).sort((a, b) => b.roas - a.roas),
    [platforms]
  );

  const defaultSourcePlatform = useMemo<AdPlatform>(() => {
    if (sortedPlatformsByRoas.length >= 2) {
      return sortedPlatformsByRoas[sortedPlatformsByRoas.length - 1].platform;
    }
    return sortedPlatformsByRoas[0]?.platform || 'meta';
  }, [sortedPlatformsByRoas]);

  const defaultTargetPlatform = useMemo<AdPlatform>(() => {
    return sortedPlatformsByRoas[0]?.platform || 'snapchat';
  }, [sortedPlatformsByRoas]);

  const [sourcePlatform, setSourcePlatform] = useState<AdPlatform>(defaultSourcePlatform);
  const [targetPlatform, setTargetPlatform] = useState<AdPlatform>(defaultTargetPlatform);

  useEffect(() => {
    setSourcePlatform(defaultSourcePlatform);
    setTargetPlatform(defaultTargetPlatform);
  }, [defaultSourcePlatform, defaultTargetPlatform]);

  const maxShiftableBudget = useMemo(() => {
    const src = platforms.find((p) => p.platform === sourcePlatform);
    const base = src ? src.totalSpend : overallMetrics.totalSpend * 0.3;
    return Math.max(100, Math.round(base));
  }, [platforms, sourcePlatform, overallMetrics.totalSpend]);

  const [shiftAmount, setShiftAmount] = useState<number>(0);

  useEffect(() => {
    const suggested =
      actionBuckets.totalWastedSpend > 0
        ? Math.min(maxShiftableBudget, Math.round(actionBuckets.totalWastedSpend))
        : Math.round(maxShiftableBudget * 0.35);
    setShiftAmount(suggested);
  }, [maxShiftableBudget, actionBuckets.totalWastedSpend]);

  const simulationResult = useMemo(() => {
    const srcMetrics = platforms.find((p) => p.platform === sourcePlatform);
    const tgtMetrics = platforms.find((p) => p.platform === targetPlatform);

    const srcRoas = srcMetrics?.roas ?? 1.2;
    const rawTgtRoas = tgtMetrics?.roas ?? Math.max(4.0, overallMetrics.roas * 1.25);
    const conservativeTgtRoas = Number((rawTgtRoas * 0.85).toFixed(2));

    const lostRevenueFromSource = shiftAmount * srcRoas;
    const gainedRevenueFromTarget = shiftAmount * conservativeTgtRoas;
    const netRevenueGain = Number(
      (gainedRevenueFromTarget - lostRevenueFromSource).toFixed(2)
    );

    const projectedTotalRevenue = Number(
      (overallMetrics.totalRevenue + netRevenueGain).toFixed(2)
    );
    const projectedRoas =
      overallMetrics.totalSpend > 0
        ? Number((projectedTotalRevenue / overallMetrics.totalSpend).toFixed(2))
        : overallMetrics.roas;

    const aov = overallMetrics.aov > 0 ? overallMetrics.aov : 250;
    const extraOrdersEstimate = Math.max(0, Math.round(netRevenueGain / aov));

    return {
      srcRoas,
      rawTgtRoas,
      conservativeTgtRoas,
      netRevenueGain,
      projectedTotalRevenue,
      projectedRoas,
      extraOrdersEstimate,
    };
  }, [platforms, sourcePlatform, targetPlatform, shiftAmount, overallMetrics]);

  // 3. Funnel Leak Finder Diagnostics per Platform
  const funnelDiagnostics = useMemo(() => {
    return platforms.map((p) => {
      const ctr = p.ctr;
      const clickToCartRate =
        p.clicks > 0 && p.totalAddToCart > 0
          ? Number(((p.totalAddToCart / p.clicks) * 100).toFixed(1))
          : 0;
      const cartToPurchaseRate =
        p.totalAddToCart > 0
          ? Number(((p.totalPurchases / p.totalAddToCart) * 100).toFixed(1))
          : 0;
      const clickToPurchaseRate =
        p.clicks > 0 ? Number(((p.totalPurchases / p.clicks) * 100).toFixed(2)) : 0;

      let leakStage: 'creative' | 'landing' | 'checkout' | 'healthy' = 'healthy';
      let diagnosisTitle = isEn
        ? 'Healthy & Balanced Funnel'
        : 'مسار تحويل متوازن وصحي';
      let diagnosisAdvice = isEn
        ? 'Conversion rates from impression to purchase are consistent. Maintain offer stability and scale gradually.'
        : 'النسب من الظهور حتى إتمام الطلب متناسقة. حافظ على استقرار العرض وجرّب زيادة الميزانية تدريجياً.';

      if (ctr < 0.85 && p.totalImpressions > 1000) {
        leakStage = 'creative';
        diagnosisTitle = isEn
          ? 'Top-of-Funnel Leak (Low CTR)'
          : 'تسريب في مرحلة الجذب (CTR منخفض)';
        diagnosisAdvice = isEn
          ? `CTR (${ctr}%) is weak relative to impressions — the issue is in the first 3 seconds hook. Refresh ad creatives before scaling spend.`
          : `نسبة النقر (${ctr}%) ضعيفة مقارنة بالظهور — المشكلة في أول 3 ثوانٍ من الفيديو أو الهوك (Hook). غيّر التصميم الإعلاني قبل زيادة الصرف.`;
      } else if (p.totalAddToCart > 15 && cartToPurchaseRate < 15) {
        leakStage = 'checkout';
        diagnosisTitle = isEn
          ? 'Checkout / Abandoned Cart Leak'
          : 'تسريب في السلة وإتمام الدفع (Abandoned Carts)';
        diagnosisAdvice = isEn
          ? `${p.totalAddToCart.toLocaleString()} added to cart, but only ${cartToPurchaseRate}% completed checkout — audit shipping fees, payment options, and launch a Retargeting campaign.`
          : `${p.totalAddToCart.toLocaleString()} عميل أضافوا للسلة لكن ${cartToPurchaseRate}% فقط أكملوا الشراء — راجع تكلفة الشحن، وسائل الدفع (تابي/تمارا/مدى)، وأطلق حملة Retargeting فوراً.`;
      } else if (p.clicks > 100 && p.totalAddToCart === 0 && clickToPurchaseRate < 0.8) {
        leakStage = 'landing';
        diagnosisTitle = isEn
          ? 'Landing Page Conversion Leak'
          : 'تسريب في صفحة الهبوط (Landing Page)';
        diagnosisAdvice = isEn
          ? `Users click the ad (${p.clicks.toLocaleString()} clicks) without adding to cart — verify page speed, price clarity, and ad-to-page message match.`
          : `الزوار يضغطون على الإعلان (${p.clicks.toLocaleString()} نقرة) لكن لا يضيفون للسلة — تأكد من سرعة الموقع، وضوح السعر والعرض، وتطابق وعد الإعلان مع الصفحة.`;
      }

      return {
        ...p,
        clickToCartRate,
        cartToPurchaseRate,
        clickToPurchaseRate,
        leakStage,
        diagnosisTitle,
        diagnosisAdvice,
      };
    });
  }, [platforms, isEn]);

  if (adBreakdown.length === 0) return null;

  return (
    <section
      aria-label={isEn ? 'AI Decision & Growth Center' : 'مركز القرارات الذكي ومحاكي الميزانية'}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-5 shadow-xs"
    >
      {/* Clean Centered/Balanced Header */}
      <div className="flex flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:text-start gap-3 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </span>
            <h3 className="text-base sm:text-lg font-black text-[#111827] dark:text-[#F9FAFB]">
              {isEn
                ? 'Decision & Growth Center'
                : 'مركز القرارات الذكي ومساعد النمو'}
            </h3>
            <span className="h-6 inline-flex items-center text-xs px-2.5 rounded-lg font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB] dark:border-[#374151]">
              {isEn ? 'Live Data Actions' : 'توصيات مبنية على أرقامك الفعلية'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] max-w-2xl">
            {isEn
              ? 'Turn raw metrics into instant decisions: pause bleeding ads, simulate budget shifts, and pinpoint funnel leaks'
              : 'حوّل الأرقام إلى خطوات تنفيذية: أوقف الإعلانات النازفة، حاكِ نقل الميزانية لزيادة الأرباح، واكتشف أين يضيع العملاء في مسار الشراء'}
          </p>
        </div>
      </div>

      {/* Symmetrical Full-Width 3-Tool Navigation Bar (Uniform h-11 Buttons) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#F9FAFB] dark:bg-[#0B0F17] p-1.5 rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] text-xs sm:text-sm">
        <button
          type="button"
          onClick={() => setActiveTab('actions')}
          className={`h-11 inline-flex items-center justify-center gap-2 px-3 rounded-xl font-bold transition-colors cursor-pointer ${
            activeTab === 'actions'
              ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
              : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
          }`}
        >
          <OctagonAlert className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Bleeding & Fatigue' : 'كاشف النزيف والقرارات'}</span>
          {actionBuckets.stopAds.length > 0 && (
            <span
              className={`px-2 py-0.5 rounded-md text-xs font-black tabular-nums ${
                activeTab === 'actions'
                  ? 'bg-rose-500 text-white'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              {actionBuckets.stopAds.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className={`h-11 inline-flex items-center justify-center gap-2 px-3 rounded-xl font-bold transition-colors cursor-pointer ${
            activeTab === 'simulator'
              ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
              : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'What-If Simulator' : 'محاكي الميزانية (What-If)'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('funnel')}
          className={`h-11 inline-flex items-center justify-center gap-2 px-3 rounded-xl font-bold transition-colors cursor-pointer ${
            activeTab === 'funnel'
              ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
              : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
          }`}
        >
          <Filter className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Funnel Leak Finder' : 'تشخيص مسار التحويل'}</span>
        </button>
      </div>

      {/* =====================================================================
          TOOL 1: BLEEDING ADS & FATIGUE ACTION CENTER
      ===================================================================== */}
      {activeTab === 'actions' && (
        <div className="space-y-4">
          {/* 3 Symmetrical Stock-Ticker Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Stop Bleeding (Red ▼) */}
            <div className="rounded-2xl border border-rose-500/35 bg-rose-500/5 dark:bg-rose-950/20 p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                  <span>▼</span>
                  <span>
                    {isEn
                      ? 'Bleeding Ads (Pause Now)'
                      : 'إعلانات تستنزف الميزانية (أوقفها فوراً)'}
                  </span>
                </span>
                <p className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                  {actionBuckets.stopAds.length} {isEn ? 'Ads' : 'إعلان'}
                </p>
              </div>
              <div className={isEn ? 'text-right' : 'text-left'}>
                <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
                  {isEn ? 'Direct Savings:' : 'وفر مباشر متوقع:'}
                </span>
                <span className="text-sm font-black text-rose-600 dark:text-rose-400 tabular-nums">
                  {actionBuckets.totalWastedSpend.toLocaleString()} {currency}
                </span>
              </div>
            </div>

            {/* Refresh Creative (Orange ▬) */}
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 dark:bg-amber-950/20 p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                  <span>▬</span>
                  <span>
                    {isEn
                      ? 'Fatigued Ads (Refresh)'
                      : 'إعلانات بها إجهاد (جدّد الفيديو/التصميم)'}
                  </span>
                </span>
                <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                  {actionBuckets.refreshAds.length} {isEn ? 'Ads' : 'إعلان'}
                </p>
              </div>
              <div className={isEn ? 'text-right' : 'text-left'}>
                <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
                  {isEn ? 'Status:' : 'الإجراء المطلوب:'}
                </span>
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                  {isEn ? 'New Hooks' : 'تغيير الهوك'}
                </span>
              </div>
            </div>

            {/* Scale Up (Green ▲) */}
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/5 dark:bg-emerald-950/20 p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <span>▲</span>
                  <span>
                    {isEn
                      ? 'Winning Ads (Scale Up)'
                      : 'إعلانات نجوم جاهزة للتوسع (Scale Up)'}
                  </span>
                </span>
                <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                  {actionBuckets.scaleAds.length} {isEn ? 'Ads' : 'إعلان'}
                </p>
              </div>
              <div className={isEn ? 'text-right' : 'text-left'}>
                <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
                  {isEn ? 'Generated Sales:' : 'مبيعاتها المحققة:'}
                </span>
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {actionBuckets.totalScaleRevenue.toLocaleString()} {currency}
                </span>
              </div>
            </div>
          </div>

          {/* 3 Detailed Ad Action Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Column 1: STOP */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#1F2937] pb-2.5">
                <span className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <OctagonAlert className="w-4 h-4" />
                  {isEn ? '1. Stop Bleeding Immediately' : '1. أوقف فوراً (Stop Bleeding)'}
                </span>
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  ROAS &lt; 1.5x
                </span>
              </div>

              {actionBuckets.stopAds.length === 0 ? (
                <div className="py-6 text-center text-xs sm:text-sm text-[#6B7280] space-y-1">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                  <p>
                    {isEn
                      ? 'Great! No bleeding ads detected.'
                      : 'ممتاز! لا توجد إعلانات نازفة حالياً.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                  {actionBuckets.stopAds.slice(0, 6).map((ad) => (
                    <div
                      key={ad.key}
                      className="rounded-xl bg-white dark:bg-[#111827] border border-rose-500/25 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] line-clamp-1"
                          title={ad.adName}
                        >
                          {ad.adName}
                        </p>
                        <MiniPlatformTag
                          platform={ad.platform}
                          label={shortLabel[ad.platform]}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums">
                        <span className="text-rose-600 dark:text-rose-400 font-bold">
                          ▼ {isEn ? 'Spend' : 'صرف'}: {ad.spend.toLocaleString()} {currency}
                        </span>
                        <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                          {isEn ? 'Sales' : 'مبيعات'}: {ad.revenue.toLocaleString()} ({ad.roas}x)
                        </span>
                      </div>
                      <p className="text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">
                        {ad.purchases === 0
                          ? isEn
                            ? `Spent ${ad.spend.toLocaleString()} ${currency} with 0 purchases.`
                            : `استهلك ${ad.spend.toLocaleString()} ${currency} بدون أي عملية شراء.`
                          : isEn
                          ? `CPA (${ad.cpa} ${currency}) is way above target (${targetCpa} ${currency}).`
                          : `تكلفة البيعة (${ad.cpa} ${currency}) مرتفعة جداً مقارنة بالهدف (${targetCpa} ${currency}).`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Column 2: REFRESH CREATIVE */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#1F2937] pb-2.5">
                <span className="text-xs sm:text-sm font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4" />
                  {isEn ? '2. Refresh Creative (Fatigue)' : '2. جدّد التصميم (Ad Fatigue)'}
                </span>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  {isEn ? 'CTR Drop' : 'تراجع التفاعل'}
                </span>
              </div>

              {actionBuckets.refreshAds.length === 0 ? (
                <div className="py-6 text-center text-xs sm:text-sm text-[#6B7280] space-y-1">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                  <p>
                    {isEn
                      ? 'Creatives are stable with no severe fatigue.'
                      : 'التصاميم الإعلانية مستقرة ولا تظهر إجهاداً حاداً.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                  {actionBuckets.refreshAds.slice(0, 6).map((ad) => (
                    <div
                      key={ad.key}
                      className="rounded-xl bg-white dark:bg-[#111827] border border-amber-500/25 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] line-clamp-1"
                          title={ad.adName}
                        >
                          {ad.adName}
                        </p>
                        <MiniPlatformTag
                          platform={ad.platform}
                          label={shortLabel[ad.platform]}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums">
                        <span className="text-[#374151] dark:text-[#D1D5DB] font-semibold">
                          ROAS: {ad.roas}x • CTR: {ad.ctr}%
                        </span>
                        <span className="text-amber-600 dark:text-amber-400 font-bold">
                          ▬ CPA: {ad.cpa} {currency}
                        </span>
                      </div>
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-medium leading-relaxed">
                        {isEn
                          ? `Audience saturation after ${ad.daysActive} days — test 2-3 new video hooks.`
                          : `الجمهور تشبّع من الإعلان خلال ${ad.daysActive} يوم — أضف 2-3 هوكات جديدة.`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Column 3: SCALE UP */}
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#1F2937] pb-2.5">
                <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Rocket className="w-4 h-4" />
                  {isEn ? '3. Scale Winning Ads' : '3. ضاعف الميزانية (Scale Up)'}
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {isEn ? 'High ROAS' : 'إعلانات رابحة'}
                </span>
              </div>

              {actionBuckets.scaleAds.length === 0 ? (
                <div className="py-6 text-center text-xs sm:text-sm text-[#6B7280] space-y-1">
                  <AlertTriangle className="w-5 h-5 text-amber-500 mx-auto" />
                  <p>
                    {isEn
                      ? 'No ads crossed the safe scaling threshold yet.'
                      : 'لا يوجد إعلان تخطى سقف التوسع الآمن بعد.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                  {actionBuckets.scaleAds.slice(0, 6).map((ad) => (
                    <div
                      key={ad.key}
                      className="rounded-xl bg-white dark:bg-[#111827] border border-emerald-500/25 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] line-clamp-1"
                          title={ad.adName}
                        >
                          {ad.adName}
                        </p>
                        <MiniPlatformTag
                          platform={ad.platform}
                          label={shortLabel[ad.platform]}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums">
                        <span className="text-emerald-600 dark:text-emerald-400 font-black">
                          ▲ ROAS: {ad.roas}x ({ad.purchases} {isEn ? 'orders' : 'طلب'})
                        </span>
                        <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                          CPA: {ad.cpa} {currency}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium leading-relaxed">
                        {isEn
                          ? 'Increase ad set budget by +20% every 48h to keep algorithm stable.'
                          : 'ارفع ميزانية المجموعة بنسبة +20% كل 48 ساعة للحفاظ على ثبات العائد.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TOOL 2: WHAT-IF BUDGET REALLOCATION SIMULATOR
      ===================================================================== */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] flex items-center gap-1.5">
                <ArrowLeftRight className="w-4 h-4 text-[#374151] dark:text-[#D1D5DB]" />
                {isEn
                  ? 'Simulate Budget Shift Between Channels'
                  : 'اختر مسار نقل الميزانية بين المنصات'}
              </span>
              <span className="text-xs text-[#6B7280]">
                {isEn
                  ? 'Auto -15% scaling buffer'
                  : 'معامل تحفظ تلقائي (-15% عند التوسع)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#374151] dark:text-[#D1D5DB] mb-1.5">
                  {isEn
                    ? 'Pull budget from (Lower ROAS):'
                    : 'اسحب ميزانية من (الأقل كفاءة):'}
                </label>
                <select
                  value={sourcePlatform}
                  onChange={(e) => setSourcePlatform(e.target.value as AdPlatform)}
                  className="h-10 w-full rounded-xl border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] px-3 focus:outline-none"
                >
                  {sortedPlatformsByRoas.map((p) => (
                    <option key={p.platform} value={p.platform}>
                      {fullPlatformName[p.platform]} — ROAS {p.roas}x
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#374151] dark:text-[#D1D5DB] mb-1.5">
                  {isEn
                    ? 'Reallocate into (Winner Channel):'
                    : 'وضخّها في (المنصة الرابحة):'}
                </label>
                <select
                  value={targetPlatform}
                  onChange={(e) => setTargetPlatform(e.target.value as AdPlatform)}
                  className="h-10 w-full rounded-xl border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] px-3 focus:outline-none"
                >
                  {sortedPlatformsByRoas.map((p) => (
                    <option key={p.platform} value={p.platform}>
                      {fullPlatformName[p.platform]} — ROAS {p.roas}x
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-bold text-[#374151] dark:text-[#D1D5DB]">
                  {isEn ? 'Simulated Budget Shift:' : 'المبلغ المنقول للتجربة:'}
                </span>
                <span className="text-base font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                  {shiftAmount.toLocaleString()} {currency}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxShiftableBudget}
                step={Math.max(10, Math.round(maxShiftableBudget / 50))}
                value={shiftAmount}
                onChange={(e) => setShiftAmount(Number(e.target.value))}
                className="w-full h-2 accent-[#111827] dark:accent-[#F9FAFB] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-[#6B7280] tabular-nums">
                <span>0 {currency}</span>
                <span>
                  {isEn ? 'Max Available:' : 'الحد الأقصى المتاح:'}{' '}
                  {maxShiftableBudget.toLocaleString()} {currency}
                </span>
              </div>
            </div>
          </div>

          {/* Live Projected Impact Card */}
          <div className="lg:col-span-5 rounded-2xl border border-emerald-500/35 bg-emerald-500/5 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-700 dark:text-emerald-300">
              <Sparkles className="w-4 h-4" />
              <span>
                {isEn
                  ? 'Projected Impact on Same Total Spend'
                  : 'النتيجة المتوقعة على نفس إجمالي الصرف'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-white dark:bg-[#111827] p-3 border border-[#E5E7EB] dark:border-[#1F2937]">
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] block">
                  {isEn ? 'Projected Revenue Gain' : 'زيادة المبيعات المتوقعة'}
                </span>
                <span
                  className={`text-base font-black tabular-nums mt-0.5 block ${
                    simulationResult.netRevenueGain >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {simulationResult.netRevenueGain >= 0 ? '▲ +' : '▼ '}
                  {simulationResult.netRevenueGain.toLocaleString()} {currency}
                </span>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#111827] p-3 border border-[#E5E7EB] dark:border-[#1F2937]">
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] block">
                  {isEn ? 'New Blended ROAS' : 'العائد العام الجديد (ROAS)'}
                </span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5 block">
                  ▲ {simulationResult.projectedRoas}x{' '}
                  <span className="text-xs font-semibold text-[#6B7280]">
                    ({isEn ? 'vs' : 'بدلاً من'} {overallMetrics.roas}x)
                  </span>
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
              {isEn ? (
                <>
                  Shifting{' '}
                  <strong>
                    {shiftAmount.toLocaleString()} {currency}
                  </strong>{' '}
                  from <strong>{shortLabel[sourcePlatform]}</strong> ({simulationResult.srcRoas}x)
                  to <strong>{shortLabel[targetPlatform]}</strong> (conservative{' '}
                  {simulationResult.conservativeTgtRoas}x) lifts total sales to{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {simulationResult.projectedTotalRevenue.toLocaleString()} {currency}
                  </strong>{' '}
                  (~{simulationResult.extraOrdersEstimate} extra orders) with zero extra ad
                  spend!
                </>
              ) : (
                <>
                  نقل{' '}
                  <strong>
                    {shiftAmount.toLocaleString()} {currency}
                  </strong>{' '}
                  من <strong>{shortLabel[sourcePlatform]}</strong> ({simulationResult.srcRoas}x)
                  إلى <strong>{shortLabel[targetPlatform]}</strong> (بمتوسط تحفظي{' '}
                  {simulationResult.conservativeTgtRoas}x) يرفع مبيعاتك الكلية إلى{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {simulationResult.projectedTotalRevenue.toLocaleString()} {currency}
                  </strong>{' '}
                  (~{simulationResult.extraOrdersEstimate} طلب إضافي) دون زيادة ريال واحد في
                  ميزانيتك!
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* =====================================================================
          TOOL 3: FUNNEL LEAK FINDER
      ===================================================================== */}
      {activeTab === 'funnel' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {funnelDiagnostics.map((item) => (
            <div
              key={item.platform}
              className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0B0F17] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MiniPlatformTag
                    platform={item.platform}
                    label={fullPlatformName[item.platform]}
                  />
                  <span
                    className={`text-xs font-black tabular-nums ${
                      item.roas >= 3
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : item.roas >= 1.5
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    ROAS: {item.roas}x
                  </span>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    item.leakStage === 'healthy'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  }`}
                >
                  {item.diagnosisTitle}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                  <Eye className="w-4 h-4 text-[#6B7280] mx-auto mb-1" />
                  <span className="text-xs text-[#6B7280] block">
                    {isEn ? 'Impressions' : 'الظهور'}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                    {item.totalImpressions.toLocaleString()}
                  </span>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                  <MousePointerClick className="w-4 h-4 text-[#374151] dark:text-[#D1D5DB] mx-auto mb-1" />
                  <span className="text-xs text-[#6B7280] block">
                    {isEn ? 'Clicks' : 'النقرات'} ({item.ctr}%)
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                    {item.totalClicks.toLocaleString()}
                  </span>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                  <ShoppingCart className="w-4 h-4 text-amber-500 mx-auto mb-1" />
                  <span className="text-xs text-[#6B7280] block">
                    {isEn ? 'Cart' : 'السلة'}{' '}
                    {item.clickToCartRate > 0 ? `(${item.clickToCartRate}%)` : ''}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                    {item.totalAddToCart.toLocaleString()}
                  </span>
                </div>

                <div className="rounded-xl bg-white dark:bg-[#111827] p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                  <CreditCard className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
                  <span className="text-xs text-[#6B7280] block">
                    {isEn ? 'Orders' : 'الشراء'}{' '}
                    {item.cartToPurchaseRate > 0 ? `(${item.cartToPurchaseRate}%)` : ''}
                  </span>
                  <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {item.totalPurchases.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] p-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#374151] dark:text-[#D1D5DB]">
                <TrendingUp className="w-4 h-4 text-[#111827] dark:text-[#F9FAFB] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{item.diagnosisAdvice}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

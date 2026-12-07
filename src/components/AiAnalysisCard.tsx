import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  ArrowRightLeft,
  Lightbulb,
  CheckCircle2,
  TrendingUp,
  Award,
  CalendarDays,
} from 'lucide-react';
import { AIAnalysisResult, CampaignData, AdPlatform } from '../types/campaign';
import { PLATFORM_NAMES_AR, PLATFORM_NAMES_EN } from '../utils/adMetrics';
import { useLanguage } from '../context/LanguageContext';

interface AiAnalysisCardProps {
  analysis: AIAnalysisResult | null;
  isLoading: boolean;
  onRunAnalysis: () => void;
  campaigns: CampaignData[];
  currency: string;
  historicalMonthsCount?: number;
  clientName?: string;
}

function BrandDot({ rawPlatform }: { rawPlatform: string }) {
  const key = rawPlatform.toLowerCase().trim();
  if (key.includes('snap')) {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#FFFC00] border border-black/25 shrink-0" />;
  }
  if (key.includes('tiktok') || key.includes('تيك')) {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#111827] border border-[#25F4EE] shrink-0" />;
  }
  if (key.includes('meta') || key.includes('facebook') || key.includes('instagram') || key.includes('ميتا')) {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#0668E1] shrink-0" />;
  }
  if (key.includes('google') || key.includes('جوجل')) {
    return <span className="w-2.5 h-2.5 rounded-xs bg-[#4285F4] shrink-0" />;
  }
  return <span className="w-2.5 h-2.5 rounded-xs bg-[#6B7280] shrink-0" />;
}

export const AiAnalysisCard: React.FC<AiAnalysisCardProps> = ({
  analysis,
  isLoading,
  onRunAnalysis,
  campaigns,
  currency,
  historicalMonthsCount = 0,
  clientName,
}) => {
  const { isEn, lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<'summary' | 'daily' | 'platforms' | 'cpa' | 'budget' | 'actions'>('summary');
  const [copied, setCopied] = useState(false);
  const prevLangRef = useRef(lang);

  // Automatically re-run AI analysis if language switches while a report is already displayed
  useEffect(() => {
    if (prevLangRef.current !== lang) {
      prevLangRef.current = lang;
      if (analysis && !isLoading && campaigns.length > 0) {
        onRunAnalysis();
      }
    }
  }, [lang, analysis, isLoading, campaigns.length, onRunAnalysis]);

  const formatPlatformLabel = (rawPlatform: string) => {
    const key = rawPlatform.toLowerCase().trim() as AdPlatform;
    const nameMap = isEn ? PLATFORM_NAMES_EN : PLATFORM_NAMES_AR;
    return nameMap[key] || rawPlatform;
  };

  const handleCopy = () => {
    if (!analysis) return;
    const text = isEn
      ? `=== AI Campaign Performance Report ===\n
Generated At: ${analysis.generatedAt}
Executive Summary:
${analysis.executiveSummary}

Period Assessment:
${analysis.periodAssessment}

CPA Analysis:
- Status: ${analysis.cpaAnalysis.status}
- Comment: ${analysis.cpaAnalysis.comment}
- Highest CPA Campaign: ${analysis.cpaAnalysis.highestCpaCampaign}
- Lowest CPA Campaign: ${analysis.cpaAnalysis.lowestCpaCampaign}
- Estimated Waste: ${analysis.cpaAnalysis.wasteEstimate} ${currency}

Top Actionable Recommendations:
${analysis.actionableRecommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}
`
      : `=== تقرير تحليل أداء الحملات الإعلانية بواسطة الذكاء الاصطناعي ===\n
تاريخ التحليل: ${analysis.generatedAt}
التعليق التنفيذي:
${analysis.executiveSummary}

تقييم الفترة:
${analysis.periodAssessment}

تحليل ثمن البيعة (CPA):
- الحالة: ${analysis.cpaAnalysis.status}
- التعليق: ${analysis.cpaAnalysis.comment}
- أعلى حملة تكلفة: ${analysis.cpaAnalysis.highestCpaCampaign}
- أقل حملة تكلفة: ${analysis.cpaAnalysis.lowestCpaCampaign}
- الهدر المقدر: ${analysis.cpaAnalysis.wasteEstimate} ${currency}

أبرز التوصيات العملية:
${analysis.actionableRecommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}
`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const getPlatformStatusBadge = (status: string) => {
    switch (status) {
      case 'winner':
        return (
          <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            {isEn ? '▲ Top Winner' : '▲ منصة رابحة بامتياز'}
          </span>
        );
      case 'promising':
        return (
          <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
            {isEn ? '▲ Strong & Promising' : '▲ أداء إيجابي واعد'}
          </span>
        );
      case 'needs_optimization':
        return (
          <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
            {isEn ? '▬ Needs Optimization' : '▬ تحتاج تحسين الاستهداف'}
          </span>
        );
      case 'underperforming':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
            {isEn ? '▼ High CPA / Bleeding' : '▼ هدر وتكلفة مرتفعة'}
          </span>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-5 shadow-xs relative overflow-hidden transition-colors">
      {/* Header of AI section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-[#111827] dark:text-[#F9FAFB]">
                {isEn
                  ? 'AI Campaign Intelligence & Consultant'
                  : 'تقرير واستشارات الذكاء الاصطناعي (AI Campaign Intelligence)'}
              </h2>
              <span className="h-6 inline-flex items-center text-[11px] px-2.5 rounded-lg font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB] dark:border-[#374151]">
                {analysis?.aiModelLabel || 'Gemini 2.5 Flash'}
              </span>
              {historicalMonthsCount > 0 && (
                <span className="h-6 inline-flex items-center text-[11px] px-2.5 rounded-lg font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  {isEn
                    ? `▲ Learning from ${historicalMonthsCount} prior months ${clientName ? `(${clientName})` : ''}`
                    : `▲ يتعلم من ${historicalMonthsCount} أشهر سابقة ${clientName ? `(${clientName})` : ''}`}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn
                ? 'Deep analysis of ROAS, CPA, daily pacing, ad creatives, and month-over-month client learning'
                : 'تحليل عميق للعائد على الإنفاق (ROAS)، وثمن البيعة (CPA)، والتفصيل اليومي والإعلانات، والتعلم من بيانات العميل المخزنة شهر بعد شهر'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {analysis && (
            <button
              type="button"
              onClick={handleCopy}
              className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-[#F9FAFB] dark:bg-[#0B0F17] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer"
              title={isEn ? 'Copy Report Summary' : 'نسخ ملخص التقرير'}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {isEn ? 'Copied' : 'تم النسخ'}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF]" />
                  <span>{isEn ? 'Copy Report' : 'نسخ التقرير'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={isLoading || campaigns.length === 0}
            className={`h-10 inline-flex items-center gap-2 px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              isLoading || campaigns.length === 0
                ? 'bg-[#E5E7EB] dark:bg-[#1F2937] text-[#9CA3AF] cursor-not-allowed'
                : 'bg-[#111827] hover:bg-[#1F2937] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] dark:text-[#111827] shadow-xs'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>
              {analysis
                ? isEn
                  ? 'Re-run AI Analysis'
                  : 'إعادة تحليل الأداء'
                : isEn
                ? 'Run AI Campaign Analysis'
                : 'بدء تحليل الحملات بالذكاء الاصطناعي'}
            </span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-[#E5E7EB] dark:border-[#1F2937] border-t-[#111827] dark:border-t-[#F9FAFB] animate-spin" />
            <Sparkles className="w-5 h-5 text-[#111827] dark:text-[#F9FAFB] absolute inset-0 m-auto" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[#111827] dark:text-[#F9FAFB]">
              {isEn
                ? 'Analyzing campaign metrics with AI...'
                : 'جاري تحليل بيانات الحملات بالذكاء الاصطناعي...'}
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-md mx-auto">
              {isEn
                ? 'Auditing ROAS, calculating CPA across channels, and identifying wasted spend to generate an instant growth plan.'
                : 'نقوم بفحص معدلات الـ ROAS، وحساب ثمن البيعة لكل منصة، وتحديد الحملات المهدورة لاقتراح خطة تحسين فورية.'}
            </p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !analysis && (
        <div className="py-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-center text-[#111827] dark:text-[#F9FAFB]">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-sm font-black text-[#111827] dark:text-[#F9FAFB]">
              {isEn ? 'AI Intelligence Ready' : 'التحليل الذكي جاهز للانطلاق'}
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              {isEn
                ? 'Click "Run AI Campaign Analysis" to generate a detailed strategic report and executive commentary for the selected period.'
                : 'اضغط على زر "بدء تحليل الحملات بالذكاء الاصطناعي" للحصول على تقرير استراتيجي مفصل وتعليق تنفيذي لتحسين أداء الحملات خلال الفترة المحددة.'}
            </p>
          </div>
        </div>
      )}

      {/* Analysis Results Display */}
      {!isLoading && analysis && (
        <div className="space-y-4">
          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto bg-[#F9FAFB] dark:bg-[#0B0F17] p-1.5 rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] text-xs scrollbar-none">
            {[
              { id: 'summary', label: isEn ? 'Executive Summary' : 'التعليق التنفيذي العام', icon: Award },
              { id: 'daily', label: isEn ? 'Daily & Ad Insights' : 'تحليل يوم بيوم والإعلانات', icon: CalendarDays },
              { id: 'platforms', label: isEn ? 'Channels Breakdown' : 'تحليل المنصات الأربعة', icon: TrendingUp },
              { id: 'cpa', label: isEn ? 'CPA & Waste Audit' : 'تحليل ثمن البيعة والهدر', icon: AlertTriangle },
              { id: 'budget', label: isEn ? 'Budget Reallocation' : 'خطة إعادة توزيع الميزانية', icon: ArrowRightLeft },
              { id: 'actions', label: isEn ? 'Action Plan' : 'توصيات فورية للتحسين', icon: Lightbulb },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`h-9 flex items-center gap-1.5 px-3 rounded-xl font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                      : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#E5E7EB]/70 dark:hover:bg-[#1F2937]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: Executive Summary */}
          {activeTab === 'summary' && (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4">
                <span className="text-[11px] font-black text-[#6B7280] dark:text-[#9CA3AF] uppercase tracking-wider block mb-1.5">
                  {isEn ? 'Executive Performance Commentary' : 'التعليق التنفيذي على أداء الحملات'}
                </span>
                <p className="text-sm text-[#111827] dark:text-[#F9FAFB] leading-relaxed">
                  {analysis.executiveSummary}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0 mt-0.5">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-[#111827] dark:text-[#F9FAFB]">
                    {isEn ? 'Period & Reach Assessment' : 'تقييم الفترة والانتشار الإعلاني'}
                  </h4>
                  <p className="text-xs text-[#374151] dark:text-[#D1D5DB] mt-1 leading-relaxed">
                    {analysis.periodAssessment}
                  </p>
                </div>
              </div>

              {analysis.historicalComparison && (
                <div className="rounded-2xl bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/30 p-4 space-y-2">
                  <h4 className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                    {isEn
                      ? '▲ Historical Learning & Month-over-Month Comparison'
                      : '▲ التعلم التاريخي ومقارنة الأشهر السابقة (Client MoM Memory)'}
                  </h4>
                  <p className="text-xs text-[#111827] dark:text-[#F9FAFB] leading-relaxed">
                    {analysis.historicalComparison.trendVsPreviousMonths}
                  </p>
                  {analysis.historicalComparison.learnedPatterns?.length > 0 && (
                    <ul className={`text-xs text-[#374151] dark:text-[#D1D5DB] space-y-1 list-disc ${isEn ? 'pl-4' : 'pr-4'}`}>
                      {analysis.historicalComparison.learnedPatterns.map((pat, i) => (
                        <li key={i}>{pat}</li>
                      ))}
                    </ul>
                  )}
                  {analysis.historicalComparison.nextMonthTargets && (
                    <p className="text-[11px] text-[#374151] dark:text-[#D1D5DB] pt-2 border-t border-emerald-500/20">
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {isEn ? 'Next Month Targets: ' : 'أهداف الشهر القادم: '}
                      </strong>
                      {analysis.historicalComparison.nextMonthTargets}
                    </p>
                  )}
                </div>
              )}

              <div className={`text-[11px] text-[#6B7280] dark:text-[#9CA3AF] ${isEn ? 'text-right' : 'text-left'}`}>
                {isEn ? 'Generated automatically at: ' : 'تم إنشاء هذا التقرير تلقائياً: '}
                {analysis.generatedAt}
              </div>
            </div>
          )}

          {/* TAB 2: Day-by-Day & Ad-Level Recommendations */}
          {activeTab === 'daily' && (
            <div className="space-y-4">
              {analysis.dailyInsights && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-1.5">
                    <span className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] block">
                      {isEn ? 'Day-by-Day Trend Reading' : 'قراءة المسار اليومي (Day-by-Day Trend)'}
                    </span>
                    <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                      {analysis.dailyInsights.trendSummary}
                    </p>
                    <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 pt-1">
                      ▲ {analysis.dailyInsights.bestPerformingDays}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-1.5">
                    <span className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] block">
                      {isEn ? 'Daily Pacing Guidance' : 'توجيه الصرف اليومي (Daily Pacing)'}
                    </span>
                    <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                      {analysis.dailyInsights.dailyPacingAdvice}
                    </p>
                  </div>
                </div>
              )}

              {analysis.dailyInsights?.fatigueWarnings && analysis.dailyInsights.fatigueWarnings.length > 0 && (
                <div className="rounded-2xl bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/30 p-3.5 space-y-1.5">
                  <span className="text-xs font-black text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    {isEn ? 'Ad Fatigue & Daily Volatility Alerts:' : 'تنبيهات الإجهاد الإعلاني وتقلبات الأيام:'}
                  </span>
                  <ul className={`text-xs text-[#374151] dark:text-[#D1D5DB] space-y-1 list-disc ${isEn ? 'pl-4' : 'pr-4'}`}>
                    {analysis.dailyInsights.fatigueWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.adLevelRecommendations && analysis.adLevelRecommendations.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black text-[#111827] dark:text-[#F9FAFB]">
                    {isEn ? 'Ad-Level Decisions:' : 'قرارات فورية على مستوى كل إعلان (Ad-Level Decisions):'}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {analysis.adLevelRecommendations.map((item, idx) => {
                      const badgeMap: Record<string, { label: string; cls: string }> = {
                        scale: {
                          label: isEn ? '▲ Scale Budget' : '▲ مضاعفة الميزانية (Scale)',
                          cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
                        },
                        refresh_creative: {
                          label: isEn ? '▬ Refresh Creative' : '▬ تجديد الكرياتيف (Refresh)',
                          cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
                        },
                        pause: {
                          label: isEn ? '▼ Pause Immediately' : '▼ إيقاف فوري (Pause)',
                          cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
                        },
                        optimize: {
                          label: isEn ? '▬ Optimize Targeting' : '▬ تحسين الاستهداف (Optimize)',
                          cls: 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border-[#D1D5DB] dark:border-[#374151]',
                        },
                      };
                      const badge = badgeMap[item.action] || badgeMap.optimize;
                      return (
                        <div key={idx} className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] truncate" title={item.adName}>
                              {item.adName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0 ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] inline-flex items-center gap-1.5">
                            <BrandDot rawPlatform={item.platform} />
                            <span>{formatPlatformLabel(item.platform)}</span>
                          </span>
                          <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">{item.reason}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Platform Highlights */}
          {activeTab === 'platforms' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.platformHighlights.map((ph, idx) => {
                const name = formatPlatformLabel(ph.platform);
                const isBullish = ph.roas >= 3.0;
                const isWatch = ph.roas >= 1.5 && ph.roas < 3.0;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="font-black text-[#111827] dark:text-[#F9FAFB] text-sm inline-flex items-center gap-2">
                          <BrandDot rawPlatform={ph.platform} />
                          <span>{name}</span>
                        </span>
                        {getPlatformStatusBadge(ph.status)}
                      </div>
                      <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed mb-3">
                        {ph.comment}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[#6B7280] dark:text-[#9CA3AF]">ROAS:</span>
                        <span
                          className={`font-black ${
                            isBullish
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : isWatch
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          } ${isEn ? 'ml-1.5' : 'mr-1.5'} tabular-nums`}
                        >
                          {isBullish ? '▲' : isWatch ? '▬' : '▼'} {ph.roas}x
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6B7280] dark:text-[#9CA3AF]">CPA:</span>
                        <span className={`font-black text-[#111827] dark:text-[#F9FAFB] ${isEn ? 'ml-1.5' : 'mr-1.5'} tabular-nums`}>
                          {ph.cpa} {currency}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: CPA & Waste Analysis */}
          {activeTab === 'cpa' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-3.5">
                  <span className="text-[11px] font-bold text-[#6B7280] dark:text-[#9CA3AF]">
                    {isEn ? 'CPA Status' : 'حالة تكلفة الاكتساب (CPA)'}
                  </span>
                  <p className="text-sm font-black text-[#111827] dark:text-[#F9FAFB] mt-1">{analysis.cpaAnalysis.status}</p>
                </div>
                <div className="rounded-2xl bg-rose-500/5 dark:bg-rose-950/20 border border-rose-500/30 p-3.5">
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    {isEn ? '▼ Highest CPA Campaign (Bleeding)' : '▼ أعلى حملة تكلفة للبيعة (نزيف مالي)'}
                  </span>
                  <p className="text-xs font-black text-rose-600 dark:text-rose-400 mt-1 truncate" title={analysis.cpaAnalysis.highestCpaCampaign}>
                    {analysis.cpaAnalysis.highestCpaCampaign}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/30 p-3.5">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {isEn ? '▲ Lowest CPA Campaign (Hero)' : '▲ أقل وأفضل حملة تكلفة (بطلة التحويل)'}
                  </span>
                  <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-1 truncate" title={analysis.cpaAnalysis.lowestCpaCampaign}>
                    {analysis.cpaAnalysis.lowestCpaCampaign}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4">
                <h4 className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] mb-1">
                  {isEn ? 'CPA Performance Details' : 'تفاصيل أداء ثمن البيعة'}
                </h4>
                <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                  {analysis.cpaAnalysis.comment}
                </p>

                {analysis.cpaAnalysis.wasteEstimate > 0 && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs">
                    <span className="text-amber-700 dark:text-amber-300 font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      {isEn
                        ? 'Estimated wasted spend on below-target campaigns:'
                        : 'تقدير الميزانية المهدرة على حملات دون العائد المستهدف:'}
                    </span>
                    <span className="font-black text-rose-600 dark:text-rose-400 text-sm tabular-nums">
                      ▼ ~ {analysis.cpaAnalysis.wasteEstimate.toLocaleString()} {currency}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Budget Reallocation Plan */}
          {activeTab === 'budget' && (
            <div className="space-y-3">
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {isEn
                  ? 'Recommended budget reallocation to maximize revenue without increasing total ad spend:'
                  : 'مقترح إعادة تدوير السيولة الإعلانية لتحقيق أكبر قفزة في المبيعات دون زيادة إجمالي الصرف:'}
              </p>

              {analysis.budgetReallocationPlan.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {isEn
                    ? 'Current budget distribution across channels is well balanced.'
                    : 'توزيع الميزانية الحالي متوازن بشكل كافٍ بين المنصات.'}
                </div>
              ) : (
                analysis.budgetReallocationPlan.map((plan, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/30">
                          <BrandDot rawPlatform={plan.fromPlatform} />
                          <span>
                            {isEn
                              ? `▼ Pull from: ${formatPlatformLabel(plan.fromPlatform)}`
                              : `▼ سحب من: ${formatPlatformLabel(plan.fromPlatform)}`}
                          </span>
                        </span>
                        <ArrowRightLeft className="w-3.5 h-3.5 text-[#6B7280]" />
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30">
                          <BrandDot rawPlatform={plan.toPlatform} />
                          <span>
                            {isEn
                              ? `▲ Shift to: ${formatPlatformLabel(plan.toPlatform)}`
                              : `▲ تحويل إلى: ${formatPlatformLabel(plan.toPlatform)}`}
                          </span>
                        </span>
                      </div>
                      <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                        ▲ {plan.expectedRoasBoost}
                      </span>
                    </div>

                    <p className="text-xs text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                      {plan.rationale}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 6: Actionable Recommendations */}
          {activeTab === 'actions' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] mb-2.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  {isEn
                    ? 'Immediate Action Steps for Current Period:'
                    : 'خطوات عملية عاجلة للتحسين خلال الفترة الحالية:'}
                </h4>
                <div className="space-y-2">
                  {analysis.actionableRecommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-2xl bg-[#F9FAFB] dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#1F2937] flex items-start gap-2.5 text-xs text-[#111827] dark:text-[#F9FAFB]"
                    >
                      <span className="w-5 h-5 rounded-lg bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] font-black flex items-center justify-center shrink-0 text-[11px] tabular-nums">
                        {i + 1}
                      </span>
                      <p className="leading-relaxed">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>

              {analysis.scalingOpportunities && analysis.scalingOpportunities.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-[#111827] dark:text-[#F9FAFB] mb-2.5 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    {isEn
                      ? 'Scaling & Revenue Growth Opportunities:'
                      : 'فرص التوسع ومضاعفة المبيعات (Scaling Opportunities):'}
                  </h4>
                  <div className="space-y-2">
                    {analysis.scalingOpportunities.map((opp, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-2xl bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-[#111827] dark:text-[#F9FAFB]"
                      >
                        <span className="w-5 h-5 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-black flex items-center justify-center shrink-0 text-[11px]">
                          ▲
                        </span>
                        <p className="leading-relaxed">{opp}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

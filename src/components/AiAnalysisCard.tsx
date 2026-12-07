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
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35">
            {isEn ? 'Top Winner ⭐' : 'منصة رابحة بامتياز ⭐'}
          </span>
        );
      case 'promising':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-indigo-500/15 to-violet-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/35">
            {isEn ? 'Strong & Promising 👍' : 'أداء إيجابي واعد 👍'}
          </span>
        );
      case 'needs_optimization':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-amber-500/15 to-orange-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35">
            {isEn ? 'Needs Optimization ⚠️' : 'تحتاج تحسين الاستهداف ⚠️'}
          </span>
        );
      case 'underperforming':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-rose-500/15 to-red-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/35">
            {isEn ? 'High CPA / Bleeding 🛑' : 'هدر وتكلفة مرتفعة 🛑'}
          </span>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-indigo-200/90 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/50 dark:from-indigo-950/45 dark:via-slate-900/95 dark:to-purple-950/25 p-5 pt-6 shadow-lg dark:shadow-indigo-950/25 relative overflow-hidden transition-all">
      {/* Top Executive Gradient Accent Line */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400" />
      <div className="absolute top-0 right-1/4 w-96 h-36 bg-indigo-500/10 blur-3xl pointer-events-none rounded-full" />
      <div className="absolute bottom-0 left-10 w-72 h-36 bg-purple-500/10 blur-3xl pointer-events-none rounded-full" />

      {/* Header of AI section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 relative z-10 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 ring-1 ring-white/25 shrink-0">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 dark:text-white font-sans">
                {isEn
                  ? 'AI Campaign Intelligence & Consultant'
                  : 'تقرير واستشارات الذكاء الاصطناعي (AI Campaign Intelligence)'}
              </h2>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold bg-gradient-to-r from-purple-500/15 to-indigo-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                {analysis?.aiModelLabel || 'Gemini 2.5 Flash'}
              </span>
              {historicalMonthsCount > 0 && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full font-bold bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  {isEn
                    ? `Learning from ${historicalMonthsCount} prior months ${clientName ? `(${clientName})` : ''}`
                    : `يتعلم من ${historicalMonthsCount} أشهر سابقة ${clientName ? `(${clientName})` : ''}`}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {isEn
                ? 'Deep analysis of ROAS, CPA, daily pacing, ad creatives, and month-over-month client learning'
                : 'تحليل عميق للعائد على الإنفاق (ROAS)، وثمن البيعة (CPA)، والتفصيل اليومي والإعلانات، والتعلم من بيانات العميل المخزنة شهر بعد شهر'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {analysis && (
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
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
                  <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{isEn ? 'Copy Report' : 'نسخ التقرير'}</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={onRunAnalysis}
            disabled={isLoading || campaigns.length === 0}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg transition-all cursor-pointer ${
              isLoading || campaigns.length === 0
                ? 'bg-slate-400 dark:bg-slate-700 text-slate-100 dark:text-slate-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 hover:from-indigo-500 hover:via-violet-500 hover:to-purple-500 shadow-indigo-500/30 ring-1 ring-white/15 hover:scale-[1.02] active:scale-[0.98]'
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
            <div className="w-16 h-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
            <Sparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isEn
                ? 'Analyzing campaign metrics with AI...'
                : 'جاري تحليل بيانات الحملات بالذكاء الاصطناعي...'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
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
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500/15 to-purple-500/15 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-200">
              {isEn ? 'AI Intelligence Ready' : 'التحليل الذكي جاهز للانطلاق'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {isEn
                ? 'Click "Run AI Campaign Analysis" to generate a detailed strategic report and executive commentary for the selected period.'
                : 'اضغط على زر "بدء تحليل الحملات بالذكاء الاصطناعي" للحصول على تقرير استراتيجي مفصل وتعليق تنفيذي لتحسين أداء الحملات خلال الفترة المحددة.'}
            </p>
          </div>
        </div>
      )}

      {/* Analysis Results Display */}
      {!isLoading && analysis && (
        <div className="mt-4 space-y-4">
          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 border-b border-slate-200/80 dark:border-slate-800/80 text-xs scrollbar-none">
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
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 ring-1 ring-indigo-400/30'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: Executive Summary */}
          {activeTab === 'summary' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="rounded-xl bg-gradient-to-br from-white via-slate-50/80 to-indigo-50/40 dark:from-slate-900/90 dark:via-slate-900/80 dark:to-indigo-950/30 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block mb-1">
                  {isEn ? 'Executive Performance Commentary' : 'التعليق التنفيذي على أداء الحملات'}
                </span>
                <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-sans">
                  {analysis.executiveSummary}
                </p>
              </div>

              <div className="rounded-xl bg-gradient-to-r from-indigo-50/80 to-purple-50/60 dark:from-indigo-950/30 dark:to-purple-950/20 border border-indigo-200/80 dark:border-indigo-500/25 p-4 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-500/15 to-purple-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0 mt-0.5">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
                    {isEn ? 'Period & Reach Assessment' : 'تقييم الفترة والانتشار الإعلاني'}
                  </h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-normal">
                    {analysis.periodAssessment}
                  </p>
                </div>
              </div>

              {analysis.historicalComparison && (
                <div className="rounded-xl bg-gradient-to-r from-emerald-50/80 to-teal-50/60 dark:from-emerald-950/25 dark:to-teal-950/20 border border-emerald-200 dark:border-emerald-500/30 p-4 space-y-2">
                  <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {isEn
                      ? 'Historical Learning & Month-over-Month Comparison'
                      : 'التعلم التاريخي ومقارنة الأشهر السابقة (Client MoM Memory)'}
                  </h4>
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {analysis.historicalComparison.trendVsPreviousMonths}
                  </p>
                  {analysis.historicalComparison.learnedPatterns?.length > 0 && (
                    <ul className={`text-xs text-emerald-800 dark:text-emerald-100/90 space-y-1 list-disc ${isEn ? 'pl-4' : 'pr-4'}`}>
                      {analysis.historicalComparison.learnedPatterns.map((pat, i) => (
                        <li key={i}>{pat}</li>
                      ))}
                    </ul>
                  )}
                  {analysis.historicalComparison.nextMonthTargets && (
                    <p className="text-[11px] text-indigo-800 dark:text-indigo-200 pt-1 border-t border-emerald-200 dark:border-emerald-500/20">
                      <strong>{isEn ? 'Next Month Targets: ' : 'أهداف الشهر القادم: '}</strong>
                      {analysis.historicalComparison.nextMonthTargets}
                    </p>
                  )}
                </div>
              )}

              <div className={`text-[11px] text-slate-500 ${isEn ? 'text-right' : 'text-left'}`}>
                {isEn ? 'Generated automatically at: ' : 'تم إنشاء هذا التقرير تلقائياً: '}
                {analysis.generatedAt}
              </div>
            </div>
          )}

          {/* TAB 2: Day-by-Day & Ad-Level Recommendations */}
          {activeTab === 'daily' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {analysis.dailyInsights && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 block">
                      {isEn ? 'Day-by-Day Trend Reading' : 'قراءة المسار اليومي (Day-by-Day Trend)'}
                    </span>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      {analysis.dailyInsights.trendSummary}
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 pt-1">
                      {analysis.dailyInsights.bestPerformingDays}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                    <span className="text-xs font-bold text-purple-700 dark:text-purple-300 block">
                      {isEn ? 'Daily Pacing Guidance' : 'توجيه الصرف اليومي (Daily Pacing)'}
                    </span>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      {analysis.dailyInsights.dailyPacingAdvice}
                    </p>
                  </div>
                </div>
              )}

              {analysis.dailyInsights?.fatigueWarnings && analysis.dailyInsights.fatigueWarnings.length > 0 && (
                <div className="rounded-xl bg-gradient-to-r from-amber-50 to-orange-50/70 dark:from-amber-950/25 dark:to-orange-950/20 border border-amber-200 dark:border-amber-500/30 p-3.5 space-y-1.5">
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    {isEn ? 'Ad Fatigue & Daily Volatility Alerts:' : 'تنبيهات الإجهاد الإعلاني وتقلبات الأيام:'}
                  </span>
                  <ul className={`text-xs text-amber-900 dark:text-amber-100/90 space-y-1 list-disc ${isEn ? 'pl-4' : 'pr-4'}`}>
                    {analysis.dailyInsights.fatigueWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.adLevelRecommendations && analysis.adLevelRecommendations.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isEn ? 'Ad-Level Decisions:' : 'قرارات فورية على مستوى كل إعلان (Ad-Level Decisions):'}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {analysis.adLevelRecommendations.map((item, idx) => {
                      const badgeMap: Record<string, { label: string; cls: string }> = {
                        scale: {
                          label: isEn ? 'Scale Budget' : 'مضاعفة الميزانية (Scale)',
                          cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
                        },
                        refresh_creative: {
                          label: isEn ? 'Refresh Creative' : 'تجديد الكرياتيف (Refresh)',
                          cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
                        },
                        pause: {
                          label: isEn ? 'Pause Immediately' : 'إيقاف فوري (Pause)',
                          cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
                        },
                        optimize: {
                          label: isEn ? 'Optimize Targeting' : 'تحسين الاستهداف (Optimize)',
                          cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
                        },
                      };
                      const badge = badgeMap[item.action] || badgeMap.optimize;
                      return (
                        <div key={idx} className="rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate" title={item.adName}>
                              {item.adName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                            {formatPlatformLabel(item.platform)}
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{item.reason}</p>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-in fade-in duration-200">
              {analysis.platformHighlights.map((ph, idx) => {
                const name = formatPlatformLabel(ph.platform);
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-gradient-to-br from-white via-slate-50/90 to-indigo-50/30 dark:from-slate-900/90 dark:via-slate-900/80 dark:to-indigo-950/25 border border-slate-200 dark:border-slate-800/90 p-4 flex flex-col justify-between shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{name}</span>
                        {getPlatformStatusBadge(ph.status)}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
                        {ph.comment}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">ROAS:</span>
                        <span className={`font-black text-indigo-700 dark:text-indigo-300 ${isEn ? 'ml-1.5' : 'mr-1.5'} tabular-nums`}>
                          {ph.roas}x
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">CPA:</span>
                        <span className={`font-black text-emerald-700 dark:text-emerald-300 ${isEn ? 'ml-1.5' : 'mr-1.5'} tabular-nums`}>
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
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {isEn ? 'CPA Status' : 'حالة تكلفة الاكتساب (CPA)'}
                  </span>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1">{analysis.cpaAnalysis.status}</p>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-rose-50 to-orange-50/50 dark:from-rose-950/25 dark:to-orange-950/15 border border-rose-200 dark:border-rose-900/35 p-3.5">
                  <span className="text-xs text-rose-700 dark:text-rose-300">
                    {isEn ? 'Highest CPA Campaign (Bleeding)' : 'أعلى حملة تكلفة للبيعة (نزيف مالي)'}
                  </span>
                  <p className="text-xs font-bold text-rose-900 dark:text-rose-200 mt-1 truncate" title={analysis.cpaAnalysis.highestCpaCampaign}>
                    {analysis.cpaAnalysis.highestCpaCampaign}
                  </p>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-emerald-950/25 dark:to-teal-950/15 border border-emerald-200 dark:border-emerald-900/35 p-3.5">
                  <span className="text-xs text-emerald-700 dark:text-emerald-300">
                    {isEn ? 'Lowest CPA Campaign (Hero)' : 'أقل وأفضل حملة تكلفة (بطلة التحويل)'}
                  </span>
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 mt-1 truncate" title={analysis.cpaAnalysis.lowestCpaCampaign}>
                    {analysis.cpaAnalysis.lowestCpaCampaign}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 mb-1">
                  {isEn ? 'CPA Performance Details' : 'تفاصيل أداء ثمن البيعة'}
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {analysis.cpaAnalysis.comment}
                </p>

                {analysis.cpaAnalysis.wasteEstimate > 0 && (
                  <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50/80 dark:from-amber-500/10 dark:to-orange-500/10 border border-amber-200 dark:border-amber-500/25 flex items-center justify-between text-xs">
                    <span className="text-amber-800 dark:text-amber-300 font-medium flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      {isEn
                        ? 'Estimated wasted spend on below-target campaigns:'
                        : 'تقدير الميزانية المهدرة على حملات دون العائد المستهدف:'}
                    </span>
                    <span className="font-bold text-amber-900 dark:text-amber-200 text-sm tabular-nums">
                      ~ {analysis.cpaAnalysis.wasteEstimate.toLocaleString()} {currency}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Budget Reallocation Plan */}
          {activeTab === 'budget' && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {isEn
                  ? 'Recommended budget reallocation to maximize revenue without increasing total ad spend:'
                  : 'مقترح إعادة تدوير السيولة الإعلانية لتحقيق أكبر قفزة في المبيعات دون زيادة إجمالي الصرف:'}
              </p>

              {analysis.budgetReallocationPlan.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  {isEn
                    ? 'Current budget distribution across channels is well balanced.'
                    : 'توزيع الميزانية الحالي متوازن بشكل كافٍ بين المنصات.'}
                </div>
              ) : (
                analysis.budgetReallocationPlan.map((plan, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-gradient-to-r from-slate-50 to-indigo-50/40 dark:from-slate-900/90 dark:to-indigo-950/25 border border-indigo-200/80 dark:border-indigo-500/25 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/25">
                          {isEn
                            ? `Pull from: ${formatPlatformLabel(plan.fromPlatform)}`
                            : `سحب من: ${formatPlatformLabel(plan.fromPlatform)}`}
                        </span>
                        <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/25">
                          {isEn
                            ? `Shift to: ${formatPlatformLabel(plan.toPlatform)}`
                            : `تحويل إلى: ${formatPlatformLabel(plan.toPlatform)}`}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-500/15 px-2.5 py-0.5 rounded-full border border-indigo-500/30">
                        {plan.expectedRoasBoost}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {plan.rationale}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 6: Actionable Recommendations */}
          {activeTab === 'actions' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  {isEn
                    ? 'Immediate Action Steps for Current Period:'
                    : 'خطوات عملية عاجلة للتحسين خلال الفترة الحالية:'}
                </h4>
                <div className="space-y-2">
                  {analysis.actionableRecommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <span className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center shrink-0 text-[11px] border border-indigo-500/25">
                        {i + 1}
                      </span>
                      <p className="leading-relaxed">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>

              {analysis.scalingOpportunities && analysis.scalingOpportunities.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    {isEn
                      ? 'Scaling & Revenue Growth Opportunities:'
                      : 'فرص التوسع ومضاعفة المبيعات (Scaling Opportunities):'}
                  </h4>
                  <div className="space-y-2">
                    {analysis.scalingOpportunities.map((opp, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-gradient-to-r from-purple-50/90 to-indigo-50/60 dark:from-purple-950/25 dark:to-indigo-950/20 border border-purple-200 dark:border-purple-500/30 flex items-start gap-2.5 text-xs text-purple-900 dark:text-purple-200"
                      >
                        <span className="w-5 h-5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300 font-bold flex items-center justify-center shrink-0 text-[11px]">
                          ⭐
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

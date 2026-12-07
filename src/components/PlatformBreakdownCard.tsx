import React from 'react';
import { PlatformMetrics, AdPlatform } from '../types/campaign';
import { Layers } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface PlatformBreakdownCardProps {
  platforms: PlatformMetrics[];
  currency: string;
  selectedPlatform: AdPlatform | 'all';
  onSelectPlatform: (platform: AdPlatform | 'all') => void;
}

function PlatformAuthenticBadge({ platform }: { platform: AdPlatform }) {
  if (platform === 'snapchat') {
    return (
      <span className="w-7 h-7 rounded-xl bg-[#FFFC00] border border-black/15 flex items-center justify-center shrink-0 shadow-xs">
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#111827]" aria-hidden="true">
          <path d="M12 3c-2.9 0-5.1 2.1-5.1 5.1 0 .6.1 1.2.2 1.7-.3.2-.7.2-1 .2-.5 0-.9-.2-1.2-.2-.4 0-.7.3-.7.7 0 .5.6.9 1.4 1.2.2.1.4.2.4.4 0 .4-.7 1.8-2.6 2.5-.4.1-.6.4-.5.8.1.4.6.6 1.5.7.3.1.5.3.6.7.1.4.2.7.7.7.4 0 .9-.1 1.5-.1.7 0 1.4.1 2.2.6.8.5 1.6.9 2.6.9s1.8-.4 2.6-.9c.8-.5 1.5-.6 2.2-.6.6 0 1.1.1 1.5.1.5 0 .6-.3.7-.7.1-.4.3-.6.6-.7.9-.1 1.4-.3 1.5-.7.1-.4-.1-.7-.5-.8-1.9-.7-2.6-2.1-2.6-2.5 0-.2.2-.3.4-.4.8-.3 1.4-.7 1.4-1.2 0-.4-.3-.7-.7-.7-.3 0-.7.2-1.2.2-.3 0-.7 0-1-.2.1-.5.2-1.1.2-1.7C17.1 5.1 14.9 3 12 3z" />
        </svg>
      </span>
    );
  }

  if (platform === 'tiktok') {
    return (
      <span className="w-7 h-7 rounded-xl bg-[#111827] border border-white/15 flex items-center justify-center shrink-0 shadow-xs">
        <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
          <path
            fill="#25F4EE"
            d="M16.6 5.8A4.3 4.3 0 0 1 15.2 3h-2.8v11.4a2.4 2.4 0 1 1-1.7-2.3V9.2a5.3 5.3 0 1 0 4.5 5.2V8.7a7.1 7.1 0 0 0 4.1 1.3V7.2a4.3 4.3 0 0 1-2.7-1.4z"
          />
          <path
            fill="#FE2C55"
            d="M17.3 6.4A4.3 4.3 0 0 1 15.9 3.6h-2.8V15a2.4 2.4 0 1 1-1.7-2.3V9.8a5.3 5.3 0 1 0 4.5 5.2V9.3a7.1 7.1 0 0 0 4.1 1.3V7.8a4.3 4.3 0 0 1-2.7-1.4z"
          />
          <path
            fill="#FFFFFF"
            d="M16.9 6.1A4.3 4.3 0 0 1 15.5 3.3h-2.8v11.4a2.4 2.4 0 1 1-1.7-2.3V9.5a5.3 5.3 0 1 0 4.5 5.2V9a7.1 7.1 0 0 0 4.1 1.3V7.5a4.3 4.3 0 0 1-2.7-1.4z"
          />
        </svg>
      </span>
    );
  }

  if (platform === 'meta') {
    return (
      <span className="w-7 h-7 rounded-xl bg-[#0668E1] flex items-center justify-center shrink-0 shadow-xs">
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white" aria-hidden="true">
          <path d="M17.6 7c-1.8 0-3.2 1.2-4.6 3.2C11.6 8.2 10.2 7 8.4 7 5.5 7 3.5 9.4 3.5 12.7c0 2.9 1.7 4.8 4.1 4.8 1.6 0 2.9-.9 4.4-3.1 1.5 2.2 2.8 3.1 4.4 3.1 2.4 0 4.1-1.9 4.1-4.8C20.5 9.4 18.5 7 17.6 7zm-10 8.5c-1.3 0-2.1-1-2.1-2.8 0-2 1-3.6 2.8-3.6 1.2 0 2.3.9 3.6 2.8-1.4 2.4-2.8 3.6-4.3 3.6zm8.8 0c-1.5 0-2.9-1.2-4.3-3.6 1.3-1.9 2.4-2.8 3.6-2.8 1.8 0 2.8 1.6 2.8 3.6 0 1.8-.8 2.8-2.1 2.8z" />
        </svg>
      </span>
    );
  }

  if (platform === 'google') {
    return (
      <span className="w-7 h-7 rounded-xl bg-white border border-[#D1D5DB] flex items-center justify-center shrink-0 shadow-xs">
        <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M21.35 11.1H12v3.2h5.35c-.25 1.4-1.6 4.1-5.35 4.1-3.2 0-5.85-2.65-5.85-5.9s2.65-5.9 5.85-5.9c1.85 0 3.05.8 3.75 1.45l2.55-2.45C16.65 4.1 14.55 3.2 12 3.2 7.05 3.2 3 7.25 3 12.2s4.05 9 9 9c5.2 0 8.65-3.65 8.65-8.8 0-.6-.05-1.05-.15-1.3z"
          />
          <path
            fill="#34A853"
            d="M3.95 16.35l3.05-2.35c.8 2.2 2.9 3.75 5.4 3.75 1.85 0 3.3-.65 4.35-1.6l2.9 2.25C17.85 20.1 15.2 21.2 12 21.2c-3.7 0-6.9-2.1-8.05-4.85z"
          />
          <path
            fill="#FBBC05"
            d="M3.95 8.05l3.05 2.35c-.3.85-.45 1.75-.45 2.7s.15 1.85.45 2.7L3.95 18.15A8.93 8.93 0 0 1 3 13.1c0-1.8.35-3.5.95-5.05z"
          />
          <path
            fill="#EA4335"
            d="M12 6.6c2.05 0 3.45.9 4.25 1.65l2.6-2.55C17.1 4.1 14.8 3.2 12 3.2c-3.7 0-6.9 2.1-8.05 4.85l3.05 2.35C7.8 8.2 9.75 6.6 12 6.6z"
          />
        </svg>
      </span>
    );
  }

  return (
    <span className="w-7 h-7 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
      <Layers className="w-4 h-4" />
    </span>
  );
}

export const PlatformBreakdownCard: React.FC<PlatformBreakdownCardProps> = ({
  platforms,
  currency,
  selectedPlatform,
  onSelectPlatform,
}) => {
  const { isEn } = useLanguage();

  const platformMetaInfo: Record<
    AdPlatform,
    {
      label: string;
      accentStrip: string;
    }
  > = {
    snapchat: {
      label: isEn ? 'Snapchat' : 'سناب شات',
      accentStrip: 'bg-[#FFFC00]',
    },
    tiktok: {
      label: isEn ? 'TikTok' : 'تيك توك',
      accentStrip: 'bg-[#111827] dark:bg-[#25F4EE]',
    },
    meta: {
      label: isEn ? 'Meta (FB & IG)' : 'ميتا (FB & IG)',
      accentStrip: 'bg-[#0668E1]',
    },
    google: {
      label: isEn ? 'Google Ads' : 'إعلانات جوجل',
      accentStrip: 'bg-[#4285F4]',
    },
    other: {
      label: isEn ? 'Other Channels' : 'منصات أخرى',
      accentStrip: 'bg-[#6B7280]',
    },
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-black text-[#111827] dark:text-[#F9FAFB] flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </span>
          <span>
            {isEn
              ? 'Ad Channels Performance Breakdown'
              : 'مقارنة أداء المنصات الإعلانية (Platform Breakdown)'}
          </span>
        </h3>
        <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          {isEn
            ? 'Click any channel card to filter the entire dashboard'
            : 'اضغط على أي منصة لتصفية التقرير بالكامل عليها'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {platforms.map((p) => {
          const meta = platformMetaInfo[p.platform] || platformMetaInfo.other;
          const isSelected = selectedPlatform === p.platform;

          // Stock-market ticker color logic for ROAS & Sales efficiency
          const isBullishRoas = p.roas >= 3.0;
          const isWatchRoas = p.roas >= 1.5 && p.roas < 3.0;
          const roasColorClass = isBullishRoas
            ? 'text-emerald-600 dark:text-emerald-400'
            : isWatchRoas
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-rose-600 dark:text-rose-400';
          const roasArrow = isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼';

          const isSalesOutperformingSpend = p.revenueShare >= p.spendShare;

          return (
            <div
              key={p.platform}
              onClick={() => onSelectPlatform(isSelected ? 'all' : p.platform)}
              className={`rounded-2xl border p-4 transition-all duration-200 cursor-pointer relative overflow-hidden bg-white dark:bg-[#111827] shadow-xs hover:-translate-y-0.5 ${
                isSelected
                  ? 'ring-2 ring-[#111827] dark:ring-[#F9FAFB] border-[#111827] dark:border-[#F9FAFB] shadow-md'
                  : 'border-[#E5E7EB] dark:border-[#1F2937] hover:border-[#9CA3AF] dark:hover:border-[#4B5563] hover:shadow-md'
              }`}
            >
              {/* Authentic Platform Brand Top Accent Strip */}
              <div className={`absolute top-0 inset-x-0 h-1 ${meta.accentStrip}`} />

              {/* Header */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <PlatformAuthenticBadge platform={p.platform} />
                  <span className="font-black text-sm text-[#111827] dark:text-[#F9FAFB] truncate">
                    {meta.label}
                  </span>
                </div>
                <span className="h-6 inline-flex items-center px-2 rounded-lg text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#D1D5DB] tabular-nums shrink-0">
                  {p.campaignCount} {isEn ? 'Ads' : 'حملة'}
                </span>
              </div>

              {/* ROAS & CPA Stock-Ticker Box */}
              <div className="grid grid-cols-2 gap-2 mb-3 bg-[#F9FAFB] dark:bg-[#0B0F17] rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                <div>
                  <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
                    {isEn ? 'ROAS' : 'العائد (ROAS)'}
                  </span>
                  <span className={`text-lg font-black tabular-nums inline-flex items-center gap-1 ${roasColorClass}`}>
                    <span className="text-xs">{roasArrow}</span>
                    <span>{p.roas}x</span>
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] block">
                    {isEn ? 'CPA' : 'ثمن البيعة (CPA)'}
                  </span>
                  <span className="text-lg font-black text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                    {p.cpa}{' '}
                    <span className="text-[10px] font-bold text-[#6B7280] dark:text-[#9CA3AF]">
                      {currency}
                    </span>
                  </span>
                </div>
              </div>

              {/* Spend vs Revenue Details */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[#374151] dark:text-[#D1D5DB]">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                    {isEn ? 'Spend:' : 'المصروف:'}
                  </span>
                  <span className="font-bold tabular-nums">
                    {p.totalSpend.toLocaleString()} {currency} ({p.spendShare}%)
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#374151] dark:text-[#D1D5DB]">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                    {isEn ? 'Sales:' : 'المبيعات:'}
                  </span>
                  <span
                    className={`font-black tabular-nums ${
                      isSalesOutperformingSpend
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {p.totalRevenue.toLocaleString()} {currency} ({p.revenueShare}%)
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#374151] dark:text-[#D1D5DB]">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                    {isEn ? 'Orders:' : 'الطلبات:'}
                  </span>
                  <span className="font-bold tabular-nums">
                    {p.totalPurchases.toLocaleString()} {isEn ? 'orders' : 'طلب'}
                  </span>
                </div>
                {p.totalAddToCart > 0 && (
                  <div className="flex items-center justify-between text-[#374151] dark:text-[#D1D5DB]">
                    <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                      {isEn ? 'Add to Cart:' : 'الإضافة للسلة:'}
                    </span>
                    <span className="font-bold text-[#111827] dark:text-[#F9FAFB] tabular-nums">
                      {p.totalAddToCart.toLocaleString()} {isEn ? 'carts' : 'سلة'}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#374151] dark:text-[#D1D5DB]">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                    {isEn ? 'Impressions:' : 'الظهور:'}
                  </span>
                  <span className="font-bold tabular-nums">
                    {p.totalImpressions.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Share Comparison Visual Bars (Neutral Spend vs Ticker Green/Amber Sales) */}
              <div className="mt-3 pt-3 border-t border-[#E5E7EB] dark:border-[#1F2937] space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                  <span>
                    {isEn ? `Spend: ${p.spendShare}%` : `حصة الصرف: ${p.spendShare}%`}
                  </span>
                  <span
                    className={
                      isSalesOutperformingSpend
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    {isEn ? `Sales: ${p.revenueShare}%` : `حصة المبيعات: ${p.revenueShare}%`}
                  </span>
                </div>
                <div className="h-2 w-full bg-[#E5E7EB] dark:bg-[#1F2937] rounded-full overflow-hidden flex gap-0.5 p-0.5">
                  <div
                    className="bg-[#374151] dark:bg-[#9CA3AF] h-full rounded-full"
                    style={{ width: `${Math.min(100, p.spendShare)}%` }}
                    title={isEn ? 'Spend Share' : 'حصة الصرف'}
                  />
                  <div
                    className={`${
                      isSalesOutperformingSpend ? 'bg-emerald-500' : 'bg-amber-500'
                    } h-full rounded-full`}
                    style={{ width: `${Math.min(100, p.revenueShare)}%` }}
                    title={isEn ? 'Sales Share' : 'حصة المبيعات'}
                  />
                </div>
              </div>

              {isSelected && (
                <div className="mt-2.5 text-center">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]">
                    {isEn
                      ? '✓ Filtered to this channel'
                      : '✓ التقرير مصفّى على هذه المنصة'}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

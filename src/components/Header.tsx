import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Download,
  Printer,
  Sparkles,
  BarChart3,
  Layers,
  Calendar,
  UserCheck,
  Crown,
  Globe,
  SlidersHorizontal,
  Link2,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import type { AdPlatform, TrialStatusInfo, UserAccountPublic } from '../types/campaign';
import { useLanguage } from '../context/LanguageContext';

const LOGO_STORAGE_KEY = 'roas_pulse_brand_logo';
const DEFAULT_LOGO_PATH = '/logo.png';

const CURRENCY_OPTIONS = [
  { value: 'ر.س', label: 'ر.س (SAR)' },
  { value: '$', label: '$ (USD)' },
  { value: 'د.إ', label: 'د.إ (AED)' },
  { value: 'د.ك', label: 'د.ك (KWD)' },
  { value: 'ج.م', label: 'ج.م (EGP)' },
];

interface HeaderProps {
  onOpenUpload: () => void;
  onLoadDemo: () => void;
  onDownloadSample: () => void;
  onOpenPrintReport: () => void;
  onOpenAuthModal: (tab?: 'register' | 'login' | 'billing') => void;
  onOpenCustomizer?: () => void;
  onOpenIntegrations?: () => void;
  selectedPlatform: AdPlatform | 'all';
  onSelectPlatform: (platform: AdPlatform | 'all') => void;
  dateRange: { start: string; end: string };
  onDateChange: (range: { start: string; end: string }) => void;
  currency: string;
  onCurrencyChange: (curr: string) => void;
  availableDates: string[];
  brandName?: string;
  logoUrl?: string;
  themeMode?: 'light' | 'dark';
  onToggleTheme?: () => void;
  user: UserAccountPublic | null;
  trial: TrialStatusInfo | null;
}

/** Authentic Platform Brand Icons */
function PlatformBrandIcon({ platform, active }: { platform: AdPlatform | 'all'; active: boolean }) {
  if (platform === 'all') {
    return (
      <span
        className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${
          active
            ? 'bg-white/15 text-white dark:bg-[#111827]/15 dark:text-[#111827]'
            : 'bg-[#E5E7EB] dark:bg-[#374151] text-[#111827] dark:text-[#F9FAFB]'
        }`}
      >
        <Layers className="w-2.5 h-2.5" />
      </span>
    );
  }

  if (platform === 'snapchat') {
    return (
      <span className="w-4 h-4 rounded-md bg-[#FFFC00] border border-black/15 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 24 24" className="w-3 h-3 fill-[#111827]" aria-hidden="true">
          <path d="M12 3c-2.9 0-5.1 2.1-5.1 5.1 0 .6.1 1.2.2 1.7-.3.2-.7.2-1 .2-.5 0-.9-.2-1.2-.2-.4 0-.7.3-.7.7 0 .5.6.9 1.4 1.2.2.1.4.2.4.4 0 .4-.7 1.8-2.6 2.5-.4.1-.6.4-.5.8.1.4.6.6 1.5.7.3.1.5.3.6.7.1.4.2.7.7.7.4 0 .9-.1 1.5-.1.7 0 1.4.1 2.2.6.8.5 1.6.9 2.6.9s1.8-.4 2.6-.9c.8-.5 1.5-.6 2.2-.6.6 0 1.1.1 1.5.1.5 0 .6-.3.7-.7.1-.4.3-.6.6-.7.9-.1 1.4-.3 1.5-.7.1-.4-.1-.7-.5-.8-1.9-.7-2.6-2.1-2.6-2.5 0-.2.2-.3.4-.4.8-.3 1.4-.7 1.4-1.2 0-.4-.3-.7-.7-.7-.3 0-.7.2-1.2.2-.3 0-.7 0-1-.2.1-.5.2-1.1.2-1.7C17.1 5.1 14.9 3 12 3z" />
        </svg>
      </span>
    );
  }

  if (platform === 'tiktok') {
    return (
      <span className="w-4 h-4 rounded-md bg-[#111827] border border-white/15 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 24 24" className="w-2.5 h-2.5" aria-hidden="true">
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
      <span className="w-4 h-4 rounded-md bg-[#0668E1] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 24 24" className="w-3 h-3 fill-white" aria-hidden="true">
          <path d="M17.6 7c-1.8 0-3.2 1.2-4.6 3.2C11.6 8.2 10.2 7 8.4 7 5.5 7 3.5 9.4 3.5 12.7c0 2.9 1.7 4.8 4.1 4.8 1.6 0 2.9-.9 4.4-3.1 1.5 2.2 2.8 3.1 4.4 3.1 2.4 0 4.1-1.9 4.1-4.8C20.5 9.4 18.5 7 17.6 7zm-10 8.5c-1.3 0-2.1-1-2.1-2.8 0-2 1-3.6 2.8-3.6 1.2 0 2.3.9 3.6 2.8-1.4 2.4-2.8 3.6-4.3 3.6zm8.8 0c-1.5 0-2.9-1.2-4.3-3.6 1.3-1.9 2.4-2.8 3.6-2.8 1.8 0 2.8 1.6 2.8 3.6 0 1.8-.8 2.8-2.1 2.8z" />
        </svg>
      </span>
    );
  }

  return (
    <span className="w-4 h-4 rounded-md bg-white border border-[#D1D5DB] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" className="w-3 h-3" aria-hidden="true">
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

export const Header: React.FC<HeaderProps> = ({
  onOpenUpload,
  onLoadDemo,
  onDownloadSample,
  onOpenPrintReport,
  onOpenAuthModal,
  onOpenCustomizer,
  onOpenIntegrations,
  selectedPlatform,
  onSelectPlatform,
  dateRange,
  onDateChange,
  currency,
  onCurrencyChange,
  availableDates,
  brandName,
  logoUrl,
  themeMode,
  onToggleTheme,
  user,
  trial,
}) => {
  const { isEn, toggleLang } = useLanguage();
  const [storedLogo, setStoredLogo] = useState<string>(() => {
    try {
      return localStorage.getItem(LOGO_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [imgFailed, setImgFailed] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileCurrencyMenuOpen, setMobileCurrencyMenuOpen] = useState(false);
  const currencyRef = useRef<HTMLDivElement>(null);

  const [isDarkLocal, setIsDarkLocal] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : true
  );

  useEffect(() => {
    const syncLogo = () => {
      try {
        const latest = localStorage.getItem(LOGO_STORAGE_KEY) || '';
        setStoredLogo(latest);
        setImgFailed(false);
      } catch {
        // ignore
      }
    };
    window.addEventListener('roas-logo-updated', syncLogo);
    window.addEventListener('storage', syncLogo);
    return () => {
      window.removeEventListener('roas-logo-updated', syncLogo);
      window.removeEventListener('storage', syncLogo);
    };
  }, []);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  useEffect(() => {
    if (!mobileCurrencyMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setMobileCurrencyMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [mobileCurrencyMenuOpen]);

  const activeLogo = !imgFailed ? logoUrl || storedLogo || DEFAULT_LOGO_PATH : '';
  const effectiveDark = themeMode ? themeMode === 'dark' : isDarkLocal;

  const handleThemeClick = () => {
    if (onToggleTheme) {
      onToggleTheme();
    } else {
      const nextDark = !isDarkLocal;
      setIsDarkLocal(nextDark);
      document.documentElement.classList.toggle('dark', nextDark);
      try {
        localStorage.setItem('roas_pulse_theme_mode', nextDark ? 'dark' : 'light');
      } catch {
        // ignore
      }
    }
  };

  const platforms: Array<{ id: AdPlatform | 'all'; label: string; fullLabel: string }> = [
    { id: 'all', label: isEn ? 'All' : 'الكل', fullLabel: isEn ? 'All Channels' : 'كافة المنصات' },
    { id: 'snapchat', label: isEn ? 'Snapchat' : 'سناب', fullLabel: isEn ? 'Snapchat' : 'سناب شات' },
    { id: 'tiktok', label: isEn ? 'TikTok' : 'تيك توك', fullLabel: isEn ? 'TikTok' : 'تيك توك' },
    { id: 'meta', label: 'Meta', fullLabel: isEn ? 'Meta (IG & FB)' : 'ميتا (IG & FB)' },
    { id: 'google', label: 'Google', fullLabel: isEn ? 'Google Ads' : 'إعلانات جوجل' },
  ];

  const selectedCurrencyLabel =
    CURRENCY_OPTIONS.find((c) => c.value === currency)?.label || currency;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E5E7EB]/80 dark:border-white/10 bg-white/80 dark:bg-[#111827]/80 backdrop-blur-xl no-print transition-colors shadow-[0_2px_12px_rgba(17,24,39,0.06)]">
      {/* Architectural Top Accent Bar */}
      <div className="h-[2px] w-full bg-[#111827] dark:bg-[#F9FAFB]" />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 lg:py-3">
        {/* Row 1: Brand Identity + Uniform Height (h-9) Action Controls */}
        <div className="flex items-center justify-between gap-2.5">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenCustomizer}
              title={
                isEn
                  ? 'Click to upload or customize your brand logo'
                  : 'اضغط لرفع أو تخصيص شعار العلامة التجارية'
              }
              className={`group relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0 transition-transform hover:scale-105 cursor-pointer ${
                activeLogo
                  ? 'bg-transparent'
                  : 'bg-[#111827] dark:bg-[#F9FAFB] shadow-sm'
              }`}
            >
              {activeLogo ? (
                <img
                  src={activeLogo}
                  alt={brandName || 'Brand Logo'}
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-contain bg-transparent"
                />
              ) : (
                <BarChart3 className="w-5 h-5 text-[#F9FAFB] dark:text-[#111827]" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-[#111827] dark:text-[#F9FAFB] truncate">
                  {brandName || 'ROAS Pulse'}
                </h1>
                <span className="hidden sm:inline-flex items-center h-5 text-[11px] px-2 rounded-md font-bold bg-[#F3F4F6]/85 dark:bg-[#1F2937]/85 text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB]/80 dark:border-white/10 whitespace-nowrap shrink-0">
                  {isEn ? 'Executive Analytics' : 'ذكاء الأداء الإعلاني'}
                </span>
              </div>
              <p className="hidden sm:block text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                {isEn
                  ? 'ROAS & CPA Executive Dashboard (Snapchat • TikTok • Meta • Google)'
                  : 'لوحة تحليلات العائد وثمن البيعة (سناب شات • تيك توك • ميتا • جوجل)'}
              </p>
            </div>
          </div>

          {/* Mobile Compact Quick Bar (< lg) — Uniform h-9 Buttons */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenUpload}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isEn ? 'CSV' : 'رفع CSV'}</span>
            </button>

            <button
              type="button"
              onClick={handleThemeClick}
              aria-label={isEn ? 'Toggle Theme' : 'تبديل المظهر'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md text-[#374151] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/10 transition-colors cursor-pointer"
            >
              {effectiveDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#111827]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileToolsOpen((v) => {
                  if (v) setMobileCurrencyMenuOpen(false);
                  return !v;
                });
              }}
              aria-expanded={mobileToolsOpen}
              className={`h-9 inline-flex items-center justify-center gap-1 px-3 rounded-xl text-xs font-bold border backdrop-blur-md transition-colors cursor-pointer ${
                mobileToolsOpen
                  ? 'bg-[#111827] text-[#F9FAFB] border-[#111827] dark:bg-[#F9FAFB] dark:text-[#111827] dark:border-[#F9FAFB]'
                  : 'bg-white/70 dark:bg-[#1F2937]/70 hover:bg-white/90 dark:hover:bg-[#1F2937]/90 text-[#111827] dark:text-[#E5E7EB] border-[#D1D5DB]/80 dark:border-white/10'
              }`}
            >
              <span>{isEn ? 'Tools' : 'الأدوات'}</span>
              {mobileToolsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Desktop Action Buttons (lg+) — Uniform h-9 Height & Balanced Alignment */}
          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleThemeClick}
              title={
                effectiveDark
                  ? isEn
                    ? 'Switch to Light Mode'
                    : 'التبديل للوضع الفاتح'
                  : isEn
                  ? 'Switch to Dark Mode'
                  : 'التبديل للوضع الغامق'
              }
              aria-label={isEn ? 'Toggle Theme' : 'تبديل المظهر'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#374151] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer shrink-0"
            >
              {effectiveDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#111827]" />
              )}
            </button>

            {onOpenCustomizer && (
              <button
                type="button"
                onClick={onOpenCustomizer}
                title={isEn ? 'Logo & Brand Settings' : 'إعدادات اللوجو وتخصيص التقرير'}
                aria-label={isEn ? 'Logo & Brand Settings' : 'إعدادات اللوجو وتخصيص التقرير'}
                className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#374151] dark:text-[#E5E7EB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}

            {onOpenIntegrations && (
              <button
                type="button"
                onClick={onOpenIntegrations}
                title={isEn ? 'Google Sheets & Gmail Integrations' : 'الربط التلقائي مع Google Sheets و Gmail'}
                aria-label={isEn ? 'Integrations' : 'الربط التلقائي'}
                className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#374151] dark:text-[#E5E7EB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer shrink-0"
              >
                <Link2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleLang}
              title={isEn ? 'التبديل إلى اللغة العربية' : 'Switch to English'}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>{isEn ? 'عربي' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAuthModal(user ? 'billing' : 'register')}
              className={`h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                user && trial?.status === 'active'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                  : user && trial?.status === 'expired'
                  ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                  : 'bg-[#F9FAFB] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border-[#D1D5DB] dark:border-[#374151] hover:bg-[#E5E7EB] dark:hover:bg-[#374151]'
              }`}
            >
              {user && trial?.status === 'active' ? (
                <>
                  <Crown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{isEn ? 'Pro • $2.95/mo' : 'Pro • $2.95/شهر'}</span>
                </>
              ) : user && trial ? (
                <>
                  <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {trial.status === 'expired'
                      ? isEn
                        ? 'Trial Expired • Upgrade $2.95'
                        : 'انتهى الشهر المجاني • ترقية $2.95'
                      : isEn
                      ? `Free Trial (${trial.daysRemaining}d left)`
                      : `تجربة مجانية (${trial.daysRemaining} يوم)`}
                  </span>
                </>
              ) : (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>{isEn ? '1-Month Free ($2.95/mo)' : 'شهر مجاني ($2.95/شهر)'}</span>
                </>
              )}
            </button>

            <div className="h-9 flex items-center bg-[#F9FAFB] dark:bg-[#1F2937] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-2.5 text-xs whitespace-nowrap shrink-0">
              <span className={`text-[#6B7280] dark:text-[#9CA3AF] ${isEn ? 'mr-1' : 'ml-1'}`}>
                {isEn ? 'Currency:' : 'العملة:'}
              </span>
              <select
                aria-label={isEn ? 'Currency' : 'العملة المستخدمة'}
                value={currency}
                onChange={(e) => onCurrencyChange(e.target.value)}
                className="bg-transparent text-[#111827] dark:text-[#F9FAFB] font-bold focus:outline-none cursor-pointer"
              >
                <option value="ر.س" className="bg-white dark:bg-[#111827] text-[#111827] dark:text-white">ر.س (SAR)</option>
                <option value="$" className="bg-white dark:bg-[#111827] text-[#111827] dark:text-white">$ (USD)</option>
                <option value="د.إ" className="bg-white dark:bg-[#111827] text-[#111827] dark:text-white">د.إ (AED)</option>
                <option value="د.ك" className="bg-white dark:bg-[#111827] text-[#111827] dark:text-white">د.ك (KWD)</option>
                <option value="ج.م" className="bg-white dark:bg-[#111827] text-[#111827] dark:text-white">ج.م (EGP)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onLoadDemo}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#374151] dark:text-[#E5E7EB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isEn ? 'Load sample campaign data' : 'تحميل عينة بيانات'}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>{isEn ? 'Demo' : 'عينة'}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadSample}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#374151] dark:text-[#E5E7EB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isEn ? 'Download ready CSV template' : 'تحميل نموذج ملف CSV جاهز'}
            >
              <Download className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>{isEn ? 'Template' : 'قالب CSV'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPrintReport}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#F9FAFB] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={isEn ? 'Export executive report to Print or PDF' : 'تصدير التقرير التنفيذي للطباعة أو PDF'}
            >
              <Printer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{isEn ? 'Export PDF' : 'تصدير PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenUpload}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl text-xs font-bold bg-[#111827] hover:bg-[#374151] dark:bg-[#F9FAFB] dark:hover:bg-[#E5E7EB] text-[#F9FAFB] dark:text-[#111827] shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isEn ? 'Upload CSV' : 'رفع ملف CSV'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Transparent Translucent Tools Dropdown Drawer */}
        {mobileToolsOpen && (
          <div className="lg:hidden mt-2.5 pt-2.5 border-t border-[#E5E7EB]/70 dark:border-white/10 bg-white/75 dark:bg-[#111827]/75 backdrop-blur-xl rounded-2xl p-2.5 space-y-2.5 text-xs shadow-xl">
            <div className="min-h-10 flex flex-wrap items-center justify-between gap-2 bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md border border-[#D1D5DB]/70 dark:border-white/10 rounded-xl px-3 py-1.5">
              <span className="text-[#6B7280] dark:text-[#9CA3AF] flex items-center gap-1.5 shrink-0 font-bold text-xs">
                <Calendar className="w-3.5 h-3.5 text-[#111827] dark:text-[#F9FAFB]" />
                <span>{isEn ? 'Range:' : 'الفترة:'}</span>
              </span>
              {availableDates.length > 0 ? (
                <div className="flex items-center gap-1.5 text-[#111827] dark:text-[#F9FAFB] text-xs font-bold tabular-nums">
                  <input
                    type="date"
                    aria-label={isEn ? 'Start Date' : 'تاريخ البداية'}
                    value={dateRange.start}
                    onChange={(e) => onDateChange({ ...dateRange, start: e.target.value })}
                    className="bg-transparent focus:outline-none"
                  />
                  <span className="text-[#6B7280]">→</span>
                  <input
                    type="date"
                    aria-label={isEn ? 'End Date' : 'تاريخ النهاية'}
                    value={dateRange.end}
                    onChange={(e) => onDateChange({ ...dateRange, end: e.target.value })}
                    className="bg-transparent focus:outline-none"
                  />
                </div>
              ) : (
                <span className="text-[#6B7280] text-xs">
                  {isEn ? 'Upload CSV first' : 'ارفع ملفاً أولاً'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {/* Transparent In-App Currency Dropdown */}
              <div ref={currencyRef} className="relative">
                <button
                  type="button"
                  aria-label={isEn ? 'Currency' : 'العملة المستخدمة'}
                  aria-expanded={mobileCurrencyMenuOpen}
                  onClick={() => setMobileCurrencyMenuOpen((o) => !o)}
                  className="h-10 w-full flex items-center justify-between gap-1.5 bg-white/70 dark:bg-[#1F2937]/70 hover:bg-white/90 dark:hover:bg-[#1F2937]/90 backdrop-blur-md border border-[#D1D5DB]/70 dark:border-white/10 rounded-xl px-3 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] cursor-pointer"
                >
                  <span className="truncate">{selectedCurrencyLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                      mobileCurrencyMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {mobileCurrencyMenuOpen && (
                  <div
                    role="listbox"
                    className="absolute z-50 mt-1.5 w-full rounded-2xl border border-[#E5E7EB]/80 dark:border-white/15 bg-white/85 dark:bg-[#111827]/85 backdrop-blur-xl shadow-xl py-1"
                  >
                    {CURRENCY_OPTIONS.map((opt) => {
                      const active = opt.value === currency;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            onCurrencyChange(opt.value);
                            setMobileCurrencyMenuOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-start flex items-center justify-between text-xs cursor-pointer ${
                            active
                              ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] font-black'
                              : 'text-[#111827] dark:text-[#F9FAFB] hover:bg-black/5 dark:hover:bg-white/10 font-semibold'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleLang}
                className="h-10 flex items-center justify-center gap-1.5 bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md border border-[#D1D5DB]/70 dark:border-white/10 rounded-xl px-3 text-xs font-bold text-[#111827] dark:text-[#F9FAFB] cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#6B7280]" />
                <span>{isEn ? 'العربية' : 'English'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileToolsOpen(false);
                  onOpenPrintReport();
                }}
                className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/70 dark:border-white/10 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isEn ? 'Export PDF' : 'تصدير PDF'}</span>
              </button>

              {onOpenIntegrations && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    onOpenIntegrations();
                  }}
                  className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/70 dark:border-white/10 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
                  <span>{isEn ? 'Gmail & Sheets' : 'ربط Gmail و Sheets'}</span>
                </button>
              )}

              {onOpenCustomizer && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    onOpenCustomizer();
                  }}
                  className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/70 dark:border-white/10 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#374151] dark:text-[#D1D5DB]" />
                  <span>{isEn ? 'Brand & Logo' : 'تخصيص اللوجو'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileToolsOpen(false);
                  onLoadDemo();
                }}
                className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/70 dark:border-white/10 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#6B7280]" />
                <span>{isEn ? 'Demo Data' : 'عينة البيانات'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileToolsOpen(false);
                  onDownloadSample();
                }}
                className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-white/70 dark:bg-[#1F2937]/70 backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/70 dark:border-white/10 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#6B7280]" />
                <span>{isEn ? 'CSV Template' : 'قالب CSV'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileToolsOpen(false);
                  onOpenAuthModal(user ? 'billing' : 'register');
                }}
                className="h-10 flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                <span>
                  {user && trial?.status === 'active'
                    ? 'Pro • $2.95/mo'
                    : isEn
                    ? 'Account / Trial'
                    : 'الحساب والاشتراك'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Row 2: Always-Sticky Platform Switcher Bar with Brand Icons */}
        <div className="mt-2.5 pt-2.5 border-t border-[#E5E7EB]/80 dark:border-white/10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden w-full lg:w-auto">
            {platforms.map((p) => {
              const active = selectedPlatform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPlatform(p.id)}
                  className={`h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 text-xs ${
                    active
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-sm'
                      : 'bg-white/75 dark:bg-[#1F2937]/75 hover:bg-white dark:hover:bg-[#374151] text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB]/80 dark:border-white/10'
                  }`}
                >
                  <PlatformBrandIcon platform={p.id} active={active} />
                  <span className="sm:hidden">{p.label}</span>
                  <span className="hidden sm:inline">{p.fullLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop Date Range */}
          <div className="hidden lg:flex h-8 items-center gap-2 bg-[#F9FAFB] dark:bg-[#1F2937] border border-[#D1D5DB] dark:border-[#374151] rounded-xl px-3 shrink-0 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF]" />
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">
              {isEn ? 'Range:' : 'الفترة:'}
            </span>
            {availableDates.length > 0 ? (
              <div className="flex items-center gap-1.5 text-[#111827] dark:text-[#F9FAFB] font-semibold">
                <input
                  type="date"
                  aria-label={isEn ? 'Start Date' : 'تاريخ البداية'}
                  value={dateRange.start}
                  onChange={(e) => onDateChange({ ...dateRange, start: e.target.value })}
                  className="bg-transparent focus:outline-none cursor-pointer"
                />
                <span className="text-[#6B7280]">
                  {isEn ? 'to' : 'إلى'}
                </span>
                <input
                  type="date"
                  aria-label={isEn ? 'End Date' : 'تاريخ النهاية'}
                  value={dateRange.end}
                  onChange={(e) => onDateChange({ ...dateRange, end: e.target.value })}
                  className="bg-transparent focus:outline-none cursor-pointer"
                />
              </div>
            ) : (
              <span className="text-[#6B7280]">
                {isEn ? 'Upload a file to select dates' : 'يرجى رفع ملف لبدء التحديد'}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

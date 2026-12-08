import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CampaignData, AdPlatform } from '../types/campaign';
import {
  Search,
  ArrowUpDown,
  Download,
  Filter,
  FolderKanban,
  Layers,
  Image as ImageIcon,
  Funnel,
  DollarSign,
  EyeOff,
  Eye,
  XCircle,
  ChevronDown,
  Check,
} from 'lucide-react';
import {
  getPerformanceTier,
  PLATFORM_NAMES_AR,
  PLATFORM_NAMES_EN,
  buildHierarchyDrilldown,
} from '../utils/adMetrics';
import { useLanguage } from '../context/LanguageContext';

interface CampaignsTableProps {
  campaigns: CampaignData[];
  currency: string;
  avgCpa: number;
}

type HierarchyLevel = 'campaign' | 'adGroup' | 'ad';
type MetricDisplayMode = 'financial' | 'funnel';
type TierFilterValue = 'all' | 'exceptional' | 'good' | 'average' | 'poor';
type SortField =
  | 'primaryName'
  | 'spend'
  | 'revenue'
  | 'roas'
  | 'cpa'
  | 'purchases'
  | 'impressions'
  | 'clicks'
  | 'pageViews'
  | 'addToCart'
  | 'checkoutsInitiated';
type SortOrder = 'asc' | 'desc';

interface HierarchySectionCardProps {
  level: HierarchyLevel;
  title: string;
  campaigns: CampaignData[];
  currency: string;
  avgCpa: number;
  selectedCampaignFilter?: string;
  selectedAdGroupFilter?: string;
  onSelectCampaign?: (campaignName: string) => void;
  onSelectAdGroup?: (adGroupName: string) => void;
  onClearFilter?: () => void;
}

interface GlassTierOption {
  value: TierFilterValue;
  label: string;
  toneClass: string;
}

function GlassTierDropdown({
  value,
  onChange,
  options,
}: {
  value: TierFilterValue;
  onChange: (next: TierFilterValue) => void;
  options: GlassTierOption[];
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
    <div ref={dropdownRef} className="relative w-full sm:w-56 shrink-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="h-10 w-full flex items-center justify-between gap-2 px-3 rounded-xl text-xs font-bold border border-[#D1D5DB]/80 dark:border-white/15 bg-white/80 dark:bg-[#1F2937]/80 hover:bg-white dark:hover:bg-[#1F2937] backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 truncate">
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
          className="absolute z-50 mt-1.5 w-full min-w-[230px] rounded-2xl border border-[#E5E7EB]/90 dark:border-white/15 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-xl shadow-2xl p-1.5 space-y-1"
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

function TableBrandBadge({ platform, label }: { platform: AdPlatform; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151] whitespace-nowrap">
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

const HierarchySectionCard: React.FC<HierarchySectionCardProps> = ({
  level,
  title,
  campaigns,
  currency,
  avgCpa,
  selectedCampaignFilter,
  selectedAdGroupFilter,
  onSelectCampaign,
  onSelectAdGroup,
  onClearFilter,
}) => {
  const { isEn } = useLanguage();
  const [metricView, setMetricView] = useState<MetricDisplayMode>('financial');
  const [hideZeroSpend, setHideZeroSpend] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilterValue>('all');
  const [sortField, setSortField] = useState<SortField>('spend');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const platformNames = isEn ? PLATFORM_NAMES_EN : PLATFORM_NAMES_AR;

  useEffect(() => {
    setCurrentPage(1);
  }, [campaigns, selectedCampaignFilter, selectedAdGroupFilter, hideZeroSpend]);

  const rows = useMemo(
    () => buildHierarchyDrilldown(campaigns, level),
    [campaigns, level]
  );

  const hasFunnelMetrics = useMemo(
    () =>
      campaigns.some(
        (c) => (c.pageViews ?? 0) > 0 || (c.addToCart ?? 0) > 0 || (c.checkoutsInitiated ?? 0) > 0
      ),
    [campaigns]
  );

  const zeroRowsCount = useMemo(
    () => rows.filter((r) => r.spend === 0 && r.impressions === 0).length,
    [rows]
  );

  const tierOptions: GlassTierOption[] = useMemo(
    () => [
      {
        value: 'all',
        label: isEn ? 'All Tiers' : 'كافة المستويات',
        toneClass: 'text-[#111827] dark:text-[#F9FAFB]',
      },
      {
        value: 'exceptional',
        label: isEn ? '▲ Exceptional (ROAS > 4.0x)' : '▲ استثنائي (ROAS > 4.0x)',
        toneClass: 'text-emerald-700 dark:text-emerald-400',
      },
      {
        value: 'good',
        label: isEn ? '▲ Strong & Profitable' : '▲ أداء قوي وناجح',
        toneClass: 'text-emerald-700 dark:text-emerald-400',
      },
      {
        value: 'average',
        label: isEn ? '▬ Average • Needs Optimization' : '▬ متوسط يحتاج تحسين',
        toneClass: 'text-amber-700 dark:text-amber-400',
      },
      {
        value: 'poor',
        label: isEn ? '▼ Bleeding / Loss' : '▼ مهدور / خاسر',
        toneClass: 'text-rose-700 dark:text-rose-400',
      },
    ],
    [isEn]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const filteredAndSortedRows = useMemo(() => {
    return rows
      .filter((r) => {
        if (hideZeroSpend && r.spend === 0 && r.impressions === 0) {
          return false;
        }

        const q = searchTerm.toLowerCase().trim();
        if (q) {
          const matchesSearch =
            r.primaryName.toLowerCase().includes(q) ||
            r.campaignName.toLowerCase().includes(q) ||
            (r.campaignType && r.campaignType.toLowerCase().includes(q)) ||
            (r.adSetName && r.adSetName.toLowerCase().includes(q)) ||
            (r.adGroupId && r.adGroupId.toLowerCase().includes(q)) ||
            (r.adName && r.adName.toLowerCase().includes(q)) ||
            (r.adId && r.adId.toLowerCase().includes(q));
          if (!matchesSearch) return false;
        }

        if (tierFilter !== 'all') {
          const tierInfo = getPerformanceTier(r.roas, r.cpa, avgCpa);
          if (tierInfo.tier !== tierFilter) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const valA: any = a[sortField];
        const valB: any = b[sortField];

        if (typeof valA === 'string') {
          return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      });
  }, [rows, hideZeroSpend, searchTerm, tierFilter, sortField, sortOrder, avgCpa]);

  const totalPages = Math.ceil(filteredAndSortedRows.length / pageSize) || 1;
  const paginatedRows = filteredAndSortedRows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const exportSectionCSV = () => {
    const levelLabel = isEn
      ? level === 'campaign'
        ? 'Campaigns'
        : level === 'adGroup'
        ? 'Ad_Sets'
        : 'Ads'
      : level === 'campaign'
      ? 'الحملات'
      : level === 'adGroup'
      ? 'المجموعات_الاعلانية'
      : 'الاعلانات';
    const headers = isEn
      ? 'Level,Name,Entity ID,Campaign Type,Campaign,Ad Set,Channel,Spend,Revenue,ROAS,CPA,Orders,Page Views,Add to Cart,Checkouts Initiated,Impressions,Clicks\n'
      : 'المستوى,الاسم,المعرف ID,نوع الحملة,الحملة,المجموعة الإعلانية,المنصة,المصروف,المبيعات,العائد ROAS,ثمن البيعة CPA,الطلبات,زيارات الصفحة,الإضافة للسلة,بدء الدفع,الظهور,النقرات\n';
    const csvRows = filteredAndSortedRows.map(
      (r) =>
        `"${levelLabel}","${r.primaryName.replace(/"/g, '""')}","${r.entityId || ''}","${r.campaignType || ''}","${r.campaignName.replace(/"/g, '""')}","${(r.adSetName || '').replace(/"/g, '""')}","${platformNames[r.platform] || r.platform}",${r.spend},${r.revenue},${r.roas},${r.cpa},${r.purchases},${r.pageViews},${r.addToCart},${r.checkoutsInitiated},${r.impressions},${r.clicks}`
    );
    const blob = new Blob(['\ufeff' + headers + csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `ROAS_${levelLabel}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const LevelIcon =
    level === 'campaign' ? FolderKanban : level === 'adGroup' ? Layers : ImageIcon;

  const activeFilterLabel =
    level === 'adGroup' && selectedCampaignFilter
      ? `${isEn ? 'Campaign:' : 'حملة:'} ${selectedCampaignFilter}`
      : level === 'ad' && selectedAdGroupFilter
      ? `${isEn ? 'Ad Set:' : 'مجموعة:'} ${selectedAdGroupFilter}`
      : level === 'ad' && selectedCampaignFilter
      ? `${isEn ? 'Campaign:' : 'حملة:'} ${selectedCampaignFilter}`
      : '';

  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4 shadow-xs">
      {/* Section Header & Strict 2-Row Filter Layout */}
      <div className="space-y-2.5 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4">
        {/* Row 1: Title + View Mode + Paused Toggle (Single Line on Desktop) */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-base font-black text-[#111827] dark:text-[#F9FAFB] flex items-center gap-2 truncate">
              <span className="w-8 h-8 rounded-xl bg-[#111827] dark:bg-[#F9FAFB] text-[#F9FAFB] dark:text-[#111827] flex items-center justify-center shrink-0">
                <LevelIcon className="w-4 h-4" />
              </span>
              <span className="truncate">{title}</span>
              <span className="h-6 inline-flex items-center text-xs font-black px-2 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB] tabular-nums shrink-0">
                {filteredAndSortedRows.length}
              </span>
            </h3>

            {activeFilterLabel && onClearFilter && (
              <span className="h-7 inline-flex items-center gap-1 px-2 rounded-lg text-[11px] font-bold bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shrink-0">
                <span className="max-w-[120px] truncate">{activeFilterLabel}</span>
                <button
                  type="button"
                  onClick={onClearFilter}
                  title={isEn ? 'Clear filter' : 'إلغاء التصفية'}
                  className="hover:text-rose-400 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>

          {/* Single-Line Control Strip (No Wrapping) */}
          <div className="flex items-center gap-2 shrink-0">
            {hasFunnelMetrics && (
              <div className="flex items-center bg-[#F9FAFB] dark:bg-[#0B0F17] p-1 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] flex-1 sm:flex-initial">
                <button
                  type="button"
                  onClick={() => setMetricView('financial')}
                  className={`flex-1 sm:flex-initial h-8 inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    metricView === 'financial'
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}
                >
                  <DollarSign className="w-3.5 h-3.5 shrink-0" />
                  <span>{isEn ? 'Financials' : 'الأداء المالي'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMetricView('funnel')}
                  className={`flex-1 sm:flex-initial h-8 inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    metricView === 'funnel'
                      ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827] shadow-xs'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}
                >
                  <Funnel className="w-3.5 h-3.5 shrink-0" />
                  <span>{isEn ? 'Funnel' : 'قمع التحويل'}</span>
                </button>
              </div>
            )}

            {zeroRowsCount > 0 && (
              <button
                type="button"
                onClick={() => setHideZeroSpend((v) => !v)}
                className={`h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-[11px] sm:text-xs font-bold border backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hideZeroSpend
                    ? 'bg-white/80 dark:bg-[#1F2937]/80 text-[#111827] dark:text-[#F9FAFB] border-[#D1D5DB]/80 dark:border-white/15'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                {hideZeroSpend ? <EyeOff className="w-3.5 h-3.5 shrink-0" /> : <Eye className="w-3.5 h-3.5 shrink-0" />}
                <span>
                  {hideZeroSpend
                    ? isEn
                      ? `Paused (${zeroRowsCount})`
                      : `المتوقفة (${zeroRowsCount})`
                    : isEn
                    ? 'Hide Paused'
                    : 'إخفاء المتوقفة'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Search + Glass Tier Dropdown + CSV (2 lines max on mobile, 1 line on sm+) */}
        <div className="grid grid-cols-[1fr_auto] sm:flex sm:flex-nowrap items-center gap-2">
          <div className="relative col-span-2 sm:flex-1 min-w-0">
            <Search
              className={`w-4 h-4 text-[#6B7280] absolute ${isEn ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 pointer-events-none`}
            />
            <input
              type="text"
              placeholder={
                level === 'campaign'
                  ? isEn
                    ? 'Search campaign...'
                    : 'ابحث باسم الحملة...'
                  : level === 'adGroup'
                  ? isEn
                    ? 'Search ad set or ID...'
                    : 'ابحث بالمجموعة أو ID...'
                  : isEn
                  ? 'Search ad or ID...'
                  : 'ابحث بالإعلان أو ID...'
              }
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className={`h-10 w-full bg-white/80 dark:bg-[#1F2937]/80 backdrop-blur-md border border-[#D1D5DB]/80 dark:border-white/15 text-[#111827] dark:text-[#F9FAFB] text-xs rounded-xl ${
                isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
              } focus:outline-none placeholder:text-[#9CA3AF]`}
            />
          </div>

          <GlassTierDropdown
            value={tierFilter}
            onChange={(nextTier) => {
              setTierFilter(nextTier);
              setCurrentPage(1);
            }}
            options={tierOptions}
          />

          <button
            type="button"
            onClick={exportSectionCSV}
            className="h-10 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-white/80 dark:bg-[#1F2937]/80 hover:bg-white dark:hover:bg-[#1F2937] backdrop-blur-md text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB]/80 dark:border-white/15 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {paginatedRows.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#6B7280] rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB]/75 dark:bg-[#0B0F17]/75 backdrop-blur-md">
            {isEn ? 'No matching items at this level.' : 'لا توجد عناصر مطابقة في هذا المستوى.'}
          </div>
        ) : (
          paginatedRows.map((r) => {
            const tierInfo = getPerformanceTier(r.roas, r.cpa, avgCpa);
            const isSelectedCampaign =
              level === 'campaign' && selectedCampaignFilter === r.campaignName;
            const isSelectedAdGroup =
              level === 'adGroup' && selectedAdGroupFilter === (r.adSetName || r.primaryName);
            const isBullishRoas = r.roas >= 3.0;
            const isWatchRoas = r.roas >= 1.5 && r.roas < 3.0;

            return (
              <div
                key={r.key}
                className={`rounded-2xl border p-3.5 space-y-3 text-xs backdrop-blur-md transition-colors ${
                  isSelectedCampaign || isSelectedAdGroup
                    ? 'bg-[#F3F4F6]/90 dark:bg-[#1F2937]/90 border-[#111827] dark:border-[#F9FAFB]'
                    : 'bg-[#F9FAFB]/85 dark:bg-[#0B0F17]/85 border-[#E5E7EB] dark:border-[#1F2937]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="font-black text-sm text-[#111827] dark:text-[#F9FAFB] break-words">
                      {r.primaryName}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TableBrandBadge
                        platform={r.platform}
                        label={platformNames[r.platform] || r.platform}
                      />
                      <span
                        className={`px-2 py-0.5 rounded-lg text-xs font-bold border ${tierInfo.badgeColor}`}
                      >
                        {isEn ? tierInfo.labelEn || tierInfo.labelAr : tierInfo.labelAr}
                      </span>
                    </div>
                  </div>

                  {level === 'campaign' && onSelectCampaign && (
                    <button
                      type="button"
                      onClick={() => onSelectCampaign(r.campaignName)}
                      className={`h-8 px-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                        isSelectedCampaign
                          ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                          : 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151]'
                      }`}
                    >
                      {isSelectedCampaign
                        ? isEn
                          ? 'Selected ✓'
                          : 'محددة ✓'
                        : isEn
                        ? 'Filter ↓'
                        : 'تصفية ↓'}
                    </button>
                  )}

                  {level === 'adGroup' && onSelectAdGroup && (
                    <button
                      type="button"
                      onClick={() => onSelectAdGroup(r.adSetName || r.primaryName)}
                      className={`h-8 px-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                        isSelectedAdGroup
                          ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                          : 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#374151]'
                      }`}
                    >
                      {isSelectedAdGroup
                        ? isEn
                          ? 'Selected ✓'
                          : 'محددة ✓'
                        : isEn
                        ? 'Filter ↓'
                        : 'تصفية ↓'}
                    </button>
                  )}
                </div>

                {metricView === 'financial' ? (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#1F2937] tabular-nums">
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        {isEn ? 'Spend' : 'المصروف'}
                      </span>
                      <span className="font-black text-sm text-[#111827] dark:text-[#F9FAFB]">
                        {r.spend.toLocaleString()} {currency}
                      </span>
                    </div>
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        {isEn ? 'Revenue' : 'المبيعات'}
                      </span>
                      <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">
                        {r.revenue.toLocaleString()} {currency}
                      </span>
                    </div>
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">ROAS</span>
                      <span
                        className={`font-black text-sm ${
                          isBullishRoas
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isWatchRoas
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼'} {r.roas}x
                      </span>
                    </div>
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        CPA / {isEn ? 'Orders' : 'الطلبات'}
                      </span>
                      <span className="font-black text-sm text-[#111827] dark:text-[#F9FAFB]">
                        {r.cpa} {currency} • {r.purchases}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E7EB] dark:border-[#1F2937] tabular-nums">
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        {isEn ? 'Page Views' : 'زيارات الصفحة'}
                      </span>
                      <span className="font-black text-sm">{r.pageViews.toLocaleString()}</span>
                    </div>
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        {isEn ? 'Add to Cart' : 'إضافة للسلة'}
                      </span>
                      <span className="font-black text-sm">{r.addToCart.toLocaleString()}</span>
                    </div>
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        {isEn ? 'Checkouts' : 'بدء الدفع'}
                      </span>
                      <span className="font-black text-sm text-amber-600 dark:text-amber-400">
                        {r.checkoutsInitiated.toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-white/90 dark:bg-[#111827]/90 rounded-xl p-2.5 border border-[#E5E7EB] dark:border-[#1F2937]">
                      <span className="text-[#6B7280] dark:text-[#9CA3AF] block">
                        {isEn ? 'Purchases' : 'الشراء'}
                      </span>
                      <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">
                        {r.purchases} ({r.roas}x)
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF] pt-1">
                  <span>
                    {r.startDate && r.endDate && r.startDate !== r.endDate
                      ? `${r.startDate} ↔ ${r.endDate}`
                      : r.startDate}
                  </span>
                  <span className="tabular-nums">
                    {r.impressions.toLocaleString()} {isEn ? 'impr.' : 'ظهور'} • {r.clicks.toLocaleString()} {isEn ? 'clicks' : 'نقرة'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
        <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs`}>
          <thead className="bg-[#F9FAFB] dark:bg-[#0B0F17] text-[#6B7280] dark:text-[#9CA3AF] font-bold border-b border-[#E5E7EB] dark:border-[#1F2937]">
            <tr>
              <th
                onClick={() => handleSort('primaryName')}
                className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB]"
              >
                <div className="flex items-center gap-1">
                  <span>
                    {level === 'campaign'
                      ? isEn
                        ? 'Campaign Name'
                        : 'اسم الحملة'
                      : level === 'adGroup'
                      ? isEn
                        ? 'Ad Set Name'
                        : 'اسم المجموعة الإعلانية'
                      : isEn
                      ? 'Ad Name'
                      : 'اسم الإعلان'}
                  </span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>

              <th className="py-3 px-3 whitespace-nowrap">
                {level === 'campaign'
                  ? isEn
                    ? 'Type'
                    : 'نوع الحملة'
                  : level === 'adGroup'
                  ? isEn
                    ? 'Ad Set ID'
                    : 'معرّف المجموعة (ID)'
                  : isEn
                  ? 'Ad ID'
                  : 'معرّف الإعلان (ID)'}
              </th>

              {level !== 'campaign' && (
                <th className="py-3 px-3 whitespace-nowrap">
                  {level === 'adGroup'
                    ? isEn
                      ? 'Parent Campaign'
                      : 'الحملة التابعة لها'
                    : isEn
                    ? 'Ad Set / Campaign'
                    : 'المجموعة / الحملة'}
                </th>
              )}

              <th className="py-3 px-3 whitespace-nowrap">{isEn ? 'Channel' : 'المنصة'}</th>

              <th
                onClick={() => handleSort('spend')}
                className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
              >
                <div className="flex items-center gap-1">
                  <span>{isEn ? 'Spend' : 'المصروف'}</span>
                  <ArrowUpDown className="w-3 h-3" />
                </div>
              </th>

              {metricView === 'financial' ? (
                <>
                  <th
                    onClick={() => handleSort('revenue')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Revenue' : 'المبيعات'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('roas')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>ROAS</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('cpa')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>CPA</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('purchases')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Orders' : 'الطلبات'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('impressions')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Impressions / Clicks' : 'الظهور / النقرات'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                </>
              ) : (
                <>
                  <th
                    onClick={() => handleSort('impressions')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Impressions' : 'الظهور'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('clicks')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Clicks' : 'النقرات'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('pageViews')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Page Views' : 'زيارات الصفحة'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('addToCart')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Add to Cart' : 'إضافة للسلة'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('checkoutsInitiated')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Checkouts' : 'بدء الدفع'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('purchases')}
                    className="py-3 px-3 cursor-pointer hover:text-[#111827] dark:hover:text-[#F9FAFB] whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      <span>{isEn ? 'Purchases' : 'الشراء'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                </>
              )}

              <th className="py-3 px-3 text-center whitespace-nowrap">
                {isEn ? 'Rating' : 'التقييم'}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] text-[#111827] dark:text-[#F9FAFB]">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-[#6B7280]">
                  {isEn ? 'No matching items at this level.' : 'لا توجد عناصر مطابقة في هذا المستوى.'}
                </td>
              </tr>
            ) : (
              paginatedRows.map((r) => {
                const tierInfo = getPerformanceTier(r.roas, r.cpa, avgCpa);
                const isSelectedCampaign =
                  level === 'campaign' && selectedCampaignFilter === r.campaignName;
                const isSelectedAdGroup =
                  level === 'adGroup' && selectedAdGroupFilter === (r.adSetName || r.primaryName);

                const isBullishRoas = r.roas >= 3.0;
                const isWatchRoas = r.roas >= 1.5 && r.roas < 3.0;

                return (
                  <tr
                    key={r.key}
                    className={`transition-colors ${
                      isSelectedCampaign || isSelectedAdGroup
                        ? 'bg-[#F3F4F6] dark:bg-[#1F2937]/70'
                        : 'hover:bg-[#F9FAFB] dark:hover:bg-[#0B0F17]/70'
                    }`}
                  >
                    <td className="py-3 px-3 font-bold max-w-[240px]">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate" title={r.primaryName}>
                          {r.primaryName}
                        </span>
                        {level === 'campaign' && onSelectCampaign && (
                          <button
                            type="button"
                            onClick={() => onSelectCampaign(r.campaignName)}
                            title={
                              isEn
                                ? 'Filter ad sets and ads under this campaign'
                                : 'تصفية المجموعات والإعلانات التابعة لهذه الحملة'
                            }
                            className={`text-xs px-2 py-0.5 rounded-md font-bold shrink-0 cursor-pointer transition-colors ${
                              isSelectedCampaign
                                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                                : 'bg-[#F3F4F6] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB]'
                            }`}
                          >
                            {isSelectedCampaign
                              ? isEn
                                ? 'Selected ✓'
                                : 'محددة ✓'
                              : isEn
                              ? 'Filter ↓'
                              : 'تصفية ↓'}
                          </button>
                        )}
                        {level === 'adGroup' && onSelectAdGroup && (
                          <button
                            type="button"
                            onClick={() => onSelectAdGroup(r.adSetName || r.primaryName)}
                            title={
                              isEn
                                ? 'Filter ads under this ad set'
                                : 'تصفية الإعلانات التابعة لهذه المجموعة'
                            }
                            className={`text-xs px-2 py-0.5 rounded-md font-bold shrink-0 cursor-pointer transition-colors ${
                              isSelectedAdGroup
                                ? 'bg-[#111827] text-[#F9FAFB] dark:bg-[#F9FAFB] dark:text-[#111827]'
                                : 'bg-[#F3F4F6] dark:bg-[#1F2937] hover:bg-[#E5E7EB] dark:hover:bg-[#374151] text-[#111827] dark:text-[#F9FAFB]'
                            }`}
                          >
                            {isSelectedAdGroup
                              ? isEn
                                ? 'Selected ✓'
                                : 'محددة ✓'
                              : isEn
                              ? 'Filter ↓'
                              : 'تصفية ↓'}
                          </button>
                        )}
                      </div>
                      <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] block font-mono mt-0.5">
                        {r.startDate && r.endDate && r.startDate !== r.endDate
                          ? `${r.startDate} ↔ ${r.endDate}`
                          : r.startDate}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {level === 'campaign' ? (
                        <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#D1D5DB]">
                          {r.campaignType || (isEn ? 'Standard' : 'قياسي')}
                        </span>
                      ) : (
                        <span
                          dir="ltr"
                          className="font-mono text-xs px-2 py-0.5 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#D1D5DB] select-all"
                        >
                          {r.entityId || '—'}
                        </span>
                      )}
                    </td>

                    {level !== 'campaign' && (
                      <td className="py-3 px-3 text-[#6B7280] dark:text-[#9CA3AF] max-w-[200px]">
                        {level === 'adGroup' ? (
                          <div className="truncate" title={r.campaignName}>
                            {r.campaignName}
                          </div>
                        ) : (
                          <div>
                            <div
                              className="truncate text-[#374151] dark:text-[#D1D5DB]"
                              title={r.adSetName || r.campaignName}
                            >
                              {r.adSetName || r.campaignName}
                            </div>
                            {r.adSetName && (
                              <span className="text-xs text-[#6B7280] truncate block" title={r.campaignName}>
                                {r.campaignName}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    )}

                    <td className="py-3 px-3 whitespace-nowrap">
                      <TableBrandBadge
                        platform={r.platform}
                        label={platformNames[r.platform] || r.platform}
                      />
                    </td>

                    <td className="py-3 px-3 font-bold whitespace-nowrap tabular-nums">
                      {r.spend.toLocaleString()} {currency}
                    </td>

                    {metricView === 'financial' ? (
                      <>
                        <td className="py-3 px-3 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                          {r.revenue.toLocaleString()} {currency}
                        </td>
                        <td className="py-3 px-3 font-black whitespace-nowrap tabular-nums">
                          <span
                            className={`text-sm ${
                              isBullishRoas
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isWatchRoas
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isBullishRoas ? '▲' : isWatchRoas ? '▬' : '▼'} {r.roas}x
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold whitespace-nowrap tabular-nums">
                          {r.cpa} {currency}
                        </td>
                        <td className="py-3 px-3 font-bold whitespace-nowrap tabular-nums">
                          {r.purchases}
                        </td>
                        <td className="py-3 px-3 text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap tabular-nums">
                          <div>
                            {r.impressions.toLocaleString()} {isEn ? 'impr.' : 'ظهور'}
                          </div>
                          <span className="text-xs text-[#6B7280]">
                            {r.clicks.toLocaleString()} {isEn ? 'clicks' : 'نقرة'} ({r.ctr}%)
                          </span>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                          {r.impressions.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <div className="font-bold">{r.clicks.toLocaleString()}</div>
                          <span className="text-xs text-[#6B7280]">CTR {r.ctr}%</span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums font-semibold">
                          {r.pageViews.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <div className="font-bold">{r.addToCart.toLocaleString()}</div>
                          {r.costPerAddToCart > 0 && (
                            <span className="text-xs text-[#6B7280]">
                              {r.costPerAddToCart} {currency}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums text-amber-600 dark:text-amber-400">
                          <div className="font-bold">{r.checkoutsInitiated.toLocaleString()}</div>
                          {r.costPerCheckout > 0 && (
                            <span className="text-xs text-[#6B7280]">
                              {r.costPerCheckout} {currency}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <div className="font-black text-emerald-600 dark:text-emerald-400">
                            {r.purchases} {isEn ? 'orders' : 'طلب'} ({r.roas}x)
                          </div>
                          {r.checkoutToPurchaseRate > 0 && (
                            <span className="text-xs text-[#6B7280]">
                              {isEn ? 'Checkout Conv:' : 'إتمام الدفع:'} {r.checkoutToPurchaseRate}%
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-xs font-bold border ${tierInfo.badgeColor}`}
                      >
                        {isEn ? tierInfo.labelEn || tierInfo.labelAr : tierInfo.labelAr}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Uniform Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF] pt-1">
          <span className="font-semibold">
            {isEn ? `Page ${currentPage} of ${totalPages}` : `الصفحة ${currentPage} من ${totalPages}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`h-9 px-3 rounded-xl font-bold border border-[#D1D5DB] dark:border-[#374151] cursor-pointer ${
                currentPage === 1
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB]'
              }`}
            >
              {isEn ? 'Previous' : 'السابق'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`h-9 px-3 rounded-xl font-bold border border-[#D1D5DB] dark:border-[#374151] cursor-pointer ${
                currentPage === totalPages
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F9FAFB]'
              }`}
            >
              {isEn ? 'Next' : 'التالي'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const CampaignsTable: React.FC<CampaignsTableProps> = ({
  campaigns,
  currency,
  avgCpa,
}) => {
  const { isEn } = useLanguage();
  const [selectedCampaignFilter, setSelectedCampaignFilter] = useState<string>('');
  const [selectedAdGroupFilter, setSelectedAdGroupFilter] = useState<string>('');

  useEffect(() => {
    setSelectedCampaignFilter('');
    setSelectedAdGroupFilter('');
  }, [campaigns]);

  const scopedForAdGroups = useMemo(() => {
    if (!selectedCampaignFilter) return campaigns;
    return campaigns.filter((c) => c.campaignName === selectedCampaignFilter);
  }, [campaigns, selectedCampaignFilter]);

  const scopedForAds = useMemo(() => {
    return scopedForAdGroups.filter((c) => {
      if (!selectedAdGroupFilter) return true;
      return (c.adSetName || c.campaignName) === selectedAdGroupFilter;
    });
  }, [scopedForAdGroups, selectedAdGroupFilter]);

  return (
    <div dir={isEn ? 'ltr' : 'rtl'} className="space-y-6">
      <HierarchySectionCard
        level="campaign"
        title={isEn ? 'Detailed Breakdown (Campaigns)' : 'التحليل المفصّل (حملات)'}
        campaigns={campaigns}
        currency={currency}
        avgCpa={avgCpa}
        selectedCampaignFilter={selectedCampaignFilter}
        onSelectCampaign={(camp) => {
          setSelectedCampaignFilter((prev) => (prev === camp ? '' : camp));
          setSelectedAdGroupFilter('');
        }}
      />

      <HierarchySectionCard
        level="adGroup"
        title={isEn ? 'Detailed Breakdown (Ad Sets)' : 'التحليل المفصّل (مجموعات إعلانية)'}
        campaigns={scopedForAdGroups}
        currency={currency}
        avgCpa={avgCpa}
        selectedCampaignFilter={selectedCampaignFilter}
        selectedAdGroupFilter={selectedAdGroupFilter}
        onSelectAdGroup={(ag) =>
          setSelectedAdGroupFilter((prev) => (prev === ag ? '' : ag))
        }
        onClearFilter={() => {
          setSelectedCampaignFilter('');
          setSelectedAdGroupFilter('');
        }}
      />

      <HierarchySectionCard
        level="ad"
        title={isEn ? 'Detailed Breakdown (Ads)' : 'التحليل المفصّل (إعلانات)'}
        campaigns={scopedForAds}
        currency={currency}
        avgCpa={avgCpa}
        selectedCampaignFilter={selectedCampaignFilter}
        selectedAdGroupFilter={selectedAdGroupFilter}
        onClearFilter={() => {
          setSelectedCampaignFilter('');
          setSelectedAdGroupFilter('');
        }}
      />
    </div>
  );
};

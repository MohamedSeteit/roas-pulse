import React, { useState, useMemo } from 'react';
import { AlertCircle, CheckCircle2, FolderCheck, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ClientWithRouting, RoutableCampaignRow } from '../utils/clientRouter';

interface UnmatchedRowsTriageModalProps {
  isOpen: boolean;
  unmatchedRows: RoutableCampaignRow[];
  clients: ClientWithRouting[];
  matchedSummaryCount: number;
  onAssignAllToClient: (
    targetClientId: string,
    rows: RoutableCampaignRow[],
    saveKeywordsToClient: boolean
  ) => void;
  onDiscardUnmatched: () => void;
}

export const UnmatchedRowsTriageModal: React.FC<UnmatchedRowsTriageModalProps> = ({
  isOpen,
  unmatchedRows,
  clients,
  matchedSummaryCount,
  onAssignAllToClient,
  onDiscardUnmatched,
}) => {
  const { isEn } = useLanguage();
  const [selectedClientId, setSelectedClientId] = useState<string>(
    clients[0]?.id || ''
  );
  const [learnKeywords, setLearnKeywords] = useState<boolean>(true);

  const uniqueCampaignNames = useMemo(() => {
    const names = new Set<string>();
    unmatchedRows.forEach((r) => {
      if (r.campaignName) names.add(r.campaignName.trim());
    });
    return Array.from(names);
  }, [unmatchedRows]);

  if (!isOpen || unmatchedRows.length === 0) return null;

  const effectiveClientId = selectedClientId || clients[0]?.id || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-amber-50/70 dark:bg-amber-950/25">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {isEn
                  ? `Found ${unmatchedRows.length} Unclassified Rows`
                  : `لقينا ${unmatchedRows.length} صف غير مصنف`}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {matchedSummaryCount > 0
                  ? isEn
                    ? `${matchedSummaryCount} rows were already routed automatically. Choose the client for the remaining rows:`
                    : `تم توزيع ${matchedSummaryCount} صف تلقائياً بنجاح. اختر العميل التابع له باقي الصفوف:`
                  : isEn
                  ? 'These campaigns do not match any client fingerprint yet. Assign them in one click:'
                  : 'هذه الحملات لا تطابق بصمة أي عميل حالياً. عيّنها للعميل الصحيح بضغطة واحدة:'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDiscardUnmatched}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            title={isEn ? 'Ignore unclassified rows' : 'تجاهل الصفوف غير المصنفة'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Preview of detected campaign names */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {isEn
                ? `Detected Campaigns (${uniqueCampaignNames.length}):`
                : `الحملات المكتشفة (${uniqueCampaignNames.length}):`}
            </span>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-1.5">
              {uniqueCampaignNames.slice(0, 12).map((name) => {
                const count = unmatchedRows.filter((r) => r.campaignName === name).length;
                return (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200/70 dark:border-slate-800"
                  >
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {name}
                    </span>
                    <span className="text-[11px] text-slate-500 shrink-0 font-mono">
                      {count} {isEn ? 'rows' : 'صف'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Client Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {isEn ? 'Assign these rows to client:' : 'توجيه هذه الصفوف إلى العميل:'}
            </label>
            <select
              value={effectiveClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.industry ? `(${c.industry})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Auto-learn toggle */}
          <label className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={learnKeywords}
              onChange={(e) => setLearnKeywords(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                {isEn
                  ? 'Remember these campaign names for this client automatically'
                  : 'حفظ أسماء هذه الحملات كبصمة دائمة لهذا العميل تلقائياً'}
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {isEn
                  ? 'Future CSV uploads and Gmail syncs with these names will route directly without asking.'
                  : 'في المرات القادمة عند رفع CSV أو سحب Gmail، سيتم توجيهها لهذا العميل تلقائياً بدون سؤال.'}
              </p>
            </div>
          </label>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDiscardUnmatched}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isEn ? 'Skip Remaining' : 'تجاهل المتبقي'}
          </button>
          <button
            type="button"
            disabled={!effectiveClientId}
            onClick={() =>
              onAssignAllToClient(effectiveClientId, unmatchedRows, learnKeywords)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 shadow-md disabled:opacity-50 cursor-pointer"
          >
            <FolderCheck className="w-4 h-4" />
            <span>
              {isEn ? 'Assign & Save Now' : 'تعيين وحفظ في ملف العميل'}
            </span>
            <CheckCircle2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

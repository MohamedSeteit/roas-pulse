import type { CampaignData, ClientProfile } from '../types/campaign';

export interface ClientRoutingRules {
  campaignKeywords: string[];
  emailSubjectKeywords: string[];
  adAccountIds: string[];
}

export type ClientWithRouting = ClientProfile & {
  routingRules?: Partial<ClientRoutingRules>;
};

export type RoutableCampaignRow = CampaignData & {
  accountId?: string;
  accountName?: string;
  emailSubject?: string;
};

export interface ClientRouteBucket {
  client: ClientWithRouting;
  rows: CampaignData[];
  matchedReasons: Set<'account' | 'email_subject' | 'campaign_keyword'>;
}

export interface AutoRouteSummary {
  matchedByClientId: Record<string, ClientRouteBucket>;
  unmatchedRows: RoutableCampaignRow[];
  totalProcessed: number;
  matchedCount: number;
}

/** Normalize Arabic/English text for resilient matching (e.g., الأناقة == الاناقة) */
export function normalizeMatchText(value?: string): string {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parse comma/newline separated input into clean unique keywords */
export function parseRuleInput(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(/[,،\n]+/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of list) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = normalizeMatchText(trimmed);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

/** Format keyword array back to editable comma-separated string */
export function formatRuleInput(list?: string[]): string {
  if (!list || list.length === 0) return '';
  return list.join(', ');
}

/** Check if a client has at least one routing fingerprint configured */
export function clientHasRoutingRules(client: ClientWithRouting): boolean {
  const rules = client.routingRules;
  if (!rules) return false;
  return Boolean(
    (rules.campaignKeywords && rules.campaignKeywords.length > 0) ||
      (rules.emailSubjectKeywords && rules.emailSubjectKeywords.length > 0) ||
      (rules.adAccountIds && rules.adAccountIds.length > 0)
  );
}

/**
 * Route incoming campaign rows across all configured clients automatically.
 * Priority:
 *  1. adAccountIds (exact account ID or account name match)
 *  2. emailSubjectKeywords (for scheduled reports pulled from Gmail)
 *  3. campaignKeywords (campaignName or adName substring match, longest keyword wins)
 */
export function routeCampaignRowsToClients(
  rows: RoutableCampaignRow[],
  clients: ClientWithRouting[]
): AutoRouteSummary {
  const matchedByClientId: Record<string, ClientRouteBucket> = {};
  const unmatchedRows: RoutableCampaignRow[] = [];

  const preparedClients = clients.map((client) => ({
    client,
    accountIds: (client.routingRules?.adAccountIds || [])
      .map((val) => {
        const idx = val.indexOf(':');
        return normalizeMatchText(idx > 0 ? val.slice(idx + 1) : val);
      })
      .filter(Boolean),
    subjectKeywords: (client.routingRules?.emailSubjectKeywords || [])
      .map(normalizeMatchText)
      .filter(Boolean),
    campaignKeywords: (client.routingRules?.campaignKeywords || [])
      .map(normalizeMatchText)
      .filter(Boolean),
  }));

  const assignRow = (
    client: ClientWithRouting,
    row: RoutableCampaignRow,
    reason: 'account' | 'email_subject' | 'campaign_keyword'
  ) => {
    if (!matchedByClientId[client.id]) {
      matchedByClientId[client.id] = {
        client,
        rows: [],
        matchedReasons: new Set(),
      };
    }
    matchedByClientId[client.id].rows.push(row);
    matchedByClientId[client.id].matchedReasons.add(reason);
  };

  for (const row of rows) {
    const rawAccountId = normalizeMatchText(
      row.accountId || (row as any).account_id || ''
    );
    const rawAccountName = normalizeMatchText(
      row.accountName || (row as any).account_name || ''
    );
    const rawEmailSubject = normalizeMatchText(
      row.emailSubject || (row as any).sourceSubject || ''
    );
    const rawCampaignText = normalizeMatchText(
      `${row.campaignName || ''} ${row.adName || ''}`
    );

    let matchedClient: ClientWithRouting | null = null;
    let matchReason: 'account' | 'email_subject' | 'campaign_keyword' | null = null;

    // 1. Check Ad Account ID / Name
    if (rawAccountId || rawAccountName) {
      for (const entry of preparedClients) {
        if (entry.accountIds.length === 0) continue;
        const hit = entry.accountIds.some(
          (acc) =>
            (rawAccountId && (rawAccountId === acc || rawAccountId.includes(acc))) ||
            (rawAccountName && rawAccountName.includes(acc))
        );
        if (hit) {
          matchedClient = entry.client;
          matchReason = 'account';
          break;
        }
      }
    }

    // 2. Check Gmail Email Subject Keywords
    if (!matchedClient && rawEmailSubject) {
      let bestLen = 0;
      for (const entry of preparedClients) {
        for (const kw of entry.subjectKeywords) {
          if (rawEmailSubject.includes(kw) && kw.length > bestLen) {
            bestLen = kw.length;
            matchedClient = entry.client;
            matchReason = 'email_subject';
          }
        }
      }
    }

    // 3. Check Campaign / Ad Name Keywords (longest specific keyword wins)
    if (!matchedClient && rawCampaignText) {
      let bestLen = 0;
      for (const entry of preparedClients) {
        for (const kw of entry.campaignKeywords) {
          if (rawCampaignText.includes(kw) && kw.length > bestLen) {
            bestLen = kw.length;
            matchedClient = entry.client;
            matchReason = 'campaign_keyword';
          }
        }
      }
    }

    if (matchedClient && matchReason) {
      assignRow(matchedClient, row, matchReason);
    } else {
      unmatchedRows.push(row);
    }
  }

  const matchedCount = rows.length - unmatchedRows.length;

  return {
    matchedByClientId,
    unmatchedRows,
    totalProcessed: rows.length,
    matchedCount,
  };
}

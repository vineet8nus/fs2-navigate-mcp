/**
 * tools/navigation/navigate.ts
 *
 * The single tool: get_fiori_navigation_link
 *
 * Builds a Fiori Launchpad deep-link URL from explicit keys (Mode A) and/or the
 * raw JSON response of another MCP tool passed in `sourceData` (Mode B).
 */

import { z } from 'zod';
import { buildBaseHash } from '../../config/flp';
import { INTENTS, DocumentType, CanonicalKey, IntentDef } from './intents';
import { parseSourceData, resolveKey, aliasesFor } from './extract';

export const navigateSchema = z.object({
  documentType: z
    .enum([
      'supplier_invoice',
      'supplier',
      'vendor',
      'customer',
      'customer_balances',
      'accounting_document',
      'posting_document',
      'manage_journal_entry',
      'business_partner',
      'sales_order',
    ])
    .describe(
      'Type of SAP document to navigate to. ' +
        'supplier_invoice | supplier | vendor | customer | customer_balances | ' +
        'accounting_document | posting_document | manage_journal_entry | business_partner | sales_order'
    ),

  documentNumber: z
    .string()
    .optional()
    .describe('Primary document key — invoice no, accounting doc no, supplier/customer/BP no, sales order no.'),

  companyCode: z
    .string()
    .optional()
    .describe('SAP Company Code, e.g. N001 (NUS) or N003. Required for FI documents.'),

  fiscalYear: z
    .string()
    .optional()
    .describe('Fiscal year, e.g. 2025. Required for FI / supplier-invoice / journal documents.'),

  item: z
    .string()
    .optional()
    .describe('Accounting document item, e.g. 001. Defaults to 001 for accounting/posting documents.'),

  sourceData: z
    .string()
    .optional()
    .describe(
      'Raw JSON response from another MCP tool (FI/AR/AP/BP). The keys (document number, ' +
        'company code, fiscal year, etc.) are auto-extracted from it. Prefer this when you ' +
        'already have a previous tool response.'
    ),

  linkLabel: z.string().optional().describe('Optional override for the human-readable link label.'),
});

export type NavigateInput = z.infer<typeof navigateSchema>;

export interface NavigationResult {
  success: boolean;
  documentType?: DocumentType;
  semanticObject?: string;
  action?: string;
  resolvedKeys?: Record<string, string>;
  verified?: boolean;
  label?: string;
  url?: string;
  markdown?: string;
  message?: string;
  hint?: string;
  error?: string;
}

/** Maps explicit input fields onto canonical key names for a given document type. */
function explicitFor(canonical: CanonicalKey, input: NavigateInput, intent: IntentDef): string | undefined {
  if (canonical === intent.primaryKey) return input.documentNumber;
  if (canonical === 'CompanyCode') return input.companyCode;
  if (canonical === 'FiscalYear') return input.fiscalYear;
  if (canonical === 'AccountingDocumentItem') return input.item;
  return undefined;
}

/** Default value for a canonical key (only the doc item defaults). */
function defaultFor(canonical: CanonicalKey): string | undefined {
  if (canonical === 'AccountingDocumentItem') return '001';
  return undefined;
}

/**
 * Build the query string manually. Business key values on this tenant are
 * alphanumeric (e.g. N001, 5400000050) so no percent-encoding is needed, and
 * the inner route must remain literal (contains '/' and '\'').
 */
function buildQuery(params: Array<[string, string]>): string {
  return params.map(([k, v]) => `${k}=${v}`).join('&');
}

export function getNavigationLink(input: NavigateInput): NavigationResult {
  const intent = INTENTS[input.documentType as DocumentType];
  if (!intent) {
    return { success: false, error: `Unknown documentType: ${input.documentType}` };
  }

  const extracted = parseSourceData(input.sourceData);

  // Resolve every key that may appear (required + optional)
  const allKeys: CanonicalKey[] = Array.from(
    new Set<CanonicalKey>([...(intent.requiredKeys || []), ...(intent.optionalKeys || [])])
  );

  const requiredSet = new Set<CanonicalKey>(intent.requiredKeys);
  const resolved: Record<string, string> = {};
  for (const key of allKeys) {
    let value = resolveKey(key, explicitFor(key, input, intent), extracted);
    // Defaults apply ONLY to required keys (e.g. AccountingDocumentItem -> 001),
    // never to optional context keys.
    if (value == null && requiredSet.has(key)) {
      value = defaultFor(key);
    }
    if (value != null) resolved[key] = value;
  }

  // Validate required keys
  const missing = intent.requiredKeys.filter((k) => !resolved[k]);
  if (missing.length > 0) {
    const details = missing
      .map((k) => `'${k}' (aliases searched: ${aliasesFor(k).join(', ')})`)
      .join('; ');
    return {
      success: false,
      documentType: input.documentType as DocumentType,
      error:
        `Missing required key(s) for documentType '${input.documentType}': ${details}. ` +
        `Provide them explicitly or include them in sourceData.`,
      hint: intent.hint,
    };
  }

  // Build URL
  const base = buildBaseHash();
  const params = intent.buildParams(resolved);
  const query = buildQuery(params);
  const innerRoute = intent.buildInnerRoute(resolved);
  const url = `${base}${intent.semanticObject}-${intent.action}?${query}${innerRoute}`;

  const label = input.linkLabel || intent.labelTemplate(resolved);

  return {
    success: true,
    documentType: input.documentType as DocumentType,
    semanticObject: intent.semanticObject,
    action: intent.action,
    resolvedKeys: resolved,
    verified: intent.verified,
    label,
    url,
    markdown: `🔗 [${label}](${url})`,
    message: `Here is your Fiori link to ${label}: ${url}`,
    ...(intent.hint ? { hint: intent.hint } : {}),
  };
}

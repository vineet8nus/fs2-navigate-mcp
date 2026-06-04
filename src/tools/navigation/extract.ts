/**
 * tools/navigation/extract.ts
 *
 * Mode B support: parse the raw JSON response of another MCP tool and extract
 * the business keys needed for navigation, using a field-alias map.
 */

import { CanonicalKey } from './intents';

// ── Field-alias map: canonical key → accepted source field names ──────────
const ALIASES: Record<CanonicalKey, string[]> = {
  AccountingDocument: [
    'AccountingDocument', 'accountingDocument', 'DocumentNumber', 'documentNumber',
    'Belnr', 'belnr', 'ObjectKey', 'objectKey', 'JournalEntry', 'journalEntry',
  ],
  CompanyCode: ['CompanyCode', 'companyCode', 'Bukrs', 'bukrs', 'CompCode', 'compCode'],
  FiscalYear: ['FiscalYear', 'fiscalYear', 'Gjahr', 'gjahr', 'Year', 'year'],
  AccountingDocumentItem: [
    'AccountingDocumentItem', 'accountingDocumentItem', 'Item', 'item', 'Buzei', 'buzei', 'LineItem', 'lineItem',
  ],
  SupplierInvoice: [
    'SupplierInvoice', 'supplierInvoice', 'InvoiceNumber', 'invoiceNumber',
    'SupplierInvoiceID', 'supplierInvoiceId', 'SupplierInvoiceIDByInvcgParty',
  ],
  Supplier: ['Supplier', 'supplier', 'Lifnr', 'lifnr', 'Vendor', 'vendor', 'SupplierNumber', 'supplierNumber', 'InvoicingParty'],
  Customer: ['Customer', 'customer', 'Kunnr', 'kunnr', 'CustomerNumber', 'customerNumber'],
  BusinessPartner: ['BusinessPartner', 'businessPartner', 'Partner', 'partner', 'BPNumber', 'bpNumber', 'BusinessPartnerNumber'],
  SalesOrder: ['SalesOrder', 'salesOrder', 'SalesDocument', 'salesDocument', 'VBELN', 'vbeln', 'SalesOrderNumber'],
};

/**
 * Parse a raw JSON string (the response of another MCP tool) into a flat object,
 * unwrapping common envelope shapes.
 */
export function parseSourceData(raw: string | undefined): Record<string, any> {
  if (!raw) return {};

  let parsed: any;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    // Not JSON — nothing to extract
    return {};
  }

  return unwrap(parsed);
}

function unwrap(obj: any): Record<string, any> {
  if (obj == null) return {};

  // Array → take first object element
  if (Array.isArray(obj)) {
    const firstObj = obj.find((x) => x && typeof x === 'object');
    return firstObj ? unwrap(firstObj) : {};
  }

  if (typeof obj !== 'object') return {};

  // MCP content block: { content: [{ type:'text', text:'<json>' }] }
  if (Array.isArray(obj.content)) {
    const textBlock = obj.content.find(
      (c: any) => c && c.type === 'text' && typeof c.text === 'string'
    );
    if (textBlock) {
      try {
        return unwrap(JSON.parse(textBlock.text));
      } catch {
        /* fall through */
      }
    }
  }

  // Build a merged flat view: top-level keys + nested data/result/d/value objects
  let merged: Record<string, any> = { ...obj };

  const nestedHolders = ['data', 'result', 'd', 'value', 'document', 'header', 'payload', 'response'];
  for (const holder of nestedHolders) {
    if (obj[holder] != null) {
      const nested = unwrap(obj[holder]);
      // top-level explicit values take priority over nested
      merged = { ...nested, ...merged };
    }
  }

  return merged;
}

/**
 * Resolve a single canonical key from explicit value first, then extracted source data.
 */
export function resolveKey(
  canonical: CanonicalKey,
  explicit: string | undefined,
  extracted: Record<string, any>
): string | undefined {
  if (explicit != null && String(explicit).trim() !== '') {
    return String(explicit).trim();
  }
  for (const alias of ALIASES[canonical]) {
    const val = extracted[alias];
    if (val != null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return undefined;
}

/** Expose the alias list for a key (used in error messages). */
export function aliasesFor(canonical: CanonicalKey): string[] {
  return ALIASES[canonical];
}

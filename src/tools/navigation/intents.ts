/**
 * tools/navigation/intents.ts
 *
 * Config-driven intent map. Each document type maps to a Fiori semantic object,
 * action, required business keys, query-param builder, inner-route builder and label.
 *
 * Verified intents (verified: true) were decoded from real working URLs on the
 * finsys-dev (NUS) tenant. Unverified intents (verified: false) follow standard
 * S/4HANA conventions and should be confirmed on the tenant before relying on them.
 */

export type DocumentType =
  | 'supplier_invoice'
  | 'supplier'
  | 'vendor'
  | 'customer'
  | 'customer_balances'
  | 'accounting_document'
  | 'posting_document'
  | 'manage_journal_entry'
  | 'business_partner'
  | 'sales_order';

/** Canonical business-key names used internally. */
export type CanonicalKey =
  | 'SupplierInvoice'
  | 'Supplier'
  | 'Customer'
  | 'AccountingDocument'
  | 'AccountingDocumentItem'
  | 'CompanyCode'
  | 'FiscalYear'
  | 'BusinessPartner'
  | 'SalesOrder';

export interface IntentDef {
  semanticObject: string;
  action: string;
  /** The canonical key that the generic `documentNumber` input maps to. */
  primaryKey: CanonicalKey;
  /** All canonical keys that must be resolved to build a valid link. */
  requiredKeys: CanonicalKey[];
  /** Optional keys included in the URL when available (improves context). */
  optionalKeys?: CanonicalKey[];
  /** Build the query-parameter object (order is preserved in output). */
  buildParams: (k: Record<string, string>) => Array<[string, string]>;
  /** Build the inner route (returns '' or a string starting with '&/'). */
  buildInnerRoute: (k: Record<string, string>) => string;
  /** Human-readable link label. */
  labelTemplate: (k: Record<string, string>) => string;
  verified: boolean;
  /** Optional hint surfaced to the agent (e.g. for unverified intents). */
  hint?: string;
}

export const INTENTS: Record<DocumentType, IntentDef> = {
  // ── 2.1 Supplier Invoice ───────────────────────────────────────────────
  supplier_invoice: {
    semanticObject: 'SupplierInvoice',
    action: 'process',
    primaryKey: 'SupplierInvoice',
    requiredKeys: ['SupplierInvoice', 'CompanyCode', 'FiscalYear'],
    buildParams: (k) => [
      ['SupplierInvoice', k.SupplierInvoice],
      ['CompanyCode', k.CompanyCode],
      ['FiscalYear', k.FiscalYear],
    ],
    buildInnerRoute: () => '&/display',
    labelTemplate: (k) => `View Supplier Invoice ${k.SupplierInvoice}`,
    verified: true,
  },

  // ── 2.2 Supplier Fact Sheet (also serves "vendor") ─────────────────────
  supplier: {
    semanticObject: 'Supplier',
    action: 'displayFactSheet',
    primaryKey: 'Supplier',
    requiredKeys: ['Supplier'],
    buildParams: (k) => [['Supplier', k.Supplier]],
    buildInnerRoute: (k) => `&/C_SupplierFs('${k.Supplier}')/`,
    labelTemplate: (k) => `View Supplier ${k.Supplier}`,
    verified: true,
  },

  // vendor is an alias of supplier on this S/4 system
  vendor: {
    semanticObject: 'Supplier',
    action: 'displayFactSheet',
    primaryKey: 'Supplier',
    requiredKeys: ['Supplier'],
    buildParams: (k) => [['Supplier', k.Supplier]],
    buildInnerRoute: (k) => `&/C_SupplierFs('${k.Supplier}')/`,
    labelTemplate: (k) => `View Vendor ${k.Supplier}`,
    verified: true,
  },

  // ── 2.3 Customer Fact Sheet (open items) ───────────────────────────────
  customer: {
    semanticObject: 'Customer',
    action: 'displayFactSheet',
    primaryKey: 'Customer',
    requiredKeys: ['Customer'],
    optionalKeys: ['CompanyCode', 'FiscalYear', 'AccountingDocument', 'AccountingDocumentItem'],
    buildParams: (k) => {
      const params: Array<[string, string]> = [['Customer', k.Customer]];
      if (k.CompanyCode) params.push(['CompanyCode', k.CompanyCode]);
      if (k.FiscalYear) params.push(['FiscalYear', k.FiscalYear]);
      if (k.AccountingDocument) params.push(['AccountingDocument', k.AccountingDocument]);
      if (k.AccountingDocumentItem) params.push(['AccountingDocumentItem', k.AccountingDocumentItem]);
      return params;
    },
    buildInnerRoute: (k) => `&/C_CustomerOP('${k.Customer}')/`,
    labelTemplate: (k) => `View Customer ${k.Customer}`,
    verified: true,
  },

  // ── 2.4 Customer Balances ──────────────────────────────────────────────
  customer_balances: {
    semanticObject: 'Customer',
    action: 'displayBalances',
    primaryKey: 'Customer',
    requiredKeys: ['Customer', 'CompanyCode'],
    buildParams: (k) => [
      ['Customer', k.Customer],
      ['CompanyCode', k.CompanyCode],
    ],
    buildInnerRoute: () => '',
    labelTemplate: (k) => `View Customer Balances ${k.Customer}`,
    verified: true,
  },

  // ── 2.5 Accounting Document / Journal Entry display ────────────────────
  accounting_document: {
    semanticObject: 'AccountingDocument',
    action: 'displayFactSheet',
    primaryKey: 'AccountingDocument',
    requiredKeys: ['AccountingDocument', 'CompanyCode', 'FiscalYear', 'AccountingDocumentItem'],
    buildParams: (k) => [
      ['AccountingDocument', k.AccountingDocument],
      ['CompanyCode', k.CompanyCode],
      ['FiscalYear', k.FiscalYear],
      ['AccountingDocumentItem', k.AccountingDocumentItem],
    ],
    buildInnerRoute: (k) =>
      `&/itemdetail/${k.CompanyCode}/${k.FiscalYear}/${k.AccountingDocument}/${k.AccountingDocumentItem}`,
    labelTemplate: (k) => `View Accounting Document ${k.AccountingDocument}`,
    verified: true,
  },

  // posting_document is an alias of accounting_document
  posting_document: {
    semanticObject: 'AccountingDocument',
    action: 'displayFactSheet',
    primaryKey: 'AccountingDocument',
    requiredKeys: ['AccountingDocument', 'CompanyCode', 'FiscalYear', 'AccountingDocumentItem'],
    buildParams: (k) => [
      ['AccountingDocument', k.AccountingDocument],
      ['CompanyCode', k.CompanyCode],
      ['FiscalYear', k.FiscalYear],
      ['AccountingDocumentItem', k.AccountingDocumentItem],
    ],
    buildInnerRoute: (k) =>
      `&/itemdetail/${k.CompanyCode}/${k.FiscalYear}/${k.AccountingDocument}/${k.AccountingDocumentItem}`,
    labelTemplate: (k) => `View Posting Document ${k.AccountingDocument}`,
    verified: true,
  },

  // ── 2.6 Manage Journal Entry (verification view) ───────────────────────
  manage_journal_entry: {
    semanticObject: 'VerificationJournalEntry',
    action: 'manage',
    primaryKey: 'AccountingDocument',
    requiredKeys: ['AccountingDocument', 'CompanyCode', 'FiscalYear'],
    buildParams: (k) => [
      ['AccountingDocument', k.AccountingDocument],
      ['CompanyCode', k.CompanyCode],
      ['FiscalYear', k.FiscalYear],
    ],
    buildInnerRoute: (k) =>
      `&/detail/${k.CompanyCode}/${k.FiscalYear}/${k.AccountingDocument}`,
    labelTemplate: (k) => `Manage Journal Entry ${k.AccountingDocument}`,
    verified: true,
  },

  // ── 3.1 Business Partner (UNVERIFIED) ──────────────────────────────────
  business_partner: {
    semanticObject: 'BusinessPartner',
    action: 'displayFactSheet',
    primaryKey: 'BusinessPartner',
    requiredKeys: ['BusinessPartner'],
    buildParams: (k) => [['BusinessPartner', k.BusinessPartner]],
    // TODO: verify on tenant
    buildInnerRoute: (k) => `&/C_BusinessPartner('${k.BusinessPartner}')/`,
    labelTemplate: (k) => `View Business Partner ${k.BusinessPartner}`,
    verified: false,
    hint: 'Business Partner intent is unverified on this tenant. On this system suppliers/customers use Supplier-/Customer- fact sheets — if this link fails, try documentType "supplier" or "customer".',
  },

  // ── 3.2 Sales Order (UNVERIFIED) ───────────────────────────────────────
  sales_order: {
    semanticObject: 'SalesOrder',
    action: 'display',
    primaryKey: 'SalesOrder',
    requiredKeys: ['SalesOrder'],
    // TODO: verify on tenant (may require an inner route)
    buildParams: (k) => [['SalesOrder', k.SalesOrder]],
    buildInnerRoute: () => '',
    labelTemplate: (k) => `View Sales Order ${k.SalesOrder}`,
    verified: false,
    hint: 'Sales Order intent is unverified on this tenant; confirm the semantic object/action and whether an inner route is required.',
  },
};

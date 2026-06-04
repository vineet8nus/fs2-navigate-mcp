/**
 * test/test-tool.ts
 *
 * Validates the URL builder against the verified example URLs from the spec,
 * and exercises both Mode A (explicit keys) and Mode B (sourceData extraction).
 *
 * Run: npx ts-node src/test/test-tool.ts
 */

// Ensure a deterministic FLP base for tests
process.env.FLP_BASE_URL =
  'https://finsys-dev.hec.nus.edu.sg/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=250#';

import { getNavigationLink } from '../tools/navigation/navigate';

const BASE =
  'https://finsys-dev.hec.nus.edu.sg/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=250#';

let passed = 0;
let failed = 0;

function check(name: string, actual: string | undefined, expected: string) {
  if (actual === expected) {
    console.log(`✅ ${name}`);
    passed++;
  } else {
    console.error(`❌ ${name}`);
    console.error(`   expected: ${expected}`);
    console.error(`   actual:   ${actual}`);
    failed++;
  }
}

function checkTrue(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`✅ ${name}`);
    passed++;
  } else {
    console.error(`❌ ${name}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

console.log('\n=== fs2-navigate-mcp tests ===\n');

// ── 2.1 Supplier Invoice ─────────────────────────────────────────────────
check(
  'supplier_invoice (Mode A)',
  getNavigationLink({
    documentType: 'supplier_invoice',
    documentNumber: '5400000050',
    companyCode: 'N001',
    fiscalYear: '2020',
  }).url,
  `${BASE}SupplierInvoice-process?SupplierInvoice=5400000050&CompanyCode=N001&FiscalYear=2020&/display`
);

// ── 2.2 Supplier ─────────────────────────────────────────────────────────
check(
  'supplier (Mode A)',
  getNavigationLink({ documentType: 'supplier', documentNumber: '1001016' }).url,
  `${BASE}Supplier-displayFactSheet?Supplier=1001016&/C_SupplierFs('1001016')/`
);

// vendor alias
check(
  'vendor alias',
  getNavigationLink({ documentType: 'vendor', documentNumber: '1001016' }).url,
  `${BASE}Supplier-displayFactSheet?Supplier=1001016&/C_SupplierFs('1001016')/`
);

// ── 2.3 Customer ─────────────────────────────────────────────────────────
check(
  'customer (Mode A with FI context)',
  getNavigationLink({
    documentType: 'customer',
    documentNumber: '1001060',
    companyCode: 'N001',
    fiscalYear: '2026',
  }).url,
  `${BASE}Customer-displayFactSheet?Customer=1001060&CompanyCode=N001&FiscalYear=2026&/C_CustomerOP('1001060')/`
);

// ── 2.4 Customer Balances ────────────────────────────────────────────────
check(
  'customer_balances (Mode A)',
  getNavigationLink({
    documentType: 'customer_balances',
    documentNumber: '1001002',
    companyCode: 'N003',
  }).url,
  `${BASE}Customer-displayBalances?Customer=1001002&CompanyCode=N003`
);

// ── 2.5 Accounting Document ──────────────────────────────────────────────
check(
  'accounting_document (Mode A, item defaults to 001)',
  getNavigationLink({
    documentType: 'accounting_document',
    documentNumber: '20000002',
    companyCode: 'N001',
    fiscalYear: '2026',
  }).url,
  `${BASE}AccountingDocument-displayFactSheet?AccountingDocument=20000002&CompanyCode=N001&FiscalYear=2026&AccountingDocumentItem=001&/itemdetail/N001/2026/20000002/001`
);

// posting_document alias
check(
  'posting_document alias',
  getNavigationLink({
    documentType: 'posting_document',
    documentNumber: '20000002',
    companyCode: 'N001',
    fiscalYear: '2026',
    item: '001',
  }).url,
  `${BASE}AccountingDocument-displayFactSheet?AccountingDocument=20000002&CompanyCode=N001&FiscalYear=2026&AccountingDocumentItem=001&/itemdetail/N001/2026/20000002/001`
);

// ── 2.6 Manage Journal Entry ─────────────────────────────────────────────
check(
  'manage_journal_entry (Mode A)',
  getNavigationLink({
    documentType: 'manage_journal_entry',
    documentNumber: '5400000312',
    companyCode: 'N001',
    fiscalYear: '2025',
  }).url,
  `${BASE}VerificationJournalEntry-manage?AccountingDocument=5400000312&CompanyCode=N001&FiscalYear=2025&/detail/N001/2025/5400000312`
);

// ── Mode B: source-data extraction ───────────────────────────────────────
const apResponse = JSON.stringify({
  success: true,
  data: {
    SupplierInvoice: '5400000050',
    CompanyCode: 'N001',
    FiscalYear: '2020',
    InvoicingParty: '1001016',
    DocumentCurrency: 'SGD',
  },
});

check(
  'supplier_invoice (Mode B, sourceData only)',
  getNavigationLink({ documentType: 'supplier_invoice', sourceData: apResponse }).url,
  `${BASE}SupplierInvoice-process?SupplierInvoice=5400000050&CompanyCode=N001&FiscalYear=2020&/display`
);

const journalEnvelope = JSON.stringify({
  content: [
    {
      type: 'text',
      text: JSON.stringify({ Belnr: '5400000312', Bukrs: 'N001', Gjahr: '2025' }),
    },
  ],
});

check(
  'manage_journal_entry (Mode B, Belnr/Bukrs/Gjahr + content envelope)',
  getNavigationLink({ documentType: 'manage_journal_entry', sourceData: journalEnvelope }).url,
  `${BASE}VerificationJournalEntry-manage?AccountingDocument=5400000312&CompanyCode=N001&FiscalYear=2025&/detail/N001/2025/5400000312`
);

const arrayResponse = JSON.stringify({
  data: [{ Lifnr: '1001016' }],
});
check(
  'vendor (Mode B, data array + Lifnr alias)',
  getNavigationLink({ documentType: 'vendor', sourceData: arrayResponse }).url,
  `${BASE}Supplier-displayFactSheet?Supplier=1001016&/C_SupplierFs('1001016')/`
);

const miss = getNavigationLink({ documentType: 'manage_journal_entry', documentNumber: '5400000312' });
checkTrue(
  'missing-key returns success:false naming the key',
  miss.success === false && /CompanyCode/.test(miss.error || '') && /FiscalYear/.test(miss.error || ''),
  miss.error
);

const bp = getNavigationLink({ documentType: 'business_partner', documentNumber: '1009999' });
checkTrue('business_partner returns verified:false + hint', bp.verified === false && !!bp.hint, JSON.stringify(bp));

const so = getNavigationLink({ documentType: 'sales_order', documentNumber: '5000001' });
checkTrue('sales_order returns verified:false', so.verified === false, JSON.stringify(so));

const allUrls = [
  getNavigationLink({ documentType: 'supplier_invoice', documentNumber: '5400000050', companyCode: 'N001', fiscalYear: '2020' }).url,
  getNavigationLink({ documentType: 'customer', documentNumber: '1001060', companyCode: 'N001', fiscalYear: '2026' }).url,
].join(' ');
const banned = ['sap-xapp-state', 'sap-iapp-state', 'sap-app-origin-hint', 'sap-ushell-navmode', 'basicSearch'];
checkTrue(
  'no transient/session tokens in output URLs',
  banned.every((b) => !allUrls.includes(b))
);

const md = getNavigationLink({ documentType: 'supplier', documentNumber: '1001016' }).markdown || '';
checkTrue('markdown link is clickable format', md.startsWith('🔗 [') && md.includes(']('), md);

console.log(`\n=== ${passed} passed, ${failed} failed ===\n`);
if (failed > 0) process.exit(1);

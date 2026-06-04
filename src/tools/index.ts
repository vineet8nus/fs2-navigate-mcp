/**
 * tools/index.ts — Tool registry
 */

import { z } from 'zod';
import { navigateSchema, getNavigationLink } from './navigation/navigate';

export interface MCPTool {
  name: string;
  description: string;
  schema: z.ZodObject<any>;
  handler: (input: any) => Promise<any> | any;
}

export const ALL_TOOLS: MCPTool[] = [
  {
    name: 'get_fiori_navigation_link',
    description:
      'Generate a clickable SAP Fiori Launchpad deep-link URL for a document. ' +
      'Call this after retrieving or posting a document in the FI/AR/AP/BP assistants to ' +
      'give the user a direct link to open it in Fiori. ' +
      'Preferred usage: pass documentType plus the full JSON response from the previous ' +
      'tool in sourceData — keys are auto-extracted. ' +
      'Supported documentType: supplier_invoice, supplier, vendor, customer, customer_balances, ' +
      'accounting_document, posting_document, manage_journal_entry, business_partner, sales_order. ' +
      'Always show the returned markdown link in your reply.',
    schema: navigateSchema,
    handler: getNavigationLink,
  },
];

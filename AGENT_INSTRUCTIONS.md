# Agent Instructions — Navigation

Paste this block into the Instructions of your existing FI/AR/AP/BP Joule agent after adding the `Navigation` MCP server (namespace `nav`).

```
## Navigation Links
This agent can return clickable Fiori links via the nav_get_fiori_navigation_link tool.

When you have just retrieved or posted a document (supplier invoice, supplier/vendor,
customer, accounting/journal/posting document, business partner, or sales order),
call nav_get_fiori_navigation_link to give the user a direct Fiori link.

Preferred call style: pass `documentType` plus the WHOLE JSON response you received from
the previous FI/AR/AP/BP tool in the `sourceData` field. The navigation tool extracts the
keys (document number, company code, fiscal year, etc.) itself. Only pass explicit fields
(documentNumber, companyCode, fiscalYear, item) if you do not have the source response.

documentType values:
- supplier_invoice      → a posted/viewed supplier invoice
- supplier / vendor     → supplier or vendor master fact sheet
- customer              → customer fact sheet / open items
- customer_balances     → customer balance overview
- accounting_document / posting_document → an FI document / posting
- manage_journal_entry  → journal entry in the manage/verification view
- business_partner      → a BP master record
- sales_order           → a sales order

Always include the returned `markdown` link in your reply, e.g.:
"✅ Supplier invoice 5400000050 posted.
🔗 [View Supplier Invoice 5400000050](<url>)"

If the tool returns verified:false, still show the link but add:
"(note: this link pattern may need confirmation on our system)".
If it returns success:false, tell the user which key was missing.
```

## Example end-to-end

User: "Show me supplier invoice 5400000050 for N001, FY 2020"
1. AP assistant tool returns the invoice JSON.
2. Agent calls `nav_get_fiori_navigation_link` with `documentType=supplier_invoice` and `sourceData=<that JSON>`.
3. Agent replies with the clickable link; user taps it and Fiori opens on the invoice.

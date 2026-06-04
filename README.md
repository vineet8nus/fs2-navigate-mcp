# fs2-navigate-mcp

A standalone **SAP Fiori navigation MCP server** for Joule. It generates clickable Fiori Launchpad deep-link URLs for SAP documents and is designed to be added **on top of** existing FI / AR / AP / BP Joule assistants. Other agents/MCP tools pass their JSON responses to this server, which extracts the document keys and returns a ready-to-click link.

- **No SAP calls** — pure URL construction. No destination, no XSUAA required.
- **Two input modes** — explicit keys, or `sourceData` (raw JSON from another tool, keys auto-extracted).
- **Tenant-aware** — intents and URL patterns decoded from the live `finsys-dev` (NUS) on-prem ABAP Fiori Launchpad.

---

## Tool

### `get_fiori_navigation_link`

| Input | Required | Notes |
|---|---|---|
| `documentType` | ✅ | One of the supported types (below) |
| `documentNumber` | ⬜ | Primary key (invoice/doc/partner/SO number) |
| `companyCode` | ⬜ | e.g. `N001`, `N003` |
| `fiscalYear` | ⬜ | e.g. `2025` |
| `item` | ⬜ | Accounting doc item, defaults to `001` |
| `sourceData` | ⬜ | Raw JSON from a previous MCP tool — keys auto-extracted |
| `linkLabel` | ⬜ | Override the link label |

**Supported `documentType` values**

| Value | Fiori intent | Verified |
|---|---|---|
| `supplier_invoice` | `SupplierInvoice-process` + `/display` | ✅ |
| `supplier` / `vendor` | `Supplier-displayFactSheet` + `/C_SupplierFs(...)` | ✅ |
| `customer` | `Customer-displayFactSheet` + `/C_CustomerOP(...)` | ✅ |
| `customer_balances` | `Customer-displayBalances` | ✅ |
| `accounting_document` / `posting_document` | `AccountingDocument-displayFactSheet` + `/itemdetail/...` | ✅ |
| `manage_journal_entry` | `VerificationJournalEntry-manage` + `/detail/...` | ✅ |
| `business_partner` | `BusinessPartner-displayFactSheet` | ⚠️ unverified |
| `sales_order` | `SalesOrder-display` | ⚠️ unverified |

**Output**
```json
{
  "success": true,
  "documentType": "supplier_invoice",
  "semanticObject": "SupplierInvoice",
  "action": "process",
  "resolvedKeys": { "SupplierInvoice": "5400000050", "CompanyCode": "N001", "FiscalYear": "2020" },
  "verified": true,
  "label": "View Supplier Invoice 5400000050",
  "url": "https://finsys-dev.hec.nus.edu.sg/.../FioriLaunchpad.html?sap-client=250#SupplierInvoice-process?SupplierInvoice=5400000050&CompanyCode=N001&FiscalYear=2020&/display",
  "markdown": "🔗 [View Supplier Invoice 5400000050](<url>)",
  "message": "Here is your Fiori link to View Supplier Invoice 5400000050: <url>"
}
```

---

## Local development

```bash
npm install
npm run build
npm test          # 16 assertions, validates against verified example URLs
npm run dev       # hot-reload local server on :8080
```

Smoke test:
```bash
curl localhost:8080/health
```

---

## Deploy to BTP Cloud Foundry

```bash
cf login -a https://api.cf.ap11.hana.ondemand.com --sso   # or use passcode
cf target -o "<your-org>" -s dev
npm install && npm run build
cf push                                                    # uses manifest.yaml
cf app fs2-navigate-mcp                                    # confirm "running"
curl https://fs2-navigate-mcp.cfapps.ap11.hana.ondemand.com/health
```

The `deploy.sh` script wraps build + push.

---

## Register in SAP Build Code (add to the FI/AR/AP/BP agent)

**1. BTP Destination** (Connectivity → Destinations):

| Field | Value |
|---|---|
| Name | `FS2-NAVIGATE-MCP` |
| Type | `HTTP` |
| URL | `https://fs2-navigate-mcp.cfapps.ap11.hana.ondemand.com` |
| Proxy Type | `Internet` |
| Authentication | `NoAuthentication` |
| `HTML5.DynamicDestination` | `true` |
| `BuildCode.MCP` | `true` |

**2. Add MCP Server** to the agent:

| Field | Value |
|---|---|
| Name | `Navigation` |
| Path | `/mcp` |
| Namespace | `nav` |
| Timeout | `10` |
| Destination | `FS2-NAVIGATE-MCP` |

**3. Agent instructions** — see `AGENT_INSTRUCTIONS.md`.

---

## Configuration

| Env var | Default | Notes |
|---|---|---|
| `FLP_BASE_URL` | finsys-dev launchpad URL | **Must end with `#`** |
| `SAP_CLIENT` | `250` | |
| `PORT` | `8080` | Injected by CF |

---

## Project layout

```
src/
├── server.ts                    StreamableHTTP MCP server (binds $PORT)
├── config/flp.ts                FLP base URL config + validation
├── tools/
│   ├── index.ts                 tool registry (ALL_TOOLS)
│   └── navigation/
│       ├── navigate.ts          schema + handler
│       ├── intents.ts           intent config map (verified + unverified)
│       └── extract.ts           sourceData parser + field-alias resolver
└── test/test-tool.ts            URL validation tests
```

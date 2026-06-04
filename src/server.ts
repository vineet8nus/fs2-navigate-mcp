/**
 * server.ts — fs2-navigate-mcp
 *
 * StreamableHTTP MCP server for BTP Cloud Foundry.
 * CRITICAL: binds to process.env.PORT (CF injects it) or CF crashes the app.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import http, { IncomingMessage, ServerResponse } from 'http';
import { ALL_TOOLS } from './tools/index';
import { getFlpConfig } from './config/flp';

function createMCPServer(): McpServer {
  const server = new McpServer({
    name: 'fs2-navigate-mcp',
    version: '1.0.0',
    description: 'SAP Fiori navigation deep-link MCP server for Joule FI/AR/AP/BP assistants',
  });

  for (const tool of ALL_TOOLS) {
    server.tool(tool.name, tool.description, tool.schema.shape, async (input: Record<string, any>) => {
      try {
        const parsed = tool.schema.parse(input);
        const result = await tool.handler(parsed);
        return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] };
      } catch (error: any) {
        return {
          content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: error.message }) }],
          isError: true,
        };
      }
    });
  }
  return server;
}

async function handleRequest(req: IncomingMessage, res: ServerResponse) {
  // Public health check
  if (req.method === 'GET' && (req.url === '/health' || req.url === '/')) {
    let flpConfigured = false;
    let flpBase = 'NOT SET';
    try {
      const cfg = getFlpConfig();
      flpConfigured = true;
      flpBase = cfg.baseHash;
    } catch {
      /* leave defaults */
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        server: 'fs2-navigate-mcp',
        version: '1.0.0',
        tools: ALL_TOOLS.map((t) => t.name),
        flpConfigured,
        flpBase,
      })
    );
    return;
  }

  // MCP endpoint
  if ((req.method === 'POST' || req.method === 'GET') && req.url === '/mcp') {
    const server = createMCPServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => transport.close());
    await server.connect(transport);
    await transport.handleRequest(req, res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found. Use POST /mcp or GET /health' }));
}

async function main() {
  const port = parseInt(process.env.PORT || '8080', 10);

  const httpServer = http.createServer(async (req, res) => {
    try {
      await handleRequest(req, res);
    } catch (err: any) {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    }
  });

  httpServer.listen(port, '0.0.0.0', () => {
    let flpBase = 'NOT SET';
    try {
      flpBase = getFlpConfig().baseHash;
    } catch {
      /* ignore */
    }
    console.error(`[fs2-navigate-mcp] started on port ${port}`);
    console.error(`[fs2-navigate-mcp] FLP_BASE_URL = ${flpBase}`);
    console.error(`[fs2-navigate-mcp] tools = ${ALL_TOOLS.map((t) => t.name).join(', ')}`);
  });
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});

import {agentTools, mcpServer, toolDescriptions, ToolInputError} from '../../../lib/agentTools';
import {limit} from '../../../lib/rateLimit';

/**
 * A read-only MCP server (Model Context Protocol, Streamable HTTP transport, stateless): AI agents can list
 * consultations and courses, calculate numerology numbers and get booking links (tools in lib/agentTools.js).
 * Advertised by /.well-known/mcp/server-card.json. No sessions, no streaming, no stored data: every POST is one
 * JSON-RPC request answered with JSON.
 */
const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_BODY = 64 * 1024;
const CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id'};

const reply = (id, result) => Response.json({jsonrpc: '2.0', id, result}, {headers: CORS});
const failure = (id, code, message, status = 200) => Response.json({jsonrpc: '2.0', id: id ?? null, error: {code, message}}, {status, headers: CORS});

function callTool(id, params) {
  const tool = agentTools.find((t) => t.name === params?.name);
  if (!tool) return failure(id, -32602, `Unknown tool: ${String(params?.name ?? '')}`);
  try {
    const result = tool.run(params.arguments ?? {});
    return reply(id, {content: [{type: 'text', text: JSON.stringify(result)}], structuredContent: result});
  } catch (e) {
    if (e instanceof ToolInputError) return reply(id, {content: [{type: 'text', text: e.message}], isError: true});
    throw e;
  }
}

export async function POST(request) {
  const slow = limit(request, 'mcp', 120, 60_000);
  if (slow) return slow;
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return failure(null, -32600, 'Request too large.', 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return failure(null, -32600, 'Request too large.', 413);
  let message;
  try { message = JSON.parse(text); } catch { return failure(null, -32700, 'Parse error.', 400); }
  if (!message || Array.isArray(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') return failure(message?.id, -32600, 'Invalid request: send one JSON-RPC 2.0 message.', 400);
  const {id, method, params} = message;
  // Notifications (no id), such as notifications/initialized, need no answer.
  if (id === undefined || id === null) return new Response(null, {status: 202, headers: CORS});
  switch (method) {
    case 'initialize': return reply(id, {
      protocolVersion: PROTOCOL_VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOL_VERSIONS[0],
      capabilities: {tools: {listChanged: false}},
      serverInfo: {name: mcpServer.name, title: mcpServer.title, version: mcpServer.version},
      instructions: 'Read-only tools for NumericcVaastu (numerologist Adarshh Panndey, Delhi): consultations, courses, a numerology calculation and booking links. Booking is completed by the visitor on the website.',
    });
    case 'ping': return reply(id, {});
    case 'tools/list': return reply(id, {tools: toolDescriptions});
    case 'tools/call': return callTool(id, params);
    default: return failure(id, -32601, `Method not found: ${method}`);
  }
}

export function OPTIONS() {
  return new Response(null, {status: 204, headers: CORS});
}

/** No server-to-client stream is offered. */
export function GET() {
  return new Response('This MCP endpoint accepts JSON-RPC over POST.', {status: 405, headers: {...CORS, Allow: 'POST, OPTIONS'}});
}

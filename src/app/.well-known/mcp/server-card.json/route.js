import {mcpServer, toolDescriptions} from '../../../../lib/agentTools';
import {siteUrl} from '../../../../lib/site';

/** MCP Server Card (SEP-1649): tells agents where the site's MCP server is and what it offers. Built from lib/agentTools.js. */
export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    protocolVersion: '2025-06-18',
    serverInfo: {name: mcpServer.name, title: mcpServer.title, version: mcpServer.version},
    description: 'Read-only tools for NumericcVaastu, the practice of numerologist and Vastu consultant Adarshh Panndey in Rohini, New Delhi: consultations, courses, a numerology calculation from a date of birth, and booking links.',
    documentationUrl: `${siteUrl}/llms.txt`,
    transport: {type: 'streamable-http', endpoint: `${siteUrl}${mcpServer.endpoint}`},
    capabilities: {tools: {listChanged: false}},
    authentication: {required: false},
    tools: toolDescriptions.map(({name, title, description, inputSchema}) => ({name, title, description, inputSchema})),
  }, {headers: {'Access-Control-Allow-Origin': '*'}});
}

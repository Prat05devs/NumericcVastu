import {consultations, courses, priceLabels} from '../data/offers';
import {contact} from '../data/contact';
import {MISSING, NUMBERS, readChart} from './numerology';
import {reportPages} from '../data/reportPages';
import {siteUrl} from './site';

/**
 * Tools AI agents can call: the same read-only actions a visitor has on the site, described once and served two ways.
 *  - In the browser through WebMCP (components/AgentTools.jsx registers them on page load).
 *  - Over MCP at /api/mcp (app/api/mcp/route.js), advertised by /.well-known/mcp/server-card.json.
 * Every tool only reads public data or computes from the input; none stores, sends or books anything. Booking stays a
 * human step: get_booking_link returns the page where the visitor books.
 *
 * Each tool: name, title, description, inputSchema (JSON Schema), run(args) → JSON-serialisable result.
 * run throws ToolInputError for bad input, which both transports report as a tool error, not a server failure.
 */
export class ToolInputError extends Error {}

/** Identity of the MCP server, shared by /api/mcp and its Server Card. Bump version when tools change. */
export const mcpServer = {name: 'numericcvaastu', title: 'NumericcVaastu', version: '1.0.0', endpoint: '/api/mcp'};

const url = (path) => `${siteUrl}${path}`;
const offerCard = (offer) => ({
  id: offer.id, name: offer.name, category: offer.category, summary: offer.summary,
  // List prices; a running sale on the website may lower them at checkout.
  price: priceLabels(offer),
  page: url(`/${offer.kind === 'course' ? 'courses' : 'consultations'}/${offer.slug}`),
});
const ALL = [...consultations, ...courses];

export const agentTools = [
  {
    name: 'list_consultations',
    title: 'List consultations',
    description: 'Numerology and Vastu consultations with Adarshh Panndey (NumericcVaastu, Rohini, New Delhi; in person or online, in Hindi or English): what each covers, its price in INR and USD, and its page.',
    inputSchema: {type: 'object', properties: {}, additionalProperties: false},
    run: () => ({consultations: consultations.map(offerCard)}),
  },
  {
    name: 'list_courses',
    title: 'List numerology courses',
    description: 'Numerology courses taught by Adarshh Panndey at the NumericcVaastu Academy, from beginner to advanced: what each includes, its price in INR and USD, and its page.',
    inputSchema: {type: 'object', properties: {}, additionalProperties: false},
    run: () => ({courses: courses.map((c) => ({...offerCard(c), includes: c.inclusions.slice(0, 6)}))}),
  },
  {
    name: 'numerology_reading',
    title: 'Numerology numbers from a date of birth',
    description: 'Calculates the Mulank (root number), Bhagyank (destiny number), Lo Shu grid (present and missing numbers) and personal year numbers from a date of birth, using the same method as the free calculator on numericcvaastu.com. Interpretations are traditional and for reflection, not advice.',
    inputSchema: {
      type: 'object',
      properties: {date_of_birth: {type: 'string', description: 'Date of birth as YYYY-MM-DD, e.g. 1990-05-23.', pattern: '^\\d{4}-\\d{2}-\\d{2}$'}},
      required: ['date_of_birth'], additionalProperties: false,
    },
    run: ({date_of_birth: dob} = {}) => {
      let chart;
      try { chart = readChart(String(dob ?? '')); } catch (e) { throw new ToolInputError(e.message); }
      const about = (n) => ({number: n, planet: NUMBERS[n].planet, traits: NUMBERS[n].trait});
      return {
        mulank: about(chart.mulank), bhagyank: about(chart.bhagyank),
        lo_shu_grid: {present: chart.present, missing: chart.missing.map((n) => ({number: n, meaning: MISSING[n]})), counts: chart.counts},
        personal_years: chart.years,
        full_free_reading: url('/numerology-calculator'),
        pdf_reports: Object.fromEntries(reportPages.map((page) => [page.name, url(page.path)])),
      };
    },
  },
  {
    name: 'get_booking_link',
    title: 'Get a booking link',
    description: 'Returns the page where the visitor books a consultation or enrols in a course (the visitor completes the booking), plus WhatsApp and phone contact. Use an id from list_consultations or list_courses.',
    inputSchema: {
      type: 'object',
      properties: {offer_id: {type: 'string', description: 'The id of a consultation or course.', maxLength: 80}},
      required: ['offer_id'], additionalProperties: false,
    },
    run: ({offer_id: id} = {}) => {
      const offer = ALL.find((o) => o.id === id);
      if (!offer) throw new ToolInputError(`Unknown offer_id. Valid ids: ${ALL.map((o) => o.id).join(', ')}.`);
      return {
        offer: offer.name,
        book: offer.kind === 'course' ? url(`/courses/${offer.slug}`) : url(`/book-consultation?offer=${encodeURIComponent(offer.id)}`),
        whatsapp: `https://wa.me/${contact.whatsapp}`,
        phone: contact.phone,
      };
    },
  },
];

/** The tool list without run(), as both WebMCP and MCP describe tools. */
export const toolDescriptions = agentTools.map(({run: _run, ...tool}) => ({...tool, annotations: {readOnlyHint: true, openWorldHint: false}}));

import {Router} from 'express';
import {SiteFigures} from '@sc/contracts';
import {noStore, parse, route, send} from '../lib/http.js';
import {audit} from '../lib/audit.js';
import {logger} from '../lib/logger.js';
import {enqueue} from '../lib/outbox.js';
import {getSetting, putSetting} from '../lib/settings.js';
import {transaction} from '../lib/tx.js';
import {auditCtx, requireStaff, staffOf} from '../middleware/auth.js';
import {runOutbox} from '../services/jobs.js';

/**
 * The numbers the main website states (followers, views, consultations…). The team edits them under Website numbers;
 * the website reads them from here and is asked to refresh as soon as they are saved (job: site.revalidate).
 */
export const siteFiguresRouter = Router();
const r = siteFiguresRouter;

route(r, {method: 'get', path: '/site/figures', access: 'PUBLIC', tag: 'Content', summary: 'Numbers shown on the main website (only those saved in the back office)'}, async (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=30');
  send(res, (await getSetting('siteFigures')) ?? {});
});

route(r, {method: 'get', path: '/admin/site-figures', access: 'STAFF:cms.write', tag: 'Admin content', summary: 'Website numbers for editing'}, requireStaff('cms.write'), async (_req, res) => {
  noStore(res);
  send(res, (await getSetting('siteFigures')) ?? {});
});

route(r, {method: 'put', path: '/admin/site-figures', access: 'STAFF:cms.write', tag: 'Admin content', summary: 'Save the website numbers and refresh the site (audited)', body: SiteFigures}, requireStaff('cms.write'), async (req, res) => {
  const value = parse(SiteFigures, req.body);
  await transaction(async (tx) => {
    const before = await getSetting('siteFigures', tx);
    await putSetting('siteFigures', value, staffOf(res).user.id, tx);
    await audit(tx, auditCtx(req, res), 'site_figures.update', 'setting', 'siteFigures', {before, after: value});
    await enqueue(tx, 'site.revalidate', {tags: ['figures']}, null);
  });
  // Refresh the site straight away; the cron job retries if it cannot be reached.
  setImmediate(() => { runOutbox().catch((err) => logger.error({err}, 'site figures refresh failed')); });
  send(res, value);
});

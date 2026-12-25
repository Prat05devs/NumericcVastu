import {describe, expect, it} from 'vitest';
import {SITE_FIGURES} from '@sc/contracts';
import {Client, prisma, staff} from '../support/helpers.js';

describe('website numbers', () => {
  it('marketing can save them, the website reads them, and the site is asked to refresh', async () => {
    const team = await staff('MARKETING');
    const site = await new Client().init();
    expect((await team.put('/admin/site-figures', {followers: 26550, podcasts: 90})).status).toBe(200);
    expect((await site.get('/site/figures')).body.data).toEqual({followers: 26550, podcasts: 90});
    const jobs = await prisma.jobOutbox.findMany({where: {type: 'site.revalidate'}});
    expect(jobs.some((j) => JSON.stringify(j.payloadJson).includes('figures'))).toBe(true);
    expect(await prisma.auditLog.count({where: {action: 'site_figures.update'}})).toBeGreaterThan(0);
  });

  it('refuses wrong values, unknown names and staff without access', async () => {
    const team = await staff('MARKETING');
    for (const body of [{followers: 0}, {followers: -5}, {followers: 26.5}, {followers: '26,550'}, {somethingElse: 5}]) expect((await team.put('/admin/site-figures', body)).status, JSON.stringify(body)).toBe(422);
    expect((await (await staff('FINANCE')).put('/admin/site-figures', {followers: 5})).status).toBe(403);
    expect((await (await new Client().init()).put('/admin/site-figures', {followers: 5})).status).toBe(401);
  });

  it('every number has a different name', () => {
    expect(new Set(SITE_FIGURES.map((f) => f.key)).size).toBe(SITE_FIGURES.length);
  });
});

import {afterEach, expect, it, vi} from 'vitest';
import {pinPlace} from '../../src/services/pin-codes.js';

const answer = (offices: object[] | null) => vi.fn(async () => new Response(JSON.stringify([{PostOffice: offices}])));
const office = (Name: string, District: string, State: string, DeliveryStatus = 'Delivery') => ({Name, District, State, DeliveryStatus});
afterEach(() => vi.unstubAllGlobals());

it('fills in the city, state and areas, and asks the directory once for each PIN', async () => {
  const fetch = answer([office('Church Street ', 'Bangalore', 'Karnataka'), office('Vidhana Soudha', 'Bangalore', 'Karnataka', 'Non-Delivery')]);
  vi.stubGlobal('fetch', fetch);
  expect(await pinPlace('560001')).toEqual({known: true, city: 'Bangalore', state: 'Karnataka', areas: ['Church Street']});
  await pinPlace('560001');
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('writes Delhi, not its districts, and today’s name of a state', async () => {
  vi.stubGlobal('fetch', answer([office('Connaught Place', 'Central Delhi', 'Delhi')]));
  expect(await pinPlace('110001')).toMatchObject({city: 'Delhi', state: 'Delhi'});
  vi.stubGlobal('fetch', answer([office('Puri', 'Puri', 'Orissa')]));
  expect(await pinPlace('752001')).toMatchObject({state: 'Odisha'});
});
it('says when a PIN does not exist, and never gets in the way when the directory is down', async () => {
  vi.stubGlobal('fetch', answer(null));
  expect(await pinPlace('999999')).toMatchObject({known: false});
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('down'); }));
  expect(await pinPlace('400001')).toEqual({known: null, city: '', state: '', areas: []});
  vi.stubGlobal('fetch', answer([office('Fort', 'Mumbai', 'Maharashtra')]));
  expect(await pinPlace('400001')).toMatchObject({known: true, city: 'Mumbai'}); // a failure is not remembered
});

import {describe, expect, it} from 'vitest';
import {guidanceFor} from '../../src/sourcing/guidance.js';
import {priceItem} from '../../src/sourcing/pricing.js';
import {RivalFile, SupplierItem} from '../../src/sourcing/types.js';

const rivals = RivalFile.parse({checkedOn: '2026-12-25', items: [
  {range: 'BRACELET', handle: 'black-obsidian', title: 'Black Obsidian', price: 599},
  {range: 'BRACELET', handle: 'rose-quartz', title: 'Rose Quartz', price: 699},
  {range: 'BRACELET', handle: 'citrine', title: 'Citrine', price: 999},
  {range: 'BRACELET', handle: 'malachite', title: 'Malachite', price: 1999},
  {range: 'RUDRAKSHA', handle: '9-mukhi', title: '9 Mukhi', price: 7987, from: true},
  {range: 'YANTRA', handle: 'surya-budh', title: 'Surya Budh Yantra', price: 5100},
]});
const bracelet = (sizes: object[], more = {}) => SupplierItem.parse({
  range: 'BRACELET', slug: 'test', title: 'Test bracelet', stone: 'Test', natural: 'Natural',
  summary: 'A bracelet used only in this test.', body: 'A bracelet used only in this test, with a long enough description.',
  sizes: sizes.map((s) => ({label: '8 mm', weightGrams: 30, ...s})), ...more,
});

const yantra = (sizes: object[]) => SupplierItem.parse({range: 'YANTRA', slug: 'test-yantra', title: 'Surya Budh Yantra Silver Locket', yantra: 'Surya Budh', material: 'Silver', summary: 'A silver locket used only in this test.', body: 'A silver locket used only in this test, with a long enough description.', sizes: sizes.map((s) => ({label: 'One size', weightGrams: 10, ...s}))});

describe('selling prices from the rival shops', () => {
  it('sells a yantra at the rival’s price, and says when our own cost is missing', () => {
    expect(priceItem(yantra([{rival: 'surya-budh'}]), rivals)[0]).toMatchObject({basis: 'MATCHED', pricePaise: 510000n, marginPaise: null, warnings: ['COST_UNKNOWN']});
    expect(priceItem(yantra([{cost: 2000, rival: 'surya-budh'}]), rivals)[0]).toMatchObject({pricePaise: 510000n, marginPaise: 310000n, warnings: []});
  });
  it("sells at exactly the rival's price", () => {
    const [p] = priceItem(bracelet([{cost: 200, rival: 'rose-quartz'}]), rivals);
    expect(p).toMatchObject({basis: 'MATCHED', pricePaise: 69900n, marginPaise: 49900n, warnings: []});
  });
  it('warns when the rival price barely covers the cost', () => {
    const [p] = priceItem(bracelet([{cost: 1800, rival: 'malachite'}]), rivals);
    expect(p).toMatchObject({pricePaise: 199900n, warnings: ['LOW_MARGIN']});
  });
  it("suggests one of the rival's price points when it does not sell the item, and more for a larger size", () => {
    const priced = priceItem(bracelet([{cost: 200}, {label: '10 mm', cost: 210}]), rivals);
    expect(priced.map((p) => [p.basis, p.pricePaise])).toEqual([['SUGGESTED', 59900n], ['SUGGESTED', 69900n]]);
  });
  it('sells two versions that cost the same for the same price', () => {
    const priced = priceItem(bracelet([{label: 'Classic', cost: 500}, {label: 'Advance', cost: 500}]), rivals);
    expect(priced.map((p) => p.pricePaise)).toEqual([99900n, 99900n]);
  });
  it("does not jump across a gap in the rival's prices for a costly stone", () => {
    expect(priceItem(bracelet([{cost: 700}]), rivals)[0]).toMatchObject({basis: 'SUGGESTED', pricePaise: 199900n}); // ₹1,499 is only ₹500 less
    expect(priceItem(bracelet([{cost: 2400}]), rivals)[0]).toMatchObject({basis: 'SUGGESTED', pricePaise: 449900n}); // dearer than anything it sells
  });
  it('warns when a cost is suspiciously far below the rival', () => {
    const bead = SupplierItem.parse({...bracelet([{cost: 300, rival: '9-mukhi'}]), range: 'RUDRAKSHA', mukhi: 9, form: 'Single bead'});
    expect(priceItem(bead, rivals)[0]).toMatchObject({pricePaise: 798700n, warnings: ['COST_FAR_BELOW_RIVAL']});
  });
  it("never borrows a price from another range, and stops on a listing that isn't there", () => {
    expect(() => priceItem(bracelet([{cost: 300, rival: '9-mukhi'}]), rivals)).toThrow(/no BRACELET listing/);
  });
  it('refuses a status or origin the shop has no filter for', () => {
    expect(() => bracelet([{cost: 200}], {natural: 'Probably natural'})).toThrow();
  });
});

describe('what a piece is traditionally linked with', () => {
  const stone = (name: string, tradition: string) => guidanceFor(bracelet([{cost: 200}], {title: `${name} Bracelet`, stone: name, body: `A bracelet for this test. ${tradition} This is a traditional belief.`}));
  it('follows the product’s own description and the planet of its stone', () => {
    expect(stone('Rose Quartz', 'Traditionally linked with love and tenderness.')).toEqual({purposes: ['Love and relationships'], rashis: ['Taurus (Vrishabh)', 'Libra (Tula)'], mulanks: [6]});
  });
  it('says nothing the description does not say', () => {
    expect(stone('Unknown Stone', 'No tradition is recorded for it.')).toEqual({purposes: [], rashis: [], mulanks: []});
  });
  it('gives a Mulank piece to its own number, and a zodiac piece to its own sign only', () => {
    expect(stone('Ruling Number 5 (Mulank 5)', '')).toMatchObject({rashis: ['Gemini (Mithun)', 'Virgo (Kanya)'], mulanks: [5]});
    expect(stone('Leo (Simha) Zodiac', '')).toMatchObject({rashis: ['Leo (Simha)'], mulanks: []});
  });
  it('links a yantra to the planets in its name, not to its metal', () => {
    expect(guidanceFor(yantra([{rival: 'surya-budh'}]))).toMatchObject({mulanks: [1, 5], rashis: expect.arrayContaining(['Leo (Simha)', 'Virgo (Kanya)'])});
  });
  it('links a rudraksha by its mukhi', () => {
    const five = SupplierItem.parse({...bracelet([{cost: 300}]), range: 'RUDRAKSHA', mukhi: 5, form: 'Single bead'});
    expect(guidanceFor(five)).toMatchObject({mulanks: [3], rashis: ['Sagittarius (Dhanu)', 'Pisces (Meen)']});
  });
});

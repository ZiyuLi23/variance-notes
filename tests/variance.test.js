import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lineVariance, isMaterial, analyze, draftLine, draftSummary, money, extractFigures, unsupportedFigures, PLACEHOLDER } from '../src/variance.js';

const sample = JSON.parse(readFileSync(new URL('../data/sample-month.json', import.meta.url), 'utf8'));

test('sign convention: revenue up is good, expense up is bad', () => {
  assert.equal(lineVariance({ type: 'revenue', budget: 100, actual: 120 }).favorable, true);
  assert.equal(lineVariance({ type: 'expense', budget: 100, actual: 120 }).favorable, false);
  assert.equal(lineVariance({ type: 'expense', budget: 100, actual: 80 }).impact, 20);
});

test('materiality: AND needs both tests, OR needs one', () => {
  const big$small = lineVariance({ type: 'expense', budget: 1_000_000, actual: 1_030_000 }); // $30K, 3%
  assert.equal(isMaterial(big$small, { abs: 25000, pct: 0.1, rule: 'and' }), false);
  assert.equal(isMaterial(big$small, { abs: 25000, pct: 0.1, rule: 'or' }), true);
});

test('operating income bridge adds up', () => {
  const a = analyze(sample.lines);
  const bridge = a.material.reduce((s, r) => s + r.impact, 0) + a.otherImpact;
  assert.equal(Math.round(bridge), Math.round(a.actualOI - a.budgetOI));
});

test('drafts never invent a driver', () => {
  const a = analyze(sample.lines);
  const freight = a.material.find(r => r.id === 'cogs-frt');
  assert.ok(draftLine(freight).includes(PLACEHOLDER));
  const prof = a.material.find(r => r.id === 'op-prof');
  assert.ok(draftLine(prof).includes('audit fees'));
  assert.ok(!draftLine(prof).includes(PLACEHOLDER));
  assert.equal(a.needDriver, a.material.filter(r => !r.driver).length);
});

test('money formatting', () => {
  assert.equal(money(52000), '$52K'); assert.equal(money(1250000), '$1.25M'); assert.equal(money(-150000), '-$150K'); assert.equal(money(4000000), '$4M');
});

test('figure extraction ignores years and small counts', () => {
  const f = extractFigures('In 2026 two renewals slipped, costing $150K (4%) and 1.2M units; Q1');
  assert.deepEqual(f.map(x => x.raw), ['$150K', '4%', '1.2M']);
});

test('number check catches an invented figure and passes a faithful rewrite', () => {
  const a = analyze(sample.lines);
  const r = a.material.find(r => r.id === 'op-prof');
  const facts = draftLine(r);
  const good = 'Professional fees ran $52K (87%) over budget because year-end audit fees were accrued early.';
  const bad = 'Professional fees ran $55K (87%) over budget, mostly a one-off $40K audit charge.';
  assert.deepEqual(unsupportedFigures(good, facts), []);
  assert.deepEqual(unsupportedFigures(bad, facts).map(x => x.raw), ['$55K', '$40K']);
});

test('summary names the top drivers', () => {
  const s = draftSummary(analyze(sample.lines));
  assert.match(s, /^Operating income came in \$\d+K behind budget/);
  assert.match(s, /Product revenue/);
});

import { parseCSV, toCSV } from '../src/variance.js';
test('CSV: quotes, $ and (negatives), round trip', () => {
  const rows = parseCSV('Account,Type,Budget,Actual,Prior,Driver\n"Rent, HQ",expense,"$1,000",(50),,"Said ""hi"""\nSales,Revenue,10,12,9,');
  assert.equal(rows[0].account, 'Rent, HQ'); assert.equal(rows[0].budget, 1000); assert.equal(rows[0].actual, -50);
  assert.equal(rows[0].driver, 'Said "hi"'); assert.equal(rows[1].type, 'revenue'); assert.equal(rows[0].prior, null);
  const back = parseCSV(toCSV(analyze(rows).rows));
  assert.equal(back[0].account, 'Rent, HQ'); assert.equal(back[0].driver, 'Said "hi"');
  assert.throws(() => parseCSV('account,budget\nx,1'), /type/);
});

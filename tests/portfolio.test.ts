import test from 'node:test';
import assert from 'node:assert/strict';
import { mockPortfolios } from '../data/mockInvestments';
import { applyTransaction, depositCash, getAllocation, getMetrics } from '../lib/portfolio';
import { loadPortfolios, savePortfolios, resetPortfolios } from '../lib/portfolioRepository';
import type { TransactionInput } from '../data/types';

const input = (values: Partial<TransactionInput> = {}): TransactionInput => ({ type: 'Compra', ticker: 'BBAS3', quantity: 10, unitPrice: 27.35, fees: 0, date: '2026-11-04', ...values });
const initial = () => structuredClone(mockPortfolios[0]);

test('initial wealth and received dividends reconcile to the displayed mock values', () => {
  const metrics = getMetrics(initial());
  assert.equal(metrics.invested, 71550);
  assert.equal(metrics.totalWealth, 84000);
  assert.equal(metrics.profit, 9280);
  assert.equal(metrics.dividendsReceived, 4850);
  assert.equal(metrics.annualDividends, 4255);
  assert.equal(metrics.monthlyIncome, 404.17);
  assert.equal(getAllocation(initial()).length, 5);
});

test('buy consumes cash, weights purchase cost and fees, and does not invent a capital contribution', () => {
  const before = initial();
  const after = applyTransaction(before, input({ fees: 2 }));
  assert.equal(after.cash, 12174.5);
  assert.equal(after.positions[0].quantity, 410);
  assert.equal(after.positions[0].averagePrice, (9240 + 273.5 + 2) / 410);
  assert.equal(getMetrics(after).totalWealth, 83998);
  assert.equal(after.history.at(-1)?.contributed, before.history.at(-1)?.contributed);
  assert.equal(after.history.at(-1)?.earnings, 9278);
  assert.equal(before.positions[0].quantity, 400);
  assert.equal(before.cash, 12450);
  assert.equal(after.transactions[0].type, 'Compra');
});

test('partial sale credits net proceeds and preserves average price', () => {
  const after = applyTransaction(initial(), input({ type: 'Venda', quantity: 100, fees: 1.25 }));
  assert.equal(after.cash, 15183.75);
  assert.equal(after.positions[0].quantity, 300);
  assert.equal(after.positions[0].averagePrice, 23.1);
  assert.equal(getMetrics(after).totalWealth, 83998.75);
});

test('selling an entire holding removes it and a new ticker can be purchased', () => {
  const sold = applyTransaction(initial(), input({ type: 'Venda', quantity: 400 }));
  assert.equal(sold.positions.some(item => item.ticker === 'BBAS3'), false);
  const bought = applyTransaction(sold, input({ ticker: 'VALE3', quantity: 10, unitPrice: 62.45 }));
  assert.equal(bought.positions.find(item => item.ticker === 'VALE3')?.quantity, 10);
});

test('repeated decimal crypto sales have no phantom position', () => {
  let portfolio = initial();
  for (let index = 0; index < 10; index++) portfolio = applyTransaction(portfolio, input({ type: 'Venda', ticker: 'BTC', quantity: 0.001, unitPrice: 648000 }));
  assert.equal(portfolio.positions.some(item => item.ticker === 'BTC'), false);
  assert.equal(portfolio.cash, 18930);
});

test('rejects insufficient cash, overselling, unknown assets and malformed inputs', () => {
  const invalid: Partial<TransactionInput>[] = [
    { quantity: 1000 }, { type: 'Venda', quantity: 401 }, { ticker: 'NOPE' },
    { quantity: 0 }, { quantity: NaN }, { quantity: 1.5 }, { unitPrice: -1 }, { unitPrice: Infinity },
    { fees: -1 }, { date: '2026-11-05' }, { date: '2026-02-31' }, { date: 'bad' },
    { type: 'Venda', fees: 10000 },
  ];
  invalid.forEach(values => assert.throws(() => applyTransaction(initial(), input(values))));
});

test('operation remains isolated from other portfolios and mock source', () => {
  const original = JSON.stringify(mockPortfolios);
  applyTransaction(mockPortfolios[0], input());
  assert.equal(JSON.stringify(mockPortfolios), original);
});

test('a November operation creates a current snapshot without changing October or earlier history', () => {
  const before = initial();
  const after = applyTransaction(before, input({ fees: 2 }));
  assert.equal(after.history.length, before.history.length + 1);
  assert.deepEqual(after.history.slice(0, -1), before.history);
  assert.equal(after.history.at(-1)?.month, 'nov');
  assert.equal(after.history.at(-1)?.date, '2026-11-04');
  assert.equal(after.history.at(-1)!.contributed + after.history.at(-1)!.earnings, getMetrics(after).totalWealth);
  assert.equal(after.history.at(-1)?.portfolio, before.history.at(-1)?.portfolio);
  assert.equal(after.history.at(-1)?.cdi, before.history.at(-1)?.cdi);
  const second = applyTransaction(after, input({ fees: 1 }));
  assert.equal(second.history.length, after.history.length);
  assert.deepEqual(second.history.slice(0, -1), before.history);
  assert.equal(second.history.at(-1)!.contributed + second.history.at(-1)!.earnings, getMetrics(second).totalWealth);
});

test('a backdated operation changes the current snapshot rather than fabricating earlier history', () => {
  const before = initial();
  const after = applyTransaction(before, input({ date: '2026-03-10', fees: 1 }));
  assert.deepEqual(after.history.slice(0, -1), before.history);
  assert.equal(after.history.at(-1)?.date, '2026-11-04');
  assert.equal(after.history.at(-1)!.contributed + after.history.at(-1)!.earnings, 83999);
});

test('projected dividends reflect eligible buys and sales, while received payments stay fixed', () => {
  const before = initial();
  const bought = applyTransaction(before, input());
  assert.deepEqual(bought.dividends.filter(item => item.status === 'Recebido'), before.dividends.filter(item => item.status === 'Recebido'));
  assert.ok(bought.dividends.filter(item => item.status === 'Previsto' && item.ticker === 'BBAS3').every(item => item.quantity === 410));
  assert.deepEqual(bought.dividends.filter(item => item.ticker !== 'BBAS3'), before.dividends.filter(item => item.ticker !== 'BBAS3'));
  const sold = applyTransaction(bought, input({ type: 'Venda', quantity: 410 }));
  assert.ok(sold.dividends.filter(item => item.status === 'Previsto' && item.ticker === 'BBAS3').every(item => item.quantity === 0));
  assert.equal(getMetrics(sold).dividendsReceived, 4850);
});

test('projected entitlements change on the ex-date boundary, never after it or below zero', () => {
  const portfolio = initial();
  const forecast = portfolio.dividends.find(item => item.status === 'Previsto' && item.ticker === 'BBAS3')!;
  forecast.exDate = '2026-11-03';
  forecast.quantity = 3;
  const afterCutoff = applyTransaction(portfolio, input({ type: 'Venda', quantity: 10, date: '2026-11-04' }));
  assert.equal(afterCutoff.dividends.find(item => item.id === forecast.id)?.quantity, 3);
  const onCutoff = applyTransaction(portfolio, input({ type: 'Venda', quantity: 10, date: '2026-11-03' }));
  assert.equal(onCutoff.dividends.find(item => item.id === forecast.id)?.quantity, 0);
});

test('repository saves valid state and recovers safely from malformed persisted data', () => {
  const memory = new Map<string, string>();
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) } } });
  try {
    const values = loadPortfolios();
    values[0] = applyTransaction(values[0], input());
    savePortfolios(values);
    assert.equal(loadPortfolios()[0].positions[0].quantity, 410);
    memory.set('folio.portfolios.v1', '{invalid json');
    assert.equal(loadPortfolios()[0].positions[0].quantity, 400);
    memory.set('folio.portfolios.v1', JSON.stringify([{ cash: -100 }]));
    assert.equal(loadPortfolios().length, 3);
    resetPortfolios();
    assert.equal(memory.size, 0);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('depositCash increases cash balance and updates total wealth', () => {
  const before = initial();
  const initialCash = before.cash;
  const after = depositCash(before, 5000);
  assert.equal(after.cash, initialCash + 5000);
  assert.equal(getMetrics(after).totalWealth, getMetrics(before).totalWealth + 5000);
  assert.throws(() => depositCash(before, 0));
  assert.throws(() => depositCash(before, -100));
});

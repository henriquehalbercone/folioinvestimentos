import { assetCatalog, CLASS_COLORS, REFERENCE_DATE } from '@/data/mockInvestments';
import type { AssetClass, Portfolio, TransactionInput } from '@/data/types';

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const roundQuantity = (value: number) => Math.round(value * 1e8) / 1e8;
export function getMetrics(portfolio: Portfolio) {
  const invested = roundMoney(portfolio.positions.reduce((sum, item) => sum + item.quantity * item.currentPrice, 0));
  const costBasis = roundMoney(portfolio.positions.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0));
  const profit = roundMoney(invested - costBasis);
  const received = portfolio.dividends.filter(item => item.status === 'Recebido' && item.paymentDate <= REFERENCE_DATE);
  const dividendsReceived = roundMoney(received.filter(item => item.paymentDate >= '2025-11-05').reduce((sum, item) => sum + item.perShare * item.quantity, 0));
  const annualDividends = roundMoney(received.filter(item => item.paymentDate.startsWith('2026')).reduce((sum, item) => sum + item.perShare * item.quantity, 0));
  const last = portfolio.history.at(-1);
  const performance = last?.portfolio ?? 0;
  const cdiPercent = last?.cdi ?? 0;
  return { invested, costBasis, totalWealth: roundMoney(invested + portfolio.cash), profit, profitPercent: costBasis > 0 ? profit / costBasis * 100 : 0, dividendsReceived, monthlyIncome: roundMoney(dividendsReceived / 12), annualDividends, performance, cdiPercent, cdiRatio: cdiPercent > 0 ? performance / cdiPercent * 100 : 0 };
}

export function getAllocation(portfolio: Portfolio, by: 'class' | 'sector' = 'class') {
  const colors = ['#6554dc', '#a398eb', '#53b8a6', '#93b9ec', '#e8bd6d', '#bb92bd', '#6b8ba4', '#b2c3cf'];
  const values = new Map<string, number>();
  portfolio.positions.forEach(item => {
    const name = by === 'class' ? item.assetClass : item.sector;
    values.set(name, (values.get(name) ?? 0) + item.quantity * item.currentPrice);
  });
  const total = Array.from(values.values()).reduce((sum, value) => sum + value, 0);
  return Array.from(values).sort((a, b) => b[1] - a[1]).map(([name, value], index) => ({ name, value: roundMoney(value), color: by === 'class' ? CLASS_COLORS[name as AssetClass] : colors[index % colors.length], percent: total > 0 ? value / total * 100 : 0 }));
}

/** Simulates an execution against the current snapshot, keeping historical benchmark returns intact. */
export function applyTransaction(portfolio: Portfolio, input: TransactionInput): Portfolio {
  const ticker = input.ticker.trim().toUpperCase();
  const asset = assetCatalog.find(item => item.ticker === ticker);
  if (!asset) throw new Error('Selecione um ativo válido da lista.');
  if (input.type !== 'Compra' && input.type !== 'Venda') throw new Error('Selecione compra ou venda.');
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > 1e9 || roundQuantity(input.quantity) !== input.quantity) throw new Error('Informe uma quantidade válida, com até 8 casas decimais.');
  const isFractional = ['Cripto', 'Criptomoedas', 'Stocks', 'Tesouro Direto', 'Renda Fixa'].includes(asset.assetClass);
  if (!isFractional && !Number.isInteger(input.quantity)) throw new Error('A quantidade de cotas deve ser um número inteiro.');
  if (!Number.isFinite(input.unitPrice) || input.unitPrice <= 0 || input.unitPrice > 1e9) throw new Error('Informe um preço unitário maior que zero.');
  if (!Number.isFinite(input.fees) || input.fees < 0 || input.fees > 1e9) throw new Error('As taxas devem ser um valor positivo ou zero.');
  const parsedDate = new Date(`${input.date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== input.date || input.date > REFERENCE_DATE || input.date < '2000-01-01') throw new Error('Informe uma data válida, até 04/11/2026.');

  const gross = roundMoney(input.quantity * input.unitPrice);
  const fees = roundMoney(input.fees);
  if (gross <= 0) throw new Error('O valor total precisa ser de pelo menos R$ 0,01.');
  const existing = portfolio.positions.find(item => item.ticker === ticker);
  const buying = input.type === 'Compra';
  if (buying && gross + fees > portfolio.cash + 0.001) throw new Error('Saldo em caixa insuficiente para esta compra.');
  if (!buying && (!existing || input.quantity > existing.quantity + 1e-9)) throw new Error('Você não possui essa quantidade para vender.');
  if (!buying && fees > gross) throw new Error('As taxas não podem superar o valor da venda.');

  let positions = portfolio.positions.map(item => ({ ...item }));
  if (buying) {
    if (existing) {
      const quantity = roundQuantity(existing.quantity + input.quantity);
      positions = positions.map(item => item.ticker === ticker ? { ...item, quantity, averagePrice: (existing.quantity * existing.averagePrice + gross + fees) / quantity } : item);
    } else {
      positions.push({ ...asset, quantity: input.quantity, averagePrice: (gross + fees) / input.quantity });
    }
  } else {
    positions = positions.map(item => item.ticker === ticker ? { ...item, quantity: roundQuantity(item.quantity - input.quantity) } : item).filter(item => item.quantity > 0);
  }
  const cash = roundMoney(portfolio.cash + (buying ? -gross - fees : gross - fees));
  const nextWealth = roundMoney(cash + positions.reduce((sum, item) => sum + item.quantity * item.currentPrice, 0));
  const referenceMonth = REFERENCE_DATE.slice(0, 7);
  const dividends = portfolio.dividends.map(item => item.status === 'Previsto' && item.ticker === ticker && input.date <= item.exDate
    ? { ...item, quantity: Math.max(0, roundQuantity(item.quantity + (buying ? input.quantity : -input.quantity))) }
    : { ...item });
  // Transactions execute against the current snapshot, even when backdated. A
  // partial statement cannot reconstruct previous monthly holdings accurately.
  const previous = portfolio.history.at(-1);
  const currentPoint = portfolio.history.find(item => item.date.startsWith(referenceMonth));
  const contributed = currentPoint?.contributed ?? previous?.contributed ?? getMetrics(portfolio).totalWealth;
  const latest = {
    month: new Date(`${REFERENCE_DATE}T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', ''),
    date: REFERENCE_DATE,
    contributed,
    earnings: roundMoney(nextWealth - contributed),
    // Benchmarks and return curves are fixed fixtures, not recomputed performance.
    portfolio: currentPoint?.portfolio ?? previous?.portfolio ?? 0,
    cdi: currentPoint?.cdi ?? previous?.cdi ?? 0,
    ibovespa: currentPoint?.ibovespa ?? previous?.ibovespa ?? 0,
    dividends: roundMoney(dividends.filter(item => item.status === 'Recebido' && item.paymentDate.startsWith(referenceMonth) && item.paymentDate <= REFERENCE_DATE).reduce((sum, item) => sum + item.perShare * item.quantity, 0)),
  };
  const history = portfolio.history.filter(item => !item.date.startsWith(referenceMonth)).map(item => ({ ...item }));
  history.push(latest);
  return {
    ...portfolio, positions, cash, history, dividends,
    transactions: [{ ...input, ticker, unitPrice: input.unitPrice, fees, id: `tx-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}` }, ...portfolio.transactions].sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** Adiciona saldo em dinheiro ao caixa da carteira e atualiza o histórico consolidado. */
export function depositCash(portfolio: Portfolio, amount: number): Portfolio {
  const deposit = roundMoney(amount);
  if (!Number.isFinite(deposit) || deposit <= 0) {
    throw new Error('Informe um valor de aporte maior que zero.');
  }
  const cash = roundMoney(portfolio.cash + deposit);
  const metrics = getMetrics(portfolio);
  const nextWealth = roundMoney(metrics.invested + cash);

  const history = portfolio.history.map((point, index) => {
    if (index === portfolio.history.length - 1) {
      return { ...point, portfolio: nextWealth, contributed: roundMoney(point.contributed + deposit) };
    }
    return point;
  });

  return {
    ...portfolio,
    cash,
    history
  };
}

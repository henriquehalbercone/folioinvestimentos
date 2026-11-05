import type { Asset, AssetClass, Dividend, Goal, HistoryPoint, Portfolio, Position, Transaction } from './types';
export type * from './types';

/** Fixed demonstration date. All quotations and returns are simulated. */
export const REFERENCE_DATE = '2026-11-04';
export const CLASS_COLORS: Record<AssetClass, string> = {
  'Ações': '#6554dc',
  'FIIs': '#a398eb',
  'Stocks': '#93b9ec',
  'Criptomoedas': '#e8bd6d',
  'Tesouro Direto': '#f59e0b',
  'Renda Fixa': '#53b8a6',
  'Ações B3': '#6554dc',
  'Fundos Imobiliários': '#a398eb',
  'Cripto': '#e8bd6d',
};

/** Foreign assets are quoted in BRL after a simulated currency conversion. */
export const assetCatalog: Asset[] = [
  // Ações B3
  { ticker: 'BBAS3', name: 'Banco do Brasil', assetClass: 'Ações', sector: 'Bancos', currentPrice: 27.35, dailyChange: 1.24, color: '#e8bb12', logo: 'BB' },
  { ticker: 'WEGE3', name: 'WEG', assetClass: 'Ações', sector: 'Bens industriais', currentPrice: 52.70, dailyChange: 0.86, color: '#1672c4', logo: 'W' },
  { ticker: 'PETR4', name: 'Petrobras', assetClass: 'Ações', sector: 'Petróleo e gás', currentPrice: 38.42, dailyChange: -0.52, color: '#23895c', logo: 'P' },
  { ticker: 'TAEE11', name: 'Taesa', assetClass: 'Ações', sector: 'Energia elétrica', currentPrice: 34.80, dailyChange: 0.35, color: '#ce414b', logo: 'T' },
  { ticker: 'ITSA4', name: 'Itaúsa', assetClass: 'Ações', sector: 'Bancos', currentPrice: 10.85, dailyChange: 0.65, color: '#17669d', logo: 'I' },
  { ticker: 'VALE3', name: 'Vale', assetClass: 'Ações', sector: 'Mineração', currentPrice: 62.45, dailyChange: -1.08, color: '#3b8c87', logo: 'V' },
  { ticker: 'EGIE3', name: 'Engie Brasil', assetClass: 'Ações', sector: 'Energia elétrica', currentPrice: 42.80, dailyChange: 0.22, color: '#43a1cc', logo: 'E' },
  { ticker: 'ITUB4', name: 'Itaú Unibanco', assetClass: 'Ações', sector: 'Bancos', currentPrice: 35.80, dailyChange: 1.10, color: '#ec7000', logo: 'IT' },
  { ticker: 'B3SA3', name: 'B3 S.A.', assetClass: 'Ações', sector: 'Serviços financeiros', currentPrice: 11.20, dailyChange: 0.45, color: '#002b49', logo: 'B3' },
  { ticker: 'RENT3', name: 'Localiza', assetClass: 'Ações', sector: 'Locação de veículos', currentPrice: 42.15, dailyChange: -0.80, color: '#00a859', logo: 'LC' },

  // FIIs
  { ticker: 'HGLG11', name: 'CSHG Logística', assetClass: 'FIIs', sector: 'Galpões logísticos', currentPrice: 162.50, dailyChange: 0.42, color: '#294a45', logo: 'H' },
  { ticker: 'MXRF11', name: 'Maxi Renda', assetClass: 'FIIs', sector: 'Recebíveis imobiliários', currentPrice: 9.92, dailyChange: -0.10, color: '#725c86', logo: 'M' },
  { ticker: 'KNRI11', name: 'Kinea Renda Imobiliária', assetClass: 'FIIs', sector: 'Imóveis diversificados', currentPrice: 148.90, dailyChange: -0.12, color: '#336679', logo: 'K' },
  { ticker: 'XPML11', name: 'XP Malls', assetClass: 'FIIs', sector: 'Shoppings', currentPrice: 112.40, dailyChange: 0.15, color: '#ff7700', logo: 'XP' },
  { ticker: 'BTLG11', name: 'BTG Pactual Logística', assetClass: 'FIIs', sector: 'Galpões logísticos', currentPrice: 99.80, dailyChange: -0.20, color: '#003366', logo: 'BT' },
  { ticker: 'VISC11', name: 'Vinci Shopping Centers', assetClass: 'FIIs', sector: 'Shoppings', currentPrice: 118.50, dailyChange: 0.35, color: '#1a5f7a', logo: 'VI' },

  // Stocks
  { ticker: 'AAPL', name: 'Apple · cotação em BRL', assetClass: 'Stocks', sector: 'Tecnologia', currentPrice: 1260, dailyChange: 1.15, color: '#555b69', logo: 'A' },
  { ticker: 'NVDA', name: 'NVIDIA · cotação em BRL', assetClass: 'Stocks', sector: 'Tecnologia', currentPrice: 735.50, dailyChange: 2.10, color: '#6d9c26', logo: 'N' },
  { ticker: 'MSFT', name: 'Microsoft · cotação em BRL', assetClass: 'Stocks', sector: 'Tecnologia', currentPrice: 425.20, dailyChange: 0.85, color: '#00a4ef', logo: 'MS' },
  { ticker: 'AMZN', name: 'Amazon · cotação em BRL', assetClass: 'Stocks', sector: 'Consumo', currentPrice: 185.60, dailyChange: 1.40, color: '#ff9900', logo: 'AM' },
  { ticker: 'TSLA', name: 'Tesla · cotação em BRL', assetClass: 'Stocks', sector: 'Automóveis', currentPrice: 248.90, dailyChange: 2.10, color: '#e82127', logo: 'TS' },

  // Criptomoedas
  { ticker: 'BTC', name: 'Bitcoin · cotação em BRL', assetClass: 'Criptomoedas', sector: 'Ativos digitais', currentPrice: 648000, dailyChange: 2.36, color: '#e89d36', logo: '₿' },
  { ticker: 'ETH', name: 'Ethereum · cotação em BRL', assetClass: 'Criptomoedas', sector: 'Ativos digitais', currentPrice: 18500, dailyChange: 1.95, color: '#627eea', logo: 'Ξ' },
  { ticker: 'SOL', name: 'Solana · cotação em BRL', assetClass: 'Criptomoedas', sector: 'Ativos digitais', currentPrice: 1120, dailyChange: 4.10, color: '#14f195', logo: 'S' },

  // Tesouro Direto
  { ticker: 'TESOURO-SELIC-2029', name: 'Tesouro Selic 2029', assetClass: 'Tesouro Direto', sector: 'Títulos públicos', currentPrice: 15420.50, dailyChange: 0.04, color: '#f59e0b', logo: 'TD' },
  { ticker: 'TESOURO-IPCA-2035', name: 'Tesouro IPCA+ 2035', assetClass: 'Tesouro Direto', sector: 'Títulos públicos', currentPrice: 3240.10, dailyChange: 0.12, color: '#d97706', logo: 'TD' },

  // Renda Fixa
  { ticker: 'CDB-CDI', name: 'CDB liquidez diária · 110% CDI', assetClass: 'Renda Fixa', sector: 'Crédito bancário', currentPrice: 1088.14, dailyChange: 0.04, color: '#38675d', logo: 'C' },
  { ticker: 'LCI-2028', name: 'LCI pós-fixada · 92% CDI', assetClass: 'Renda Fixa', sector: 'Crédito imobiliário', currentPrice: 1042.60, dailyChange: 0.03, color: '#52766f', logo: 'L' },
  { ticker: 'CRI-IPCA', name: 'CRI IPCA + 6,8%', assetClass: 'Renda Fixa', sector: 'Crédito imobiliário', currentPrice: 1025.00, dailyChange: 0.05, color: '#2d6a4f', logo: 'CR' },
];

const position = (ticker: string, quantity: number, averagePrice: number): Position => {
  const asset = assetCatalog.find(item => item.ticker === ticker);
  if (!asset) throw new Error(`Ativo desconhecido: ${ticker}`);
  return { ...asset, quantity, averagePrice };
};

const dividendTotals = [280, 315, 360, 385, 420, 340, 450, 410, 495, 380, 465, 550];
function createDividends(id: string, scale: number, resilient = false): Dividend[] {
  const rows: Dividend[] = [];
  for (let index = 0; index < 12; index++) {
    const month = new Date(Date.UTC(2025, 10 + index, 1)).toISOString().slice(0, 7);
    const specifications = resilient
      ? [{ ticker: 'HGLG11', quantity: 40, value: 44 }, { ticker: 'MXRF11', quantity: 1200, value: 120 }, { ticker: 'KNRI11', quantity: 60, value: 60 }]
      : [{ ticker: 'HGLG11', quantity: 80 * scale, value: 88 * scale }, { ticker: 'MXRF11', quantity: 500 * scale, value: 50 * scale }, { ticker: 'BBAS3', quantity: 400 * scale, value: (dividendTotals[index] - 138) * scale }];
    specifications.forEach((item, offset) => rows.push({
      id: `${id}-div-${index}-${offset}`, ticker: item.ticker,
      type: item.ticker.endsWith('11') ? 'Rendimento FII' : index % 3 === 0 ? 'JCP' : 'Dividendo',
      exDate: `${month}-05`, paymentDate: `${month}-${15 + offset * 3}`,
      quantity: item.quantity, perShare: item.value / item.quantity, status: 'Recebido',
    }));
  }
  ['2026-11', '2026-12'].forEach((month, index) => {
    const forecast = resilient
      ? [{ ticker: 'HGLG11', quantity: 40, perShare: 1.12 }, { ticker: 'MXRF11', quantity: 1200, perShare: 0.10 }, { ticker: 'KNRI11', quantity: 60, perShare: 1.02 }]
      : [{ ticker: 'HGLG11', quantity: 80 * scale, perShare: 1.15 }, { ticker: 'MXRF11', quantity: 500 * scale, perShare: 0.10 }, { ticker: 'BBAS3', quantity: 400 * scale, perShare: index ? 0.85 : 0.575 }];
    forecast.forEach((item, offset) => rows.push({ ...item, id: `${id}-forecast-${index}-${offset}`, type: item.ticker.endsWith('11') ? 'Rendimento FII' : 'Dividendo', exDate: `${month}-06`, paymentDate: `${month}-${15 + offset * 3}`, status: 'Previsto' }));
  });
  return rows.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
}

function createHistory(total: number, earnings: number, performance: number, incomeScale: number): HistoryPoint[] {
  const fractions = [0.55, 0.59, 0.62, 0.66, 0.70, 0.73, 0.77, 0.81, 0.85, 0.90, 0.95, 1];
  const returns = [0.8, 1.6, 2.9, 2.3, 4.1, 5.8, 6.4, 8.1, 7.7, 9.8, 11.1, performance];
  const ibovespa = [1.2, 2.8, 1.6, -0.8, 1.9, 4.2, 3.8, 6.3, 4.9, 7.1, 8.4, 9.65];
  return fractions.map((fraction, index) => {
    const day = new Date(Date.UTC(2025, 11 + index, 0));
    const date = day.toISOString().slice(0, 10);
    return {
      month: day.toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', ''), date,
      contributed: Math.round((total - earnings) * fraction),
      earnings: Math.round(earnings * (index + 1) / 12),
      portfolio: Number(returns[index].toFixed(2)), cdi: Number((9.2 * (index + 1) / 12).toFixed(2)),
      ibovespa: ibovespa[index], dividends: Number((dividendTotals[index] * incomeScale).toFixed(2)),
    };
  });
}

function createTransactions(id: string, positions: Position[]): Transaction[] {
  const rows: Transaction[] = positions.flatMap((item, index) => {
    const isCrypto = item.assetClass === 'Cripto' || item.assetClass === 'Criptomoedas';
    const first = isCrypto ? Number((item.quantity * 0.6).toFixed(8)) : Math.max(1, Math.floor(item.quantity * 0.6));
    const second = Number((item.quantity - first).toFixed(8));
    return [
      { id: `${id}-buy-a-${index}`, type: 'Compra' as const, ticker: item.ticker, date: `2026-01-${String(6 + index).padStart(2, '0')}`, quantity: first, unitPrice: item.averagePrice, fees: 0 },
      { id: `${id}-buy-b-${index}`, type: 'Compra' as const, ticker: item.ticker, date: `2026-09-${String(8 + index).padStart(2, '0')}`, quantity: second, unitPrice: item.averagePrice, fees: 0 },
    ];
  });
  positions.slice(0, 3).forEach((item, index) => {
    const isCrypto = item.assetClass === 'Cripto' || item.assetClass === 'Criptomoedas';
    const quantity = isCrypto ? 0.001 : 5;
    rows.push({ id: `${id}-extra-buy-${index}`, type: 'Compra', ticker: item.ticker, date: '2026-10-05', quantity, unitPrice: item.averagePrice, fees: 0 });
    rows.push({ id: `${id}-sell-${index}`, type: 'Venda', ticker: item.ticker, date: `2026-10-${20 + index}`, quantity, unitPrice: item.currentPrice, fees: 0.45 });
  });
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

const dividendPositions = [position('BBAS3', 400, 23.10), position('WEGE3', 140, 45.20), position('PETR4', 180, 36.10), position('TAEE11', 150, 32), position('ITSA4', 300, 10.18), position('HGLG11', 80, 151.30), position('MXRF11', 500, 10.08), position('CDB-CDI', 10, 1000), position('AAPL', 2, 1100), position('BTC', 0.01, 300600)];
const resilientPositions = [position('HGLG11', 40, 154), position('MXRF11', 1200, 10.02), position('KNRI11', 60, 140.20), position('CDB-CDI', 30, 1000), position('LCI-2028', 10, 1000)];
const growthPositions = [position('WEGE3', 240, 45.20), position('VALE3', 250, 58.40), position('PETR4', 150, 35.10), position('BBAS3', 200, 25.60), position('EGIE3', 100, 39.50), position('AAPL', 8, 1120), position('NVDA', 12, 602.50), position('BTC', 0.015, 492000)];

function createPortfolio(id: string, name: string, description: string, cash: number, positions: Position[], incomeScale: number, resilient = false): Portfolio {
  const invested = positions.reduce((sum, item) => sum + item.quantity * item.currentPrice, 0);
  const cost = positions.reduce((sum, item) => sum + item.quantity * item.averagePrice, 0);
  const profit = invested - cost;
  const goals: Goal[] = [
    { id: `${id}-wealth`, title: 'Meu primeiro R$ 100 mil', type: 'wealth', target: 100000, deadline: '2027-06-30', monthlyContribution: 2000 },
    { id: `${id}-income`, title: 'Renda que traz liberdade', type: 'income', target: 1000, deadline: '2028-12-31', monthlyContribution: 1500 },
  ];
  const dividends = createDividends(id, incomeScale, resilient).map(item => {
    if (id !== 'crescimento' || item.ticker === 'BBAS3') return item;
    const quantity = item.ticker === 'HGLG11' ? 100 : 150;
    return { ...item, ticker: item.ticker === 'HGLG11' ? 'EGIE3' : 'PETR4', type: 'Dividendo' as const, quantity, perShare: item.perShare * item.quantity / quantity };
  });
  const history = createHistory(invested + cash, profit, profit / (cost + cash) * 100, incomeScale).map(point => ({ ...point, dividends: Number(dividends.filter(item => item.status === 'Recebido' && item.paymentDate.slice(0, 7) === point.date.slice(0, 7)).reduce((sum, item) => sum + item.perShare * item.quantity, 0).toFixed(2)) }));
  return { id, name, description, cash, positions, dividends, transactions: createTransactions(id, positions), goals, history };
}

export const mockPortfolios: Portfolio[] = [
  createPortfolio('dividendos', 'Carteira 1 - Foco em Dividendos', 'Consistência hoje. Liberdade amanhã.', 12450, dividendPositions, 1),
  createPortfolio('resiliente', 'Carteira 2 - Resiliente (FIIs + CDB)', 'Equilíbrio e previsibilidade para o seu futuro.', 6400, resilientPositions, 0.55, true),
  createPortfolio('crescimento', 'Carteira 3 - Crescimento & Valor', 'Boas empresas, grandes horizontes.', 8500, growthPositions, 0.5),
];

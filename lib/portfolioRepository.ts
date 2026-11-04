import { mockPortfolios } from '@/data/mockInvestments';
import type { Portfolio } from '@/data/types';

const STORAGE_KEY = 'folio.portfolios.v1';
const freshMocks = (): Portfolio[] => structuredClone(mockPortfolios);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Adapter boundary: replace these methods with /api/portfolio calls when connecting a backend. */
export function loadPortfolios(): Portfolio[] {
  if (typeof window === 'undefined') return freshMocks();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshMocks();
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length !== mockPortfolios.length) return freshMocks();
    const valid = value.every((item: unknown) => {
      if (!record(item) || !mockPortfolios.some(mock => mock.id === item.id) || typeof item.name !== 'string' || typeof item.description !== 'string' || !finite(item.cash) || item.cash < 0) return false;
      if (!Array.isArray(item.positions) || !Array.isArray(item.transactions) || !Array.isArray(item.dividends) || !Array.isArray(item.history) || !Array.isArray(item.goals)) return false;
      return item.positions.every((position: unknown) => record(position) && typeof position.ticker === 'string' && typeof position.name === 'string' && typeof position.assetClass === 'string' && typeof position.sector === 'string' && typeof position.color === 'string' && typeof position.logo === 'string' && finite(position.quantity) && position.quantity > 0 && finite(position.averagePrice) && position.averagePrice > 0 && finite(position.currentPrice) && position.currentPrice > 0 && finite(position.dailyChange))
        && item.transactions.every((tx: unknown) => record(tx) && typeof tx.id === 'string' && (tx.type === 'Compra' || tx.type === 'Venda') && typeof tx.ticker === 'string' && typeof tx.date === 'string' && finite(tx.quantity) && tx.quantity > 0 && finite(tx.unitPrice) && tx.unitPrice > 0 && finite(tx.fees) && tx.fees >= 0)
        && item.dividends.every((div: unknown) => record(div) && typeof div.id === 'string' && typeof div.ticker === 'string' && typeof div.type === 'string' && typeof div.paymentDate === 'string' && typeof div.exDate === 'string' && finite(div.perShare) && finite(div.quantity) && (div.status === 'Recebido' || div.status === 'Previsto'))
        && item.history.every((point: unknown) => record(point) && typeof point.month === 'string' && typeof point.date === 'string' && ['contributed', 'earnings', 'portfolio', 'cdi', 'ibovespa', 'dividends'].every(key => finite(point[key])))
        && item.goals.every((goal: unknown) => record(goal) && typeof goal.id === 'string' && typeof goal.title === 'string' && (goal.type === 'wealth' || goal.type === 'income') && finite(goal.target) && goal.target > 0 && typeof goal.deadline === 'string' && finite(goal.monthlyContribution));
    });
    if (!valid || new Set(value.map(item => item.id)).size !== mockPortfolios.length) return freshMocks();
    return value as Portfolio[];
  } catch {
    return freshMocks();
  }
}

export function savePortfolios(portfolios: Portfolio[]): void {
  if (typeof window === 'undefined') return;
  // Storage failures propagate so the UI can tell users that this session is temporary.
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolios));
}

export function resetPortfolios(): Portfolio[] {
  if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
  return freshMocks();
}

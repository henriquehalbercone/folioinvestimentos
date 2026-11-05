import { supabase } from './supabase';
import { assetCatalog, mockPortfolios } from '@/data/mockInvestments';
import type { AssetClass, Goal, Portfolio, Position, Transaction, TransactionInput } from '@/data/types';

const STORAGE_KEY = 'folio.portfolios.v1';
const freshMocks = (): Portfolio[] => structuredClone(mockPortfolios);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Carrega carteiras salvas localmente (cache rápido / fallback de testes). */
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
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolios));
}

export function resetPortfolios(): Portfolio[] {
  if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
  return freshMocks();
}

/** Consulta os dados reais no Supabase e reconstrói as posições dinâmicas das carteiras. */
export async function fetchPortfoliosFromSupabase(): Promise<Portfolio[]> {
  try {
    const { data: dbPortfolios, error: pError } = await supabase
      .from('portfolios')
      .select('*')
      .order('id');

    if (pError || !dbPortfolios || dbPortfolios.length === 0) {
      return loadPortfolios();
    }

    const { data: dbTransactions } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: true });

    const { data: dbQuotes } = await supabase
      .from('asset_quotes')
      .select('*');

    const quotesMap = new Map<string, { current_price: number; daily_change: number; name?: string; asset_class?: string }>();
    (dbQuotes || []).forEach(q => {
      quotesMap.set(q.ticker.toUpperCase(), q);
    });

    const { data: dbGoals } = await supabase
      .from('goals')
      .select('*');

    const goalsByPortfolio = new Map<string, Goal[]>();
    (dbGoals || []).forEach(g => {
      const list = goalsByPortfolio.get(g.portfolio_id) || [];
      list.push({
        id: g.id,
        title: g.title,
        type: g.type,
        target: Number(g.target),
        deadline: g.deadline,
        monthlyContribution: Number(g.monthly_contribution ?? 0)
      });
      goalsByPortfolio.set(g.portfolio_id, list);
    });

    const result: Portfolio[] = [];

    for (const p of dbPortfolios) {
      const baseMock = mockPortfolios.find(m => m.id === p.id) ?? mockPortfolios[0];
      const pTxs = (dbTransactions || []).filter(t => t.portfolio_id === p.id);

      // Reconstrução precisa das posições agregando as transações
      const posMap = new Map<string, { quantity: number; costBasis: number }>();
      for (const tx of pTxs) {
        const ticker = tx.ticker.trim().toUpperCase();
        const prev = posMap.get(ticker) ?? { quantity: 0, costBasis: 0 };
        const gross = Number(tx.quantity) * Number(tx.unit_price);
        const fees = Number(tx.fees ?? 0);

        if (tx.type === 'Compra') {
          const newQty = prev.quantity + Number(tx.quantity);
          const newCost = prev.costBasis + gross + fees;
          posMap.set(ticker, { quantity: newQty, costBasis: newCost });
        } else if (tx.type === 'Venda') {
          const avgPrice = prev.quantity > 0 ? prev.costBasis / prev.quantity : 0;
          const newQty = Math.max(0, prev.quantity - Number(tx.quantity));
          const newCost = newQty * avgPrice;
          posMap.set(ticker, { quantity: newQty, costBasis: newCost });
        }
      }

      const positions: Position[] = [];
      for (const [ticker, data] of posMap.entries()) {
        const qty = Math.round(data.quantity * 1e8) / 1e8;
        if (qty <= 0.00000001) continue;

        const avgPrice = Math.round((data.costBasis / qty + Number.EPSILON) * 100) / 100;
        const catalogAsset = assetCatalog.find(a => a.ticker === ticker);
        const quote = quotesMap.get(ticker);

        const currentPrice = quote?.current_price ?? catalogAsset?.currentPrice ?? avgPrice;
        const dailyChange = quote?.daily_change ?? catalogAsset?.dailyChange ?? 0;
        const name = quote?.name || catalogAsset?.name || ticker;
        const rawClass = quote?.asset_class || catalogAsset?.assetClass || 'Ações';
        const assetClass = (rawClass === 'Ações B3' ? 'Ações' : rawClass === 'Fundos Imobiliários' ? 'FIIs' : rawClass === 'Cripto' ? 'Criptomoedas' : rawClass) as AssetClass;
        const sector = catalogAsset?.sector || (assetClass === 'Criptomoedas' ? 'Ativos digitais' : assetClass === 'Tesouro Direto' ? 'Títulos públicos' : 'Diversos');
        const color = catalogAsset?.color || '#6554dc';
        const logo = catalogAsset?.logo || ticker.slice(0, 2);

        positions.push({
          ticker,
          name,
          assetClass,
          sector,
          currentPrice,
          dailyChange,
          color,
          logo,
          quantity: qty,
          averagePrice: avgPrice
        });
      }

      const transactions: Transaction[] = pTxs.map(t => ({
        id: t.id,
        type: t.type as 'Compra' | 'Venda',
        ticker: t.ticker,
        date: t.date,
        quantity: Number(t.quantity),
        unitPrice: Number(t.unit_price),
        fees: Number(t.fees ?? 0)
      })).sort((a, b) => b.date.localeCompare(a.date));

      const cash = Number(p.cash_balance ?? 0);
      const goals = goalsByPortfolio.get(p.id) || [];

      // Atualiza o histórico recente com o patrimônio consolidado real
      const invested = positions.reduce((sum, item) => sum + item.quantity * item.currentPrice, 0);
      const totalWealth = Math.round((invested + cash + Number.EPSILON) * 100) / 100;

      const history = positions.length > 0 || cash > 0
        ? baseMock.history.map((point, index) => {
            if (index === baseMock.history.length - 1) {
              return { ...point, portfolio: totalWealth, contributed: totalWealth };
            }
            return point;
          })
        : [
            {
              month: new Date().toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
              date: new Date().toISOString().slice(0, 10),
              contributed: 0,
              earnings: 0,
              portfolio: 0,
              cdi: 0,
              ibovespa: 0,
              dividends: 0
            }
          ];

      result.push({
        id: p.id,
        name: p.name,
        description: p.description ?? baseMock.description,
        cash,
        positions,
        transactions,
        dividends: [],
        goals,
        history
      });
    }

    if (result.length > 0) {
      savePortfolios(result);
    }

    return result;
  } catch (err) {
    console.error('Erro ao consultar Supabase:', err);
    return loadPortfolios();
  }
}

/** Grava a transação e atualiza o saldo de caixa no Supabase com re-fetch. */
export async function saveTransactionToSupabase(
  portfolioId: string,
  input: TransactionInput
): Promise<Portfolio[]> {
  const gross = Math.round((input.quantity * input.unitPrice + Number.EPSILON) * 100) / 100;
  const fees = Math.round((input.fees + Number.EPSILON) * 100) / 100;
  const buying = input.type === 'Compra';
  const cashDelta = buying ? -gross - fees : gross - fees;

  const { error: txError } = await supabase.from('transactions').insert({
    portfolio_id: portfolioId,
    type: input.type,
    ticker: input.ticker.trim().toUpperCase(),
    date: input.date,
    quantity: input.quantity,
    unit_price: input.unitPrice,
    fees
  });

  if (txError) {
    throw new Error('Falha ao registrar transação no Supabase: ' + txError.message);
  }

  const { data: pData } = await supabase
    .from('portfolios')
    .select('cash_balance')
    .eq('id', portfolioId)
    .single();

  const currentCash = Number(pData?.cash_balance ?? 0);
  const newCash = Math.round((currentCash + cashDelta + Number.EPSILON) * 100) / 100;

  await supabase
    .from('portfolios')
    .update({ cash_balance: newCash, updated_at: new Date().toISOString() })
    .eq('id', portfolioId);

  return await fetchPortfoliosFromSupabase();
}

/** Adiciona saldo em caixa à carteira no Supabase e reconstrói o estado consolidado. */
export async function addCashToSupabase(
  portfolioId: string,
  amount: number
): Promise<Portfolio[]> {
  const deposit = Math.round((amount + Number.EPSILON) * 100) / 100;
  if (!Number.isFinite(deposit) || deposit <= 0) {
    throw new Error('Informe um valor de aporte maior que zero.');
  }

  const { data: pData, error: fetchErr } = await supabase
    .from('portfolios')
    .select('cash_balance')
    .eq('id', portfolioId)
    .single();

  if (fetchErr) {
    throw new Error('Falha ao consultar saldo da carteira: ' + fetchErr.message);
  }

  const currentCash = Number(pData?.cash_balance ?? 0);
  const newCash = Math.round((currentCash + deposit + Number.EPSILON) * 100) / 100;

  const { error: updateErr } = await supabase
    .from('portfolios')
    .update({ cash_balance: newCash, updated_at: new Date().toISOString() })
    .eq('id', portfolioId);

  if (updateErr) {
    throw new Error('Falha ao atualizar saldo no Supabase: ' + updateErr.message);
  }

  return await fetchPortfoliosFromSupabase();
}

/** Dispara a sincronização de cotações em tempo real via rota /api/sync. */
export async function syncQuotesFromApi(
  portfolioId?: string
): Promise<{ success: boolean; totalUpdated: number; error?: string }> {
  try {
    const url = portfolioId ? `/api/sync?portfolio_id=${encodeURIComponent(portfolioId)}` : '/api/sync';
    const res = await fetch(url, { method: 'POST' });
    if (!res.ok) {
      throw new Error(`Sync HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, totalUpdated: 0, error: message };
  }
}

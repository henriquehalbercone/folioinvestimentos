export type AssetClass =
  | 'Ações'
  | 'FIIs'
  | 'Stocks'
  | 'Criptomoedas'
  | 'Tesouro Direto'
  | 'Renda Fixa'
  | 'Ações B3'
  | 'Fundos Imobiliários'
  | 'Cripto';
export type TransactionType = 'Compra' | 'Venda';
export interface Asset { ticker: string; name: string; assetClass: AssetClass; sector: string; currentPrice: number; dailyChange: number; color: string; logo: string }
export interface Position extends Asset { quantity: number; averagePrice: number }
export interface Dividend { id: string; ticker: string; type: 'Dividendo' | 'JCP' | 'Rendimento FII'; exDate: string; paymentDate: string; perShare: number; quantity: number; status: 'Recebido' | 'Previsto' }
export interface Transaction { id: string; type: TransactionType; ticker: string; date: string; quantity: number; unitPrice: number; fees: number }
export interface Goal { id: string; title: string; type: 'wealth' | 'income'; target: number; deadline: string; monthlyContribution: number }
export interface HistoryPoint { month: string; date: string; contributed: number; earnings: number; portfolio: number; cdi: number; ibovespa: number; dividends: number }
export interface Portfolio { id: string; name: string; description: string; cash: number; positions: Position[]; dividends: Dividend[]; transactions: Transaction[]; goals: Goal[]; history: HistoryPoint[] }
export interface TransactionInput { type: TransactionType; ticker: string; date: string; quantity: number; unitPrice: number; fees: number }

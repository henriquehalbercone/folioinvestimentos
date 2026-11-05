import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY) are not set. Using fallback placeholders.'
  );
}

export interface PortfolioRow {
  id: string;
  name: string;
  description: string;
  cash_balance: number;
  created_at?: string;
  updated_at?: string;
}

export interface AssetQuote {
  ticker: string;
  name: string;
  current_price: number;
  daily_change: number;
  asset_class: string;
  updated_at?: string;
}

export interface TransactionRow {
  id: string;
  portfolio_id: string;
  type: 'Compra' | 'Venda';
  ticker: string;
  date: string;
  quantity: number;
  unit_price: number;
  fees: number;
  created_at?: string;
}

export interface GoalRow {
  id: string;
  portfolio_id: string;
  title: string;
  type: 'wealth' | 'income';
  target: number;
  deadline: string;
  monthly_contribution: number;
  created_at?: string;
}

export type Database = {
  public: {
    Tables: {
      portfolios: {
        Row: PortfolioRow;
        Insert: Partial<PortfolioRow> & { id: string; name: string };
        Update: Partial<PortfolioRow>;
      };
      asset_quotes: {
        Row: AssetQuote;
        Insert: Partial<AssetQuote> & { ticker: string };
        Update: Partial<AssetQuote>;
      };
      transactions: {
        Row: TransactionRow;
        Insert: Partial<TransactionRow> & { portfolio_id: string; type: 'Compra' | 'Venda'; ticker: string; date: string; quantity: number; unit_price: number };
        Update: Partial<TransactionRow>;
      };
      goals: {
        Row: GoalRow;
        Insert: Partial<GoalRow> & { portfolio_id: string; title: string; target: number; deadline: string };
        Update: Partial<GoalRow>;
      };
    };
  };
};

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);

import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import { supabase } from '@/lib/supabase';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

function formatYahooSymbol(ticker: string): string | null {
  const t = ticker.trim().toUpperCase();

  // Ativos de renda fixa não são negociados no Yahoo Finance
  if (t.startsWith('CDB') || t.startsWith('LCI') || t.startsWith('LCA') || t.startsWith('TESOURO')) {
    return null;
  }

  // Criptoativos
  if (t === 'BTC' || t === 'BTC-USD') return 'BTC-USD';
  if (t === 'ETH' || t === 'ETH-USD') return 'ETH-USD';
  if (t === 'SOL' || t === 'SOL-USD') return 'SOL-USD';

  // Ações e FIIs da B3: 4 letras seguidas de 1 ou 2 dígitos (ex: BBAS3, PETR4, HGLG11, MXRF11)
  if (/^[A-Z]{4}\d{1,2}$/.test(t)) {
    return `${t}.SA`;
  }

  // Ativos internacionais (ex: AAPL, NVDA, MSFT)
  return t;
}

function inferAssetClass(ticker: string): string {
  const t = ticker.trim().toUpperCase();
  if (t === 'BTC' || t.startsWith('BTC') || t.startsWith('ETH') || t.startsWith('SOL')) return 'Criptomoedas';
  if (t.startsWith('TESOURO')) return 'Tesouro Direto';
  if (t.startsWith('CDB') || t.startsWith('LCI') || t.startsWith('LCA') || t.startsWith('CRI') || t.startsWith('CRA')) return 'Renda Fixa';
  if (t.endsWith('11') && /^[A-Z]{4}11$/.test(t)) return 'FIIs';
  if (/^[A-Z]{4}\d{1,2}$/.test(t)) return 'Ações';
  return 'Stocks';
}

async function handleSync(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const portfolioId = searchParams.get('portfolio_id');

    // 1. Consulta tickers únicos com transações na carteira
    const txQuery = portfolioId
      ? supabase.from('transactions').select('ticker').eq('portfolio_id', portfolioId)
      : supabase.from('transactions').select('ticker');

    const { data: transactions, error: txError } = await txQuery;

    if (txError) {
      return NextResponse.json(
        { success: false, error: 'Erro ao consultar transações: ' + txError.message },
        { status: 500 }
      );
    }

    // Coleta tickers únicos das transações (ou faz fallback para a tabela asset_quotes)
    let tickers: string[] = Array.from(new Set(((transactions ?? []) as Array<{ ticker: string }>).map(t => t.ticker.trim().toUpperCase())));

    if (tickers.length === 0) {
      const { data: quotesData } = await supabase.from('asset_quotes').select('ticker');
      if (quotesData && quotesData.length > 0) {
        tickers = (quotesData as Array<{ ticker: string }>).map(q => q.ticker);
      }
    }

    const updatedQuotes: Array<{
      ticker: string;
      symbolUsed: string;
      regularMarketPrice: number;
      regularMarketChangePercent: number;
    }> = [];

    const errors: Array<{ ticker: string; error: string }> = [];

    // 2. Para cada ticker, formata e busca no Yahoo Finance
    for (const ticker of tickers) {
      const symbol = formatYahooSymbol(ticker);
      if (!symbol) {
        // Renda fixa mantida com os dados atuais
        continue;
      }

      try {
        const quote = await yahooFinance.quote(symbol);

        if (quote && typeof quote.regularMarketPrice === 'number') {
          const price = Math.round((quote.regularMarketPrice + Number.EPSILON) * 100) / 100;
          const changePercent = typeof quote.regularMarketChangePercent === 'number'
            ? Math.round((quote.regularMarketChangePercent + Number.EPSILON) * 100) / 100
            : 0;

          // Upsert no Supabase
          const { error: upsertError } = await supabase
            .from('asset_quotes')
            .upsert(
              {
                ticker,
                name: quote.shortName || quote.longName || ticker,
                current_price: price,
                daily_change: changePercent,
                asset_class: inferAssetClass(ticker),
                updated_at: new Date().toISOString()
              },
              { onConflict: 'ticker' }
            );

          if (upsertError) {
            errors.push({ ticker, error: upsertError.message });
          } else {
            updatedQuotes.push({
              ticker,
              symbolUsed: symbol,
              regularMarketPrice: price,
              regularMarketChangePercent: changePercent
            });
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push({ ticker, error: message });
      }
    }

    return NextResponse.json({
      success: true,
      totalUpdated: updatedQuotes.length,
      updated: updatedQuotes,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString()
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleSync(request);
}

export async function POST(request: Request) {
  return handleSync(request);
}

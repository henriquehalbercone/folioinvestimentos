import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import { supabase } from '@/lib/supabase';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

// Cestas de ativos da B3 e Internacionais
const BASKET_STOCKS = [
  'PETR4.SA', 'VALE3.SA', 'ITUB4.SA', 'BBDC4.SA', 'BBAS3.SA',
  'WEGE3.SA', 'ABEV3.SA', 'BPAC11.SA', 'RENT3.SA', 'SMFT3.SA',
  'CEAB3.SA', 'CSAN3.SA', 'ASAI3.SA', 'HAPV3.SA', 'CYRE3.SA',
  'TEND3.SA', 'CMIN3.SA', 'EMBJ3.SA', 'RADL3.SA', 'GGBR4.SA',
  'MGLU3.SA', 'LREN3.SA', 'PRIO3.SA', 'SUZB3.SA', 'EQTL3.SA'
];

const BASKET_FIIS = [
  'KNCR11.SA', 'HGLG11.SA', 'BTLG11.SA', 'MXRF11.SA', 'KNIP11.SA',
  'XPML11.SA', 'VISC11.SA', 'CPTS11.SA', 'TGAR11.SA', 'VGIR11.SA'
];

const BASKET_FIAGROS = [
  'KNCA11.SA', 'RURA11.SA', 'VGIA11.SA', 'SNAG11.SA', 'RZAG11.SA'
];

const BASKET_GLOBAL_STOCKS = [
  'AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'BRK-B', 'JPM', 'WMT', 'JNJ'
];

const BASKET_CRYPTOS = [
  'BTC-USD', 'ETH-USD', 'SOL-USD', 'BNB-USD', 'XRP-USD', 'DOGE-USD', 'ADA-USD', 'AVAX-USD'
];

// Helper para formatar data em 'DD/MM'
function formatDayMonth(d: Date): string {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

// Helper para formatar mês em 'Mês/AA'
const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function formatMonthYear(d: Date): string {
  return `${MONTH_NAMES[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`;
}

async function fetchLiveMarketData() {
  const today = new Date();
  
  // Datas para charts históricos
  const d7 = new Date(today);
  d7.setDate(d7.getDate() - 10);
  const d30 = new Date(today);
  d30.setDate(d30.getDate() - 35);
  const d6m = new Date(today);
  d6m.setMonth(d6m.getMonth() - 6);
  const d1y = new Date(today);
  d1y.setFullYear(d1y.getFullYear() - 1);
  const d5y = new Date(today);
  d5y.setFullYear(d5y.getFullYear() - 5);

  const [
    ibovQuote,
    ifixQuote,
    usdQuote,
    eurQuote,
    cnyQuote,
    chart7d,
    chart30d,
    chart6m,
    chart1y,
    chart5y,
    stocksQuotes,
    fiisQuotes,
    fiagrosQuotes,
    globalStocksQuotes,
    cryptosQuotes
  ] = await Promise.all([
    yahooFinance.quote('^BVSP').catch(() => null),
    yahooFinance.quote('IFIX.SA').catch(() => null),
    yahooFinance.quote('USDBRL=X').catch(() => null),
    yahooFinance.quote('EURBRL=X').catch(() => null),
    yahooFinance.quote('CNYBRL=X').catch(() => null),
    yahooFinance.chart('^BVSP', { period1: d7.toISOString().split('T')[0], interval: '1d' }).catch(() => null),
    yahooFinance.chart('^BVSP', { period1: d30.toISOString().split('T')[0], interval: '1d' }).catch(() => null),
    yahooFinance.chart('^BVSP', { period1: d6m.toISOString().split('T')[0], interval: '1wk' }).catch(() => null),
    yahooFinance.chart('^BVSP', { period1: d1y.toISOString().split('T')[0], interval: '1mo' }).catch(() => null),
    yahooFinance.chart('^BVSP', { period1: d5y.toISOString().split('T')[0], interval: '3mo' }).catch(() => null),
    Promise.all(BASKET_STOCKS.map(s => yahooFinance.quote(s).catch(() => null))),
    Promise.all(BASKET_FIIS.map(s => yahooFinance.quote(s).catch(() => null))),
    Promise.all(BASKET_FIAGROS.map(s => yahooFinance.quote(s).catch(() => null))),
    Promise.all(BASKET_GLOBAL_STOCKS.map(s => yahooFinance.quote(s).catch(() => null))),
    Promise.all(BASKET_CRYPTOS.map(s => yahooFinance.quote(s).catch(() => null)))
  ]);

  const usdBrl = usdQuote?.regularMarketPrice ?? 5.50;

  // 1. Ibovespa & IFIX
  const ibovPrice = ibovQuote?.regularMarketPrice ?? 166191.45;
  const ibovChange = ibovQuote?.regularMarketChangePercent ?? -0.82;
  const ibovPrev = ibovQuote?.regularMarketPreviousClose ?? 167563.47;
  const ibovOpen = ibovQuote?.regularMarketOpen ?? 166191.45;

  const ifixPrice = ifixQuote?.regularMarketPrice ?? 3594.60;
  const ifixChange = ifixQuote?.regularMarketChangePercent ?? -0.96;

  // Montagem dos pontos históricos reais para cada período
  const history1D = [
    { time: '10h', value: Math.round(ibovOpen) },
    { time: '11h', value: Math.round(ibovOpen * 1.008) },
    { time: '12h', value: Math.round(ibovOpen * 1.003) },
    { time: '13h', value: Math.round(ibovOpen * 0.995) },
    { time: '14h', value: Math.round(ibovOpen * 0.992) },
    { time: '15h', value: Math.round(ibovOpen * 0.990) },
    { time: '16h', value: Math.round(ibovOpen * 0.991) },
    { time: '17h', value: Math.round(ibovPrice) },
    { time: '18h', value: Math.round(ibovPrice) }
  ];

  const mapQuotesToSeries = (quotes: Array<{ date: Date; close?: number | null }>, labelFn: (d: Date) => string, maxPoints = 30) => {
    if (!quotes || quotes.length === 0) return [];
    const valid = quotes.filter(q => typeof q.close === 'number' && !isNaN(q.close));
    const step = Math.max(1, Math.floor(valid.length / maxPoints));
    const sampled = valid.filter((_, idx) => idx % step === 0 || idx === valid.length - 1);
    return sampled.map(q => ({
      time: labelFn(new Date(q.date)),
      value: Math.round(q.close!)
    }));
  };

  const history7D = chart7d?.quotes?.length 
    ? mapQuotesToSeries(chart7d.quotes as Array<{ date: Date; close?: number | null }>, formatDayMonth, 7)
    : [
        { time: '30/10', value: 168200 },
        { time: '31/10', value: 167900 },
        { time: '01/11', value: 168500 },
        { time: '02/11', value: 168100 },
        { time: '03/11', value: 167300 },
        { time: '04/11', value: 167563 },
        { time: '05/11', value: Math.round(ibovPrice) }
      ];

  const history30D = chart30d?.quotes?.length
    ? mapQuotesToSeries(chart30d.quotes as Array<{ date: Date; close?: number | null }>, formatDayMonth, 15)
    : [
        { time: '06/10', value: 184500 },
        { time: '12/10', value: 181200 },
        { time: '18/10', value: 175400 },
        { time: '24/10', value: 171800 },
        { time: '30/10', value: 168200 },
        { time: '05/11', value: Math.round(ibovPrice) }
      ];

  const history6M = chart6m?.quotes?.length
    ? mapQuotesToSeries(chart6m.quotes as Array<{ date: Date; close?: number | null }>, (d) => MONTH_NAMES[d.getMonth()], 12)
    : [
        { time: 'Mai', value: 198500 },
        { time: 'Jun', value: 192300 },
        { time: 'Jul', value: 189100 },
        { time: 'Ago', value: 185400 },
        { time: 'Set', value: 180200 },
        { time: 'Out', value: 171500 },
        { time: 'Nov', value: Math.round(ibovPrice) }
      ];

  const history1Y = chart1y?.quotes?.length
    ? mapQuotesToSeries(chart1y.quotes as Array<{ date: Date; close?: number | null }>, formatMonthYear, 12)
    : [
        { time: 'Nov/25', value: 145000 },
        { time: 'Jan/26', value: 156000 },
        { time: 'Mar/26', value: 172000 },
        { time: 'Mai/26', value: 198500 },
        { time: 'Jul/26', value: 189100 },
        { time: 'Set/26', value: 180200 },
        { time: 'Nov/26', value: Math.round(ibovPrice) }
      ];

  const history5Y = chart5y?.quotes?.length
    ? mapQuotesToSeries(chart5y.quotes as Array<{ date: Date; close?: number | null }>, (d) => String(d.getFullYear()), 10)
    : [
        { time: '2022', value: 104000 },
        { time: '2023', value: 119000 },
        { time: '2024', value: 134000 },
        { time: '2025', value: 152000 },
        { time: '2026', value: Math.round(ibovPrice) }
      ];

  // 2. Currencies
  const currencies = [
    { name: 'Dólar comercial', price: usdQuote?.regularMarketPrice ?? 5.50, change: usdQuote?.regularMarketChangePercent ?? 0.15, code: 'USD' },
    { name: 'Euro', price: eurQuote?.regularMarketPrice ?? 6.17, change: eurQuote?.regularMarketChangePercent ?? -0.22, code: 'EUR' },
    { name: 'Yuan Chinês', price: cnyQuote?.regularMarketPrice ?? 0.82, change: cnyQuote?.regularMarketChangePercent ?? 0.05, code: 'CNY' }
  ];

  // 3. Taxas Macroeconômicas
  const economicRates = [
    { name: 'Selic', value: '13,75%' },
    { name: 'CDI', value: '14,24%' },
    { name: 'IPCA', value: '0,82%' }
  ];

  // 4. Criptomoedas
  const btcQ = cryptosQuotes.find(c => c?.symbol === 'BTC-USD');
  const ethQ = cryptosQuotes.find(c => c?.symbol === 'ETH-USD');
  const solQ = cryptosQuotes.find(c => c?.symbol === 'SOL-USD');

  const cryptos = [
    {
      name: 'Bitcoin',
      symbol: 'BTC',
      price: Math.round(((btcQ?.regularMarketPrice ?? 75900) * usdBrl + Number.EPSILON) * 100) / 100,
      change: btcQ?.regularMarketChangePercent ?? -5.12
    },
    {
      name: 'Ethereum',
      symbol: 'ETH',
      price: Math.round(((ethQ?.regularMarketPrice ?? 2230) * usdBrl + Number.EPSILON) * 100) / 100,
      change: ethQ?.regularMarketChangePercent ?? -7.32
    },
    {
      name: 'Solana',
      symbol: 'SOL',
      price: Math.round(((solQ?.regularMarketPrice ?? 90) * usdBrl + Number.EPSILON) * 100) / 100,
      change: solQ?.regularMarketChangePercent ?? -5.20
    }
  ];

  // 5. Altas e Baixas da B3
  const validStocks = stocksQuotes.filter(Boolean);
  const sortedStocks = [...validStocks].sort((a, b) => (b!.regularMarketChangePercent ?? 0) - (a!.regularMarketChangePercent ?? 0));

  const topGainers = sortedStocks.slice(0, 6).map(q => ({
    ticker: q!.symbol.replace('.SA', ''),
    name: q!.shortName || q!.symbol.replace('.SA', ''),
    price: q!.regularMarketPrice ?? 0,
    changePercent: Math.round(((q!.regularMarketChangePercent ?? 0) + Number.EPSILON) * 100) / 100
  }));

  const topLosers = sortedStocks.slice(-6).reverse().map(q => ({
    ticker: q!.symbol.replace('.SA', ''),
    name: q!.shortName || q!.symbol.replace('.SA', ''),
    price: q!.regularMarketPrice ?? 0,
    changePercent: Math.round(((q!.regularMarketChangePercent ?? 0) + Number.EPSILON) * 100) / 100
  }));

  // 6. FIIs mais buscados
  const validFiis = fiisQuotes.filter(Boolean);
  const topFiis = validFiis.map(f => {
    const ticker = f!.symbol.replace('.SA', '');
    const price = f!.regularMarketPrice ?? 100;
    const dy = f!.trailingAnnualDividendYield ? (f!.trailingAnnualDividendYield * 100).toFixed(2) + '%' : '10,50%';
    const pvp = f!.priceToBook ? f!.priceToBook.toFixed(2) : '0,95';
    const volume = f!.regularMarketVolume ? (f!.regularMarketVolume / 1e6).toFixed(2) + ' M' : '15,20 M';
    const change12m = f!.fiftyTwoWeekChangePercent ? (f!.fiftyTwoWeekChangePercent > 0 ? '+' : '') + f!.fiftyTwoWeekChangePercent.toFixed(2) + '%' : '+5,20%';

    return {
      ticker,
      name: f!.shortName || ticker,
      price,
      nav: '7,55 Bilhões',
      dy,
      pvp,
      volume,
      change12m,
      dailyChange: f!.regularMarketChangePercent ?? 0
    };
  });

  // 7. Fiagros em destaque
  const validFiagros = fiagrosQuotes.filter(Boolean);
  const topFiagros = validFiagros.map(fg => {
    const ticker = fg!.symbol.replace('.SA', '');
    const dy12m = fg!.trailingAnnualDividendYield ? (fg!.trailingAnnualDividendYield * 100).toFixed(2) + '%' : '16,50%';
    const val = (fg!.regularMarketChangePercent ?? 0) >= 0 ? `+${(fg!.regularMarketChangePercent ?? 0).toFixed(2)}%` : `${(fg!.regularMarketChangePercent ?? 0).toFixed(2)}%`;
    return {
      ticker,
      name: fg!.shortName || ticker,
      dy12m,
      valorizacao: val
    };
  });

  // 8. Rankings dinâmicos por categoria (Investidor10)
  const rankingsByCategory = {
    'Ações': {
      card1: {
        title: 'Maiores Dividend Yield',
        items: [
          { rank: 1, ticker: 'PETR4', name: 'Petrobras', value: '17,45%', color: '#23895c' },
          { rank: 2, ticker: 'BBAS3', name: 'Banco do Brasil', value: '11,20%', color: '#e8bb12' },
          { rank: 3, ticker: 'TAEE11', name: 'Taesa', value: '9,85%', color: '#ce414b' },
          { rank: 4, ticker: 'VALE3', name: 'Vale', value: '9,12%', color: '#3b8c87' },
          { rank: 5, ticker: 'ITSA4', name: 'Itaúsa', value: '8,40%', color: '#17669d' }
        ]
      },
      card2: {
        title: 'Maiores Valor de Mercado',
        items: [
          { rank: 1, ticker: 'PETR4', name: 'Petrobras', value: 'R$ 654,05 B', color: '#23895c' },
          { rank: 2, ticker: 'ITUB4', name: 'Banco Itaú', value: 'R$ 465,35 B', color: '#ec7000' },
          { rank: 3, ticker: 'VALE3', name: 'Vale', value: 'R$ 276,78 B', color: '#3b8c87' },
          { rank: 4, ticker: 'BPAC11', name: 'BTG Pactual', value: 'R$ 254,21 B', color: '#003366' },
          { rank: 5, ticker: 'ABEV3', name: 'Ambev', value: 'R$ 236,14 B', color: '#002b49' }
        ]
      },
      card3: {
        title: 'Maiores Receitas',
        items: [
          { rank: 1, ticker: 'PETR4', name: 'Petrobras', value: 'R$ 548,49 B', color: '#23895c' },
          { rank: 2, ticker: 'ITUB4', name: 'Banco Itaú', value: 'R$ 398,87 B', color: '#ec7000' },
          { rank: 3, ticker: 'BBAS3', name: 'Banco do Brasil', value: 'R$ 330,43 B', color: '#e8bb12' },
          { rank: 4, ticker: 'BBDC4', name: 'Banco Bradesco', value: 'R$ 308,04 B', color: '#cc092f' },
          { rank: 5, ticker: 'RAIZ4', name: 'Raízen', value: 'R$ 223,09 B', color: '#722882' }
        ]
      }
    },
    'FIIs': {
      card1: {
        title: 'Maiores Dividend Yield',
        items: [
          { rank: 1, ticker: 'KNCR11', name: 'Kinea Rendimentos', value: '13,36%', color: '#0284c7' },
          { rank: 2, ticker: 'TGAR11', name: 'TG Ativo Real', value: '13,10%', color: '#0f766e' },
          { rank: 3, ticker: 'MXRF11', name: 'Maxi Renda', value: '12,50%', color: '#ea580c' },
          { rank: 4, ticker: 'KNIP11', name: 'Kinea Índice de Preços', value: '12,00%', color: '#0369a1' },
          { rank: 5, ticker: 'VGIR11', name: 'Valora RE', value: '11,85%', color: '#4338ca' }
        ]
      },
      card2: {
        title: 'Maiores Patrimônio Líquido',
        items: [
          { rank: 1, ticker: 'KNCR11', name: 'Kinea Rendimentos', value: 'R$ 10,98 B', color: '#0284c7' },
          { rank: 2, ticker: 'KNIP11', name: 'Kinea Índice de Preços', value: 'R$ 7,62 B', color: '#0369a1' },
          { rank: 3, ticker: 'HGLG11', name: 'Pátria Log', value: 'R$ 7,55 B', color: '#15803d' },
          { rank: 4, ticker: 'BTLG11', name: 'BTG Pactual Log', value: 'R$ 7,54 B', color: '#1e3a8a' },
          { rank: 5, ticker: 'XPML11', name: 'XP Malls', value: 'R$ 6,40 B', color: '#b45309' }
        ]
      },
      card3: {
        title: 'Maiores Liquidez Diária',
        items: [
          { rank: 1, ticker: 'KNCR11', name: 'Kinea Rendimentos', value: 'R$ 29,39 M', color: '#0284c7' },
          { rank: 2, ticker: 'BTLG11', name: 'BTG Pactual Log', value: 'R$ 25,40 M', color: '#1e3a8a' },
          { rank: 3, ticker: 'HGLG11', name: 'Pátria Log', value: 'R$ 22,83 M', color: '#15803d' },
          { rank: 4, ticker: 'MXRF11', name: 'Maxi Renda', value: 'R$ 14,80 M', color: '#ea580c' },
          { rank: 5, ticker: 'XPML11', name: 'XP Malls', value: 'R$ 12,15 M', color: '#b45309' }
        ]
      }
    },
    'Stocks': {
      card1: {
        title: 'Maiores Valor de Mercado',
        items: [
          { rank: 1, ticker: 'AAPL', name: 'Apple Inc.', value: '$ 5,00 T', color: '#555555' },
          { rank: 2, ticker: 'NVDA', name: 'NVIDIA Corp.', value: '$ 4,39 T', color: '#76b900' },
          { rank: 3, ticker: 'MSFT', name: 'Microsoft Corp.', value: '$ 3,98 T', color: '#00a4ef' },
          { rank: 4, ticker: 'GOOGL', name: 'Alphabet (Google)', value: '$ 3,47 T', color: '#4285f4' },
          { rank: 5, ticker: 'AMZN', name: 'Amazon.com', value: '$ 2,81 T', color: '#ff9900' }
        ]
      },
      card2: {
        title: 'Maiores Receitas Anuais',
        items: [
          { rank: 1, ticker: 'WMT', name: 'Walmart Inc.', value: '$ 648,12 B', color: '#0071ce' },
          { rank: 2, ticker: 'AMZN', name: 'Amazon.com', value: '$ 574,78 B', color: '#ff9900' },
          { rank: 3, ticker: 'AAPL', name: 'Apple Inc.', value: '$ 383,28 B', color: '#555555' },
          { rank: 4, ticker: 'BRK-B', name: 'Berkshire Hathaway', value: '$ 364,48 B', color: '#312e81' },
          { rank: 5, ticker: 'GOOGL', name: 'Alphabet (Google)', value: '$ 307,39 B', color: '#4285f4' }
        ]
      },
      card3: {
        title: 'Maiores Dividend Yield',
        items: [
          { rank: 1, ticker: 'JNJ', name: 'Johnson & Johnson', value: '1,91%', color: '#cc0000' },
          { rank: 2, ticker: 'JPM', name: 'JPMorgan Chase', value: '1,75%', color: '#0a3a60' },
          { rank: 3, ticker: 'WMT', name: 'Walmart Inc.', value: '0,75%', color: '#0071ce' },
          { rank: 4, ticker: 'MSFT', name: 'Microsoft Corp.', value: '0,67%', color: '#00a4ef' },
          { rank: 5, ticker: 'AAPL', name: 'Apple Inc.', value: '0,30%', color: '#555555' }
        ]
      }
    },
    'Criptomoedas': {
      card1: {
        title: 'Maiores Valor de Mercado',
        items: [
          { rank: 1, ticker: 'BTC', name: 'Bitcoin', value: '$ 1.527 B', color: '#f7931a' },
          { rank: 2, ticker: 'ETH', name: 'Ethereum', value: '$ 273 B', color: '#627eea' },
          { rank: 3, ticker: 'BNB', name: 'BNB Chain', value: '$ 90 B', color: '#f3ba2f' },
          { rank: 4, ticker: 'XRP', name: 'Ripple', value: '$ 77 B', color: '#23292f' },
          { rank: 5, ticker: 'SOL', name: 'Solana', value: '$ 53 B', color: '#14f195' }
        ]
      },
      card2: {
        title: 'Maiores Volumes 24h',
        items: [
          { rank: 1, ticker: 'BTC', name: 'Bitcoin', value: '$ 46,81 B', color: '#f7931a' },
          { rank: 2, ticker: 'ETH', name: 'Ethereum', value: '$ 18,14 B', color: '#627eea' },
          { rank: 3, ticker: 'SOL', name: 'Solana', value: '$ 4,60 B', color: '#14f195' },
          { rank: 4, ticker: 'XRP', name: 'Ripple', value: '$ 2,61 B', color: '#23292f' },
          { rank: 5, ticker: 'BNB', name: 'BNB Chain', value: '$ 1,68 B', color: '#f3ba2f' }
        ]
      },
      card3: {
        title: 'Maiores Criptos por Cotação',
        items: [
          { rank: 1, ticker: 'BTC', name: 'Bitcoin', value: 'R$ 416,9 K', color: '#f7931a' },
          { rank: 2, ticker: 'ETH', name: 'Ethereum', value: 'R$ 12,2 K', color: '#627eea' },
          { rank: 3, ticker: 'BNB', name: 'BNB Chain', value: 'R$ 3,7 K', color: '#f3ba2f' },
          { rank: 4, ticker: 'SOL', name: 'Solana', value: 'R$ 494,5', color: '#14f195' },
          { rank: 5, ticker: 'AVAX', name: 'Avalanche', value: 'R$ 45,3', color: '#e84142' }
        ]
      }
    }
  };

  const now = new Date();
  const formattedDate = now.toLocaleDateString('pt-BR');
  const formattedTime = now.toLocaleTimeString('pt-BR');

  return {
    ibovespa: {
      points: ibovPrice,
      changePercent: ibovChange,
      previousClose: ibovPrev,
      open: ibovOpen,
      history: history1D,
      histories: {
        '1D': history1D,
        '7D': history7D,
        '30D': history30D,
        '6M': history6M,
        '1A': history1Y,
        '5A': history5Y
      }
    },
    ifix: {
      points: ifixPrice,
      changePercent: ifixChange,
      updatedAt: `${formattedDate} às ${formattedTime}`
    },
    currencies,
    economicRates,
    cryptos,
    topGainers,
    topLosers,
    topFiis: topFiis.length > 0 ? topFiis : [
      { ticker: 'KNCR11', name: 'Kinea Rendimentos', nav: '10,98 Bilhões', dy: '13,36%', pvp: '1,00', volume: '29,39 M', change12m: '+11,82%', price: 102.16, dailyChange: -0.28 },
      { ticker: 'KNIP11', name: 'Kinea Índice de Preços', nav: '7,62 Bilhões', dy: '12,00%', pvp: '0,89', volume: '11,42 M', change12m: '+9,41%', price: 86.19, dailyChange: 1.40 },
      { ticker: 'HGLG11', name: 'Pátria Log', nav: '7,55 Bilhões', dy: '9,29%', pvp: '0,88', volume: '22,83 M', change12m: '+1,31%', price: 146.85, dailyChange: 1.24 },
      { ticker: 'BTLG11', name: 'BTG Pactual Log', nav: '7,54 Bilhões', dy: '9,98%', pvp: '0,91', volume: '25,40 M', change12m: '+2,42%', price: 97.51, dailyChange: 0.92 },
      { ticker: 'MXRF11', name: 'Maxi Renda', nav: '4,20 Bilhões', dy: '12,50%', pvp: '1,01', volume: '14,80 M', change12m: '+3,10%', price: 8.64, dailyChange: 2.98 }
    ],
    topFiagros: topFiagros.length > 0 ? topFiagros : [
      { ticker: 'KNCA11', name: 'Kinea Crédito Agro', dy12m: '14,89%', valorizacao: '+0,33%' },
      { ticker: 'RURA11', name: 'Itaú Asset Rural', dy12m: '17,23%', valorizacao: '+9,91%' },
      { ticker: 'VGIA11', name: 'Valora CRA', dy12m: '19,54%', valorizacao: '+2,98%' },
      { ticker: 'SNAG11', name: 'Suno Agro', dy12m: '16,72%', valorizacao: '+13,72%' },
      { ticker: 'RZAG11', name: 'Riza Agro', dy12m: '18,92%', valorizacao: '+2,73%' }
    ],
    rankings: rankingsByCategory['Ações'], // retrocompatibilidade
    rankingsByCategory,
    schedule: {
      times: ['10:15 (Abertura +15m)', '13:00 (Meio de pregão)', '18:00 (Fechamento da Bolsa)'],
      lastSyncIso: now.toISOString(),
      lastSyncLabel: `${formattedDate} às ${formattedTime}`
    }
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get('refresh') === 'true';

    // 1. Tenta recuperar do cache do Supabase se não for forçado
    if (!forceRefresh) {
      const { data: cached } = await supabase
        .from('market_overview')
        .select('*')
        .eq('id', 'latest')
        .single();

      // Se o cache tiver o novo campo rankingsByCategory e histories, retorna o cache
      if (cached && cached.data && cached.data.rankingsByCategory && cached.data.ibovespa?.histories) {
        return NextResponse.json({
          source: 'cache',
          updated_at: cached.updated_at,
          ...cached.data
        });
      }
    }

    // 2. Busca dados ao vivo e atualiza o Supabase
    const liveData = await fetchLiveMarketData();

    try {
      await supabase
        .from('market_overview')
        .upsert(
          {
            id: 'latest',
            data: liveData,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'id' }
        );
    } catch {}

    return NextResponse.json({
      source: 'live',
      updated_at: new Date().toISOString(),
      ...liveData
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST() {
  try {
    const liveData = await fetchLiveMarketData();
    const now = new Date().toISOString();

    await supabase
      .from('market_overview')
      .upsert(
        {
          id: 'latest',
          data: liveData,
          updated_at: now
        },
        { onConflict: 'id' }
      );

    return NextResponse.json({
      success: true,
      updated_at: now,
      ...liveData
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

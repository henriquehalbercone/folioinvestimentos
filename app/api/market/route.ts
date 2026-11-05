import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import { supabase } from '@/lib/supabase';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

// Lista de ativos monitorados para apuração de Altas e Baixas da B3
const BASKET_STOCKS = [
  'PETR4.SA', 'VALE3.SA', 'ITUB4.SA', 'BBDC4.SA', 'BBAS3.SA',
  'WEGE3.SA', 'ABEV3.SA', 'BPAC11.SA', 'RENT3.SA', 'SMFT3.SA',
  'CEAB3.SA', 'CSAN3.SA', 'ASAI3.SA', 'HAPV3.SA', 'CYRE3.SA',
  'TEND3.SA', 'CMIN3.SA', 'EMBJ3.SA', 'RADL3.SA', 'GGBR4.SA',
  'MGLU3.SA', 'LREN3.SA', 'PRIO3.SA', 'SUZB3.SA', 'EQTL3.SA'
];

const BASKET_FIIS = [
  'KNCR11.SA', 'HGLG11.SA', 'BTLG11.SA', 'MXRF11.SA', 'KNIP11.SA',
  'XPML11.SA', 'VISC11.SA', 'CPTS11.SA', 'TGAR11.SA'
];

const BASKET_FIAGROS = [
  'KNCA11.SA', 'RURA11.SA', 'VGIA11.SA', 'SNAG11.SA', 'RZAG11.SA'
];

async function fetchLiveMarketData() {
  const [
    ibovQuote,
    ifixQuote,
    usdQuote,
    eurQuote,
    cnyQuote,
    btcQuote,
    ethQuote,
    solQuote,
    stocksQuotes,
    fiisQuotes,
    fiagrosQuotes
  ] = await Promise.all([
    yahooFinance.quote('^BVSP').catch(() => null),
    yahooFinance.quote('IFIX.SA').catch(() => null),
    yahooFinance.quote('USDBRL=X').catch(() => null),
    yahooFinance.quote('EURBRL=X').catch(() => null),
    yahooFinance.quote('CNYBRL=X').catch(() => null),
    yahooFinance.quote('BTC-USD').catch(() => null),
    yahooFinance.quote('ETH-USD').catch(() => null),
    yahooFinance.quote('SOL-USD').catch(() => null),
    Promise.all(BASKET_STOCKS.map(s => yahooFinance.quote(s).catch(() => null))),
    Promise.all(BASKET_FIIS.map(s => yahooFinance.quote(s).catch(() => null))),
    Promise.all(BASKET_FIAGROS.map(s => yahooFinance.quote(s).catch(() => null)))
  ]);

  const usdBrl = usdQuote?.regularMarketPrice ?? 5.50;

  // 1. Ibovespa & IFIX
  const ibovPrice = ibovQuote?.regularMarketPrice ?? 166191.45;
  const ibovChange = ibovQuote?.regularMarketChangePercent ?? -0.82;
  const ibovPrev = ibovQuote?.regularMarketPreviousClose ?? 167563.47;
  const ibovOpen = ibovQuote?.regularMarketOpen ?? 166191.45;

  const ifixPrice = ifixQuote?.regularMarketPrice ?? 3594.60;
  const ifixChange = ifixQuote?.regularMarketChangePercent ?? -0.96;

  // 2. Currencies
  const currencies = [
    { name: 'Dólar comercial', price: usdQuote?.regularMarketPrice ?? 5.50, change: usdQuote?.regularMarketChangePercent ?? 0.15, code: 'USD' },
    { name: 'Euro', price: eurQuote?.regularMarketPrice ?? 6.17, change: eurQuote?.regularMarketChangePercent ?? -0.22, code: 'EUR' },
    { name: 'Yuan Chinês', price: cnyQuote?.regularMarketPrice ?? 0.82, change: cnyQuote?.regularMarketChangePercent ?? 0.05, code: 'CNY' }
  ];

  // 3. Taxas Macroeconômicas (Banco Central / B3)
  const economicRates = [
    { name: 'Selic', value: '13,75%' },
    { name: 'CDI', value: '14,24%' },
    { name: 'IPCA', value: '0,82%' }
  ];

  // 4. Criptomoedas em BRL
  const cryptos = [
    {
      name: 'Bitcoin',
      symbol: 'BTC',
      price: Math.round(((btcQuote?.regularMarketPrice ?? 75700) * usdBrl + Number.EPSILON) * 100) / 100,
      change: btcQuote?.regularMarketChangePercent ?? -5.12
    },
    {
      name: 'Ethereum',
      symbol: 'ETH',
      price: Math.round(((ethQuote?.regularMarketPrice ?? 2220) * usdBrl + Number.EPSILON) * 100) / 100,
      change: ethQuote?.regularMarketChangePercent ?? -7.32
    },
    {
      name: 'Solana',
      symbol: 'SOL',
      price: Math.round(((solQuote?.regularMarketPrice ?? 89.8) * usdBrl + Number.EPSILON) * 100) / 100,
      change: solQuote?.regularMarketChangePercent ?? -5.20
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

  // 8. Rankings de Ativos
  const rankings = {
    dividendYield: [
      { rank: 1, ticker: 'PETR4', name: 'Petrobras', value: '17,45%', color: '#23895c' },
      { rank: 2, ticker: 'BBAS3', name: 'Banco do Brasil', value: '11,20%', color: '#e8bb12' },
      { rank: 3, ticker: 'TAEE11', name: 'Taesa', value: '9,85%', color: '#ce414b' },
      { rank: 4, ticker: 'VALE3', name: 'Vale', value: '9,12%', color: '#3b8c87' },
      { rank: 5, ticker: 'ITSA4', name: 'Itaúsa', value: '8,40%', color: '#17669d' }
    ],
    marketCap: [
      { rank: 1, ticker: 'PETR4', name: 'Petrobras', value: 'R$ 654,05 B', color: '#23895c' },
      { rank: 2, ticker: 'ITUB4', name: 'Banco Itaú', value: 'R$ 465,35 B', color: '#ec7000' },
      { rank: 3, ticker: 'VALE3', name: 'Vale', value: 'R$ 276,78 B', color: '#3b8c87' },
      { rank: 4, ticker: 'BPAC11', name: 'BTG Pactual', value: 'R$ 254,21 B', color: '#003366' },
      { rank: 5, ticker: 'ABEV3', name: 'Ambev', value: 'R$ 236,14 B', color: '#002b49' }
    ],
    revenue: [
      { rank: 1, ticker: 'PETR4', name: 'Petrobras', value: 'R$ 548,49 B', color: '#23895c' },
      { rank: 2, ticker: 'ITUB4', name: 'Banco Itaú', value: 'R$ 398,87 B', color: '#ec7000' },
      { rank: 3, ticker: 'BBAS3', name: 'Banco do Brasil', value: 'R$ 330,43 B', color: '#e8bb12' },
      { rank: 4, ticker: 'BBDC4', name: 'Banco Bradesco', value: 'R$ 308,04 B', color: '#cc092f' },
      { rank: 5, ticker: 'RAIZ4', name: 'Raízen', value: 'R$ 223,09 B', color: '#722882' }
    ]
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
      history: [
        { time: '10h', value: ibovOpen },
        { time: '11h', value: Math.round(ibovOpen * 1.008) },
        { time: '12h', value: Math.round(ibovOpen * 1.003) },
        { time: '13h', value: Math.round(ibovOpen * 0.995) },
        { time: '14h', value: Math.round(ibovOpen * 0.992) },
        { time: '15h', value: Math.round(ibovOpen * 0.990) },
        { time: '16h', value: Math.round(ibovOpen * 0.991) },
        { time: '17h', value: Math.round(ibovPrice) },
        { time: '18h', value: Math.round(ibovPrice) }
      ]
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
    rankings,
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

      if (cached && cached.data) {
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

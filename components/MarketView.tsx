'use client';

import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Clock, Globe, Landmark, RefreshCw, Sparkles, TrendingDown, TrendingUp, Trophy, Wallet } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { money, number, percent } from '@/lib/format';
import './market.css';

interface RankingItem {
  rank: number;
  ticker: string;
  name: string;
  value: string;
  color: string;
}

interface RankingCardData {
  title: string;
  items: RankingItem[];
}

interface CategoryRankings {
  card1: RankingCardData;
  card2: RankingCardData;
  card3: RankingCardData;
}

interface MarketData {
  ibovespa: {
    points: number;
    changePercent: number;
    previousClose: number;
    open: number;
    history: Array<{ time: string; value: number }>;
    histories?: Record<string, Array<{ time: string; value: number }>>;
  };
  ifix: {
    points: number;
    changePercent: number;
    updatedAt: string;
  };
  currencies: Array<{ name: string; price: number; change: number; code: string }>;
  economicRates: Array<{ name: string; value: string }>;
  cryptos: Array<{ name: string; symbol: string; price: number; change: number }>;
  topGainers: Array<{ ticker: string; name: string; price: number; changePercent: number }>;
  topLosers: Array<{ ticker: string; name: string; price: number; changePercent: number }>;
  topFiis: Array<{
    ticker: string;
    name: string;
    price: number;
    nav: string;
    dy: string;
    pvp: string;
    volume: string;
    change12m: string;
    dailyChange: number;
  }>;
  topFiagros: Array<{
    ticker: string;
    name: string;
    dy12m: string;
    valorizacao: string;
  }>;
  rankings?: {
    dividendYield: RankingItem[];
    marketCap: RankingItem[];
    revenue: RankingItem[];
  };
  rankingsByCategory?: {
    'Ações': CategoryRankings;
    'FIIs': CategoryRankings;
    'Stocks': CategoryRankings;
    'Criptomoedas': CategoryRankings;
  };
  schedule: {
    times: string[];
    lastSyncIso: string;
    lastSyncLabel: string;
  };
}

export function MarketView() {
  const [data, setData] = useState<MarketData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'Ações' | 'FIIs' | 'Stocks' | 'Criptomoedas'>('Ações');
  const [ibovPeriod, setIbovPeriod] = useState('1D');
  const [lastSyncLabel, setLastSyncLabel] = useState('');

  const loadData = async (refresh = false) => {
    try {
      setLoading(true);
      const url = refresh ? '/api/market?refresh=true' : '/api/market';
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setLastSyncLabel(json.schedule?.lastSyncLabel || new Date().toLocaleTimeString('pt-BR'));
      }
    } catch (err) {
      console.error('Falha ao carregar dados de mercado:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (!data) {
    return (
      <div className="panel position-empty" style={{ minHeight: '340px', justifyContent: 'center' }}>
        <RefreshCw size={26} className="spin" style={{ color: '#635bdb' }} />
        <h3>Carregando dados da B3 em tempo real...</h3>
        <p className="muted">Sincronizando índices, maiores altas, maiores baixas e rankings.</p>
      </div>
    );
  }

  const ibov = data.ibovespa;
  const isIbovPos = (ibov?.changePercent ?? 0) >= 0;

  // Gráfico do Ibovespa para o período selecionado
  const currentHistory = ibov.histories?.[ibovPeriod] ?? ibov.history ?? [];
  const firstVal = currentHistory[0]?.value ?? ibov.open;
  const lastVal = currentHistory[currentHistory.length - 1]?.value ?? ibov.points;
  const periodDiff = lastVal - firstVal;
  const periodPercent = firstVal > 0 ? (periodDiff / firstVal) * 100 : 0;
  const isPeriodPos = ibovPeriod === '1D' ? isIbovPos : periodPercent >= 0;

  // Rankings específicos da aba selecionada
  const currentCategoryRankings = data.rankingsByCategory?.[activeTab] ?? {
    card1: { title: 'Maiores Dividend Yield', items: data.rankings?.dividendYield || [] },
    card2: { title: 'Maiores Valor de Mercado', items: data.rankings?.marketCap || [] },
    card3: { title: 'Maiores Receitas', items: data.rankings?.revenue || [] }
  };

  return (
    <div className="market-view">
      {/* Banner Superior com Horários e Botão de Sincronização */}
      <section className="market-header-banner">
        <div className="market-header-info">
          <h2>
            <TrendingUp size={20} style={{ color: '#635bdb' }} />
            Radar do Mercado & Cotações Reais
          </h2>
          <p>
            Painel consolidado no padrão <strong>Investidor10</strong> com índices oficiais, Ações, FIIs, Stocks, Câmbio e Criptomoedas.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div className="market-schedule-pill" title="Atualização automática agendada na abertura, almoço e fechamento">
            <Clock size={13} />
            <span>Atualização: <strong>10:15</strong> · <strong>13:00</strong> · <strong>18:00</strong></span>
          </div>

          <button
            type="button"
            className="market-refresh-btn"
            onClick={() => loadData(true)}
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? 'spin' : ''} />
            <span>{loading ? 'Sincronizando...' : 'Atualizar agora'}</span>
          </button>
        </div>
      </section>

      {/* Grid B3: Ibovespa + Maiores Altas + Maiores Baixas */}
      <div className="market-b3-grid">
        {/* Card do Ibovespa */}
        <section className="market-panel">
          <div className="market-panel-title">
            <h3>
              <Landmark size={16} style={{ color: '#635bdb' }} />
              Ibovespa ({ibovPeriod})
            </h3>
            <small>Atualizado às {lastSyncLabel}</small>
          </div>

          <div className="ibov-points-row">
            <span className="ibov-points num">{number(ibov.points, 2)}</span>
            <span className={`market-badge-return ${isPeriodPos ? 'is-pos' : 'is-neg'}`}>
              {isPeriodPos ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {percent(ibovPeriod === '1D' ? ibov.changePercent : periodPercent, true)}
            </span>
          </div>

          <div className="ibov-subdetails">
            <span>Fechamento anterior: <b className="num">{number(ibov.previousClose, 2)}</b></span>
            <span>Abertura: <b className="num">{number(ibov.open, 2)}</b></span>
          </div>

          <div className="ibov-periods" role="group" aria-label="Período do Ibovespa">
            {['1D', '7D', '30D', '6M', '1A', '5A'].map(p => (
              <button
                type="button"
                key={p}
                className={`ibov-period-btn ${ibovPeriod === p ? 'active' : ''}`}
                onClick={() => setIbovPeriod(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="ibov-chart-wrap" role="img" aria-label={`Gráfico do Ibovespa no período ${ibovPeriod}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={currentHistory} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={45} tickFormatter={v => `${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(val: unknown) => [`${number(Number(val), 2)} pts`, 'Ibovespa']}
                  contentStyle={{ borderRadius: 8, fontSize: 11, border: '1px solid #e2e8f0' }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={isPeriodPos ? '#10b981' : '#f43f5e'}
                  strokeWidth={2.2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Card Maiores Altas */}
        <section className="market-panel">
          <div className="market-panel-title">
            <h3>
              <TrendingUp size={16} style={{ color: '#10b981' }} />
              Maiores Altas
            </h3>
            <span className="market-badge-return is-pos">B3</span>
          </div>

          <div className="market-ticker-list">
            {data.topGainers.map(item => (
              <div className="market-ticker-item" key={item.ticker}>
                <div className="market-ticker-info">
                  <span className="market-ticker-badge">{item.ticker}</span>
                  <div className="market-ticker-name">
                    <strong>{item.ticker}</strong>
                    <small>{item.name}</small>
                  </div>
                </div>
                <div className="market-ticker-numbers">
                  <strong className="positive num">+{number(item.changePercent, 2)}%</strong>
                  <small className="num">{money(item.price)}</small>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Card Maiores Baixas */}
        <section className="market-panel">
          <div className="market-panel-title">
            <h3>
              <TrendingDown size={16} style={{ color: '#f43f5e' }} />
              Maiores Baixas
            </h3>
            <span className="market-badge-return is-neg">B3</span>
          </div>

          <div className="market-ticker-list">
            {data.topLosers.map(item => (
              <div className="market-ticker-item" key={item.ticker}>
                <div className="market-ticker-info">
                  <span className="market-ticker-badge">{item.ticker}</span>
                  <div className="market-ticker-name">
                    <strong>{item.ticker}</strong>
                    <small>{item.name}</small>
                  </div>
                </div>
                <div className="market-ticker-numbers">
                  <strong className="negative num">{number(item.changePercent, 2)}%</strong>
                  <small className="num">{money(item.price)}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Grid Macro: Moedas + Índices + Criptos */}
      <div className="market-macro-grid">
        {/* Moedas */}
        <section className="market-panel">
          <div className="market-panel-title">
            <h3>
              <Globe size={15} style={{ color: '#635bdb' }} />
              Moedas & Câmbio
            </h3>
          </div>
          <table className="macro-table">
            <thead>
              <tr>
                <th>Moeda</th>
                <th style={{ textAlign: 'right' }}>Cotação</th>
              </tr>
            </thead>
            <tbody>
              {data.currencies.map(c => (
                <tr key={c.name}>
                  <td><strong>{c.name}</strong></td>
                  <td className="num">{money(c.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Índices Macroeconômicos */}
        <section className="market-panel">
          <div className="market-panel-title">
            <h3>
              <Landmark size={15} style={{ color: '#f59e0b' }} />
              Taxas & Índices
            </h3>
          </div>
          <table className="macro-table">
            <thead>
              <tr>
                <th>Índice</th>
                <th style={{ textAlign: 'right' }}>Taxa Anual</th>
              </tr>
            </thead>
            <tbody>
              {data.economicRates.map(r => (
                <tr key={r.name}>
                  <td><strong>{r.name}</strong></td>
                  <td className="num positive">{r.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Criptomoedas */}
        <section className="market-panel">
          <div className="market-panel-title">
            <h3>
              <Wallet size={15} style={{ color: '#eab308' }} />
              Criptomoedas (BRL)
            </h3>
          </div>
          <table className="macro-table">
            <thead>
              <tr>
                <th>Moeda</th>
                <th style={{ textAlign: 'center' }}>Variação</th>
                <th style={{ textAlign: 'right' }}>Cotação</th>
              </tr>
            </thead>
            <tbody>
              {data.cryptos.map(cr => (
                <tr key={cr.symbol}>
                  <td>
                    <strong>{cr.name}</strong> <small className="muted">({cr.symbol})</small>
                  </td>
                  <td style={{ textAlign: 'center' }} className={`num ${cr.change >= 0 ? 'positive' : 'negative'}`}>
                    {percent(cr.change, true)}
                  </td>
                  <td className="num">{money(cr.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Seção Fundos Imobiliários & Fiagros */}
      <section className="market-panel">
        <div className="market-panel-title" style={{ marginBottom: '18px' }}>
          <div>
            <h3>Tudo sobre Fundos Imobiliários & Fiagros</h3>
            <small>Cotações em tempo real dos FIIs de maior liquidez e Fiagros da B3</small>
          </div>
        </div>

        <div className="market-fiis-grid">
          {/* Tabela dos FIIs mais buscados */}
          <div className="table-wrap">
            <table className="fiis-table">
              <thead>
                <tr>
                  <th>Fundo Imobiliário</th>
                  <th>Preço Atual</th>
                  <th>DY Atual</th>
                  <th>P/VP</th>
                  <th>Liquidez Diária</th>
                  <th>Var. 12m</th>
                </tr>
              </thead>
              <tbody>
                {data.topFiis.map(fii => (
                  <tr key={fii.ticker}>
                    <td>
                      <strong>{fii.ticker}</strong>
                      <div style={{ fontSize: '10px', color: '#8c98a9' }}>{fii.name}</div>
                    </td>
                    <td className="num">{money(fii.price)}</td>
                    <td className="num positive">{fii.dy}</td>
                    <td className="num">{fii.pvp}</td>
                    <td className="num muted">{fii.volume}</td>
                    <td className={`num ${fii.change12m.startsWith('+') ? 'positive' : 'negative'}`}>
                      {fii.change12m}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Coluna Lateral: IFIX + Fiagros */}
          <div>
            <div className="ifix-card-widget">
              <div className="ifix-header">IFIX · Índice de FIIs da B3</div>
              <div className="ifix-points-row">
                <span className="ifix-points num">{number(data.ifix.points, 2)} pts</span>
                <span className={`ifix-badge ${data.ifix.changePercent < 0 ? 'is-neg' : ''}`}>
                  {percent(data.ifix.changePercent, true)}
                </span>
              </div>
              <div className="ifix-updated">
                Atualizado em {data.ifix.updatedAt}
              </div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '12px', border: '1px solid #eef1f6', padding: '16px' }}>
              <h4 style={{ margin: '0 0 12px', fontSize: '12px', fontWeight: 700, color: '#33415c' }}>
                🌾 Fiagros em destaque
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {data.topFiagros.map(fg => (
                  <div key={fg.ticker} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', padding: '6px 0', borderBottom: '1px solid #edf0f5' }}>
                    <div>
                      <strong>{fg.ticker}</strong>
                      <div style={{ fontSize: '9px', color: '#909bb0' }}>{fg.name}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="positive num" style={{ fontWeight: 600 }}>DY: {fg.dy12m}</div>
                      <small className="muted">{fg.valorizacao}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rankings de Ativos (Estilo Investidor10) */}
      <section className="market-panel">
        <div className="market-panel-title">
          <div>
            <h3>
              <Trophy size={16} style={{ color: '#eab308' }} />
              Rankings de Ativos · {activeTab}
            </h3>
            <small>Compare os líderes de mercado em {activeTab} por métricas fundamentais</small>
          </div>
          <div className="rankings-toolbar">
            {(['Ações', 'FIIs', 'Stocks', 'Criptomoedas'] as const).map(tab => (
              <button
                type="button"
                key={tab}
                className={`ranking-tab-btn ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="rankings-cards-grid">
          {/* Card 1 */}
          <div className="ranking-card">
            <h4>{currentCategoryRankings.card1.title}</h4>
            {currentCategoryRankings.card1.items.map(item => (
              <div className="ranking-item" key={item.ticker}>
                <span className="ranking-rank">#{item.rank}</span>
                <div className="ranking-details">
                  <span className="ranking-logo-mini" style={{ background: item.color }}>
                    {item.ticker.slice(0, 2)}
                  </span>
                  <div className="ranking-name-col">
                    <strong>{item.ticker}</strong>
                    <small>{item.name}</small>
                  </div>
                </div>
                <strong className="ranking-val positive num">{item.value}</strong>
              </div>
            ))}
          </div>

          {/* Card 2 */}
          <div className="ranking-card">
            <h4>{currentCategoryRankings.card2.title}</h4>
            {currentCategoryRankings.card2.items.map(item => (
              <div className="ranking-item" key={item.ticker}>
                <span className="ranking-rank">#{item.rank}</span>
                <div className="ranking-details">
                  <span className="ranking-logo-mini" style={{ background: item.color }}>
                    {item.ticker.slice(0, 2)}
                  </span>
                  <div className="ranking-name-col">
                    <strong>{item.ticker}</strong>
                    <small>{item.name}</small>
                  </div>
                </div>
                <strong className="ranking-val num">{item.value}</strong>
              </div>
            ))}
          </div>

          {/* Card 3 */}
          <div className="ranking-card">
            <h4>{currentCategoryRankings.card3.title}</h4>
            {currentCategoryRankings.card3.items.map(item => (
              <div className="ranking-item" key={item.ticker}>
                <span className="ranking-rank">#{item.rank}</span>
                <div className="ranking-details">
                  <span className="ranking-logo-mini" style={{ background: item.color }}>
                    {item.ticker.slice(0, 2)}
                  </span>
                  <div className="ranking-name-col">
                    <strong>{item.ticker}</strong>
                    <small>{item.name}</small>
                  </div>
                </div>
                <strong className="ranking-val num">{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default MarketView;

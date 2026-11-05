'use client';

import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import type { AssetClass, Portfolio, Position, TransactionType } from '@/data/types';
import { money, number, percent } from '@/lib/format';
import { AssetLogo } from './AssetLogo';
import './trading.css';

interface PositionTableProps {
  portfolio: Portfolio;
  onTrade: (ticker: string, type: TransactionType) => void;
  onDetails: (position: Position) => void;
  compact?: boolean;
}

const normalizeClass = (cls: string): AssetClass => {
  if (cls === 'Ações B3') return 'Ações';
  if (cls === 'Fundos Imobiliários') return 'FIIs';
  if (cls === 'Cripto') return 'Criptomoedas';
  return cls as AssetClass;
};

const classes: AssetClass[] = ['Ações', 'FIIs', 'Stocks', 'Criptomoedas', 'Tesouro Direto', 'Renda Fixa'];

function Weight({ value }: { value: number }) {
  return <div className="position-weight"><span className="num">{percent(value)}</span><span className="position-weight-track" aria-hidden="true"><span style={{ width: `${Math.min(value, 100)}%` }} /></span></div>;
}

export function PositionTable({ portfolio, onTrade, onDetails, compact = false }: PositionTableProps) {
  const [collapsed, setCollapsed] = useState<AssetClass[]>([]);
  const [query, setQuery] = useState('');
  const [onlyPositive, setOnlyPositive] = useState(false);
  const invested = portfolio.positions.reduce((sum, p) => sum + p.quantity * p.currentPrice, 0);
  const positions = portfolio.positions.filter(p => (!query || `${p.ticker} ${p.name}`.toLowerCase().includes(query.toLowerCase())) && (!onlyPositive || p.currentPrice > p.averagePrice));
  const leaders = [...positions].sort((a, b) => b.quantity * b.currentPrice - a.quantity * a.currentPrice).slice(0, 5);
  const weight = (p: Position) => invested ? p.quantity * p.currentPrice / invested * 100 : 0;

  const renderAsset = (p: Position) => <button className="position-asset" onClick={() => onDetails(p)} aria-label={`Ver detalhes de ${p.ticker}`}><AssetLogo asset={p} /><span><strong>{p.ticker}</strong><small>{p.name}</small></span></button>;
  const renderReturn = (p: Position) => <span className={`position-return num ${p.currentPrice >= p.averagePrice ? 'positive' : 'negative'}`}><strong>{percent(p.averagePrice ? (p.currentPrice / p.averagePrice - 1) * 100 : 0, true)}</strong>{!compact && <small>{money((p.currentPrice - p.averagePrice) * p.quantity)}</small>}</span>;

  if (compact) return <section className="panel positions-panel compact-positions">
    <div className="positions-panel-heading"><div><h2 className="section-heading">Principais ativos</h2><p className="muted">As maiores posições da sua carteira</p></div><span className="position-count">Top {leaders.length}</span></div>
    <div className="table-wrap"><table className="data-table positions-table"><thead><tr><th>Ativo</th><th>Preço atual</th><th>No dia</th><th>Rentabilidade</th><th>Saldo atual</th><th>Peso</th></tr></thead><tbody>{leaders.map(p => <tr key={p.ticker}><td>{renderAsset(p)}</td><td className="num">{money(p.currentPrice)}</td><td className={`num ${p.dailyChange >= 0 ? 'positive' : 'negative'}`}>{percent(p.dailyChange, true)}</td><td>{renderReturn(p)}</td><td className="num position-balance">{money(p.quantity * p.currentPrice)}</td><td><Weight value={weight(p)} /></td></tr>)}</tbody></table></div>
    {!leaders.length && <p className="position-empty">Sua carteira ainda não tem posições. Registre sua primeira compra.</p>}
  </section>;

  return <section className="positions-view">
    <div className="position-toolbar"><div><h2 className="section-heading">Suas posições</h2><p className="muted">{portfolio.positions.length} ativos · {money(invested)} investidos</p></div><div className="position-filters"><label className="position-search"><Search size={16} /><input aria-label="Buscar nas posições" placeholder="Buscar ativo ou empresa" value={query} onChange={e => setQuery(e.target.value)} /></label><button className={`button-secondary position-filter ${onlyPositive ? 'filter-active' : ''}`} aria-pressed={onlyPositive} onClick={() => setOnlyPositive(v => !v)}><SlidersHorizontal size={15} />Em alta</button></div></div>
    {classes.map(assetClass => {
      const items = positions.filter(p => normalizeClass(p.assetClass) === assetClass);
      if (!items.length) return null;
      const total = items.reduce((sum, p) => sum + p.quantity * p.currentPrice, 0);
      const isCollapsed = collapsed.includes(assetClass);
      return <section className="panel position-group" key={assetClass}>
        <button className="position-group-toggle" onClick={() => setCollapsed(current => current.includes(assetClass) ? current.filter(c => c !== assetClass) : [...current, assetClass])} aria-expanded={!isCollapsed} aria-controls={`group-${classes.indexOf(assetClass)}`}>
          <span className="position-group-title"><ChevronDown size={17} className={isCollapsed ? 'is-collapsed' : ''} /><strong>{assetClass}</strong><span className="position-count">{items.length} {items.length === 1 ? 'ativo' : 'ativos'}</span></span><span className="position-group-value"><strong className="num">{money(total)}</strong><small>{percent(invested ? total / invested * 100 : 0)} da carteira</small></span>
        </button>
        {!isCollapsed && <div className="table-wrap" id={`group-${classes.indexOf(assetClass)}`}><table className="data-table positions-table full-positions-table"><thead><tr><th>Ativo / Empresa</th><th>Quantidade</th><th>Preço médio</th><th>Preço atual</th><th>No dia</th><th>Rentabilidade total</th><th>Saldo atual</th><th>% na carteira</th><th>Ações</th></tr></thead><tbody>{items.map(p => <tr key={p.ticker}><td>{renderAsset(p)}</td><td className="num">{number(p.quantity, 8)}</td><td className="num">{money(p.averagePrice)}</td><td className="num">{money(p.currentPrice)}</td><td className={`num ${p.dailyChange >= 0 ? 'positive' : 'negative'}`}>{percent(p.dailyChange, true)}</td><td>{renderReturn(p)}</td><td className="num position-balance">{money(p.quantity * p.currentPrice)}</td><td><Weight value={weight(p)} /></td><td><div className="position-actions"><button title={`Comprar ${p.ticker}`} aria-label={`Comprar ${p.ticker}`} onClick={() => onTrade(p.ticker, 'Compra')}><ArrowDownLeft size={16} /><span>Comprar</span></button><button title={`Vender ${p.ticker}`} aria-label={`Vender ${p.ticker}`} onClick={() => onTrade(p.ticker, 'Venda')}><ArrowUpRight size={16} /><span>Vender</span></button><button className="position-details-button" title={`Ver detalhes de ${p.ticker}`} aria-label={`Ver detalhes de ${p.ticker}`} onClick={() => onDetails(p)}><ChevronRight size={17} /></button></div></td></tr>)}</tbody></table></div>}
      </section>;
    })}
    {!positions.length && <div className="panel position-empty"><Search size={26} /><h3>Nenhum ativo encontrado</h3><p className="muted">Experimente outro código ou remova o filtro de rentabilidade.</p><button className="button-secondary" onClick={() => { setQuery(''); setOnlyPositive(false); }}>Limpar filtros</button></div>}
    <p className="position-footnote">Cotações e operações simuladas. Todos os valores, inclusive Stocks e Cripto, estão expressos em reais.</p>
  </section>;
}

export default PositionTable;

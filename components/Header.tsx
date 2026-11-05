'use client';
import { ChartNoAxesColumnIncreasing, ChevronDown, CircleHelp, Wallet, Plus, RefreshCw } from 'lucide-react';
import type { Portfolio } from '@/data/types';
import { money } from '@/lib/format';
import { getMetrics } from '@/lib/portfolio';

interface Props { portfolios:Portfolio[]; portfolio:Portfolio; onSelect:(id:string)=>void; onLaunch:()=>void; onAddCash?:()=>void; onHelp:()=>void; syncing:boolean; synced:boolean; onSync:()=>void }
export default function Header({portfolios,portfolio,onSelect,onLaunch,onAddCash,onHelp,syncing,synced,onSync}:Props){
 const metrics=getMetrics(portfolio);
 return <>
  <header className="topbar"><div className="topbar-inner">
   <a className="brand" href="/" aria-label="Folio início"><span className="brand-symbol"><ChartNoAxesColumnIncreasing size={24}/></span>folio<span className="brand-dot">.</span></a>
   <span className="topbar-divider"/>
   <div className="portfolio-select"><Wallet size={18}/><div><span className="select-eyebrow">MINHAS CARTEIRAS</span><select aria-label="Selecionar carteira" value={portfolio.id} onChange={e=>onSelect(e.target.value)}>{portfolios.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div><ChevronDown size={15}/></div>
   <div className="topbar-actions"><span className="demo-badge"><span/>Modo demonstração</span><button className="icon-button" aria-label="Ajuda sobre o Folio" onClick={onHelp}><CircleHelp size={20}/></button><span className="avatar" aria-label="Perfil de demonstração">HC</span></div>
  </div></header>
  <section className="portfolio-heading page-width"><div><div className="breadcrumb">Minhas carteiras <span>/</span><strong>{portfolio.name.split(' - ')[1]??portfolio.name}</strong></div><h1>Sua carteira, em perspectiva<span>.</span></h1><p>Mais clareza para investir. Mais tranquilidade para o futuro.</p></div><div className="heading-actions"><div className="cash-summary"><span>Patrimônio total <strong>{money(metrics.totalWealth)}</strong></span><span className="cash-line"><span className="status-dot"/>Saldo em caixa <b>{money(portfolio.cash)}</b>{onAddCash&&<button type="button" className="add-cash-chip" onClick={onAddCash} title="Adicionar saldo à carteira" aria-label="Adicionar saldo à carteira"><Plus size={11}/>Adicionar saldo</button>}</span></div><button className="button-primary new-launch" onClick={onLaunch}><Plus size={17}/>Novo lançamento</button></div></section>
  <div className="sync-row page-width"><div className="portfolio-label"><span className="portfolio-dot"/>{portfolio.name.split(' - ')[1]??portfolio.name}<span className="strategy-badge">{portfolio.positions.length} ativos</span></div><div className="sync-controls"><span className="status-dot"/><span>{syncing?'Atualizando cotações de mercado…':synced?'Cotações de mercado atualizadas agora':'Cotações atualizadas recentemente'}</span><button aria-label="Atualizar agora" onClick={onSync} disabled={syncing}><RefreshCw size={13} className={syncing?'spin':''}/><span>Atualizar agora</span></button></div></div>
 </>;
}

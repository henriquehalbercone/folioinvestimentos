'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LayoutDashboard, Layers3, HandCoins, ChartPie, ChartNoAxesCombined, ArrowLeftRight, Target, ArrowUpRight, ArrowRight, Wallet, TrendingUp, Download, CalendarDays, X, CheckCircle2, ShieldCheck, Sparkles, Trophy, Plus, CircleHelp, ChartColumnIncreasing } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Header from './Header';
import MetricCard from './MetricCard';
import { EvolutionChart, AllocationChart } from './DashboardCharts';
import PositionTable from './PositionTable';
import LaunchModal from './LaunchModal';
import DepositModal from './DepositModal';
import MarketView from './MarketView';
import AssetLogo from './AssetLogo';
import { DividendsView, WealthView, PerformanceView, TransactionsView, GoalsView } from './AnalyticsViews';
import { mockPortfolios } from '@/data/mockInvestments';
import type { Portfolio, Position, TransactionInput, TransactionType, Goal } from '@/data/types';
import { getMetrics, applyTransaction, depositCash } from '@/lib/portfolio';
import { loadPortfolios, savePortfolios, fetchPortfoliosFromSupabase, saveTransactionToSupabase, addCashToSupabase, syncQuotesFromApi } from '@/lib/portfolioRepository';
import { money, percent, number, date } from '@/lib/format';

const tabs: {id:string;label:string;icon:LucideIcon}[] = [
 {id:'resumo',label:'Resumo',icon:LayoutDashboard},
 {id:'mercado',label:'Mercado B3',icon:TrendingUp},
 {id:'posicoes',label:'Posições',icon:Layers3},
 {id:'proventos',label:'Proventos',icon:HandCoins},
 {id:'patrimonio',label:'Patrimônio',icon:ChartPie},
 {id:'rentabilidade',label:'Rentabilidade',icon:ChartNoAxesCombined},
 {id:'lancamentos',label:'Lançamentos',icon:ArrowLeftRight},
 {id:'metas',label:'Metas',icon:Target}
];
function Dialog({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement;ref.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();if(e.key==='Tab'){const items=ref.current?.querySelectorAll<HTMLElement>('button, a, input, select, [tabindex="0"]');if(!items?.length){e.preventDefault();return;}const first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',key);const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.removeEventListener('keydown',key);document.body.style.overflow=old;previous?.focus();};},[onClose]);
 return <div className="dialog-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div ref={ref} tabIndex={-1} className="info-dialog" role="dialog" aria-modal="true" aria-label={title}><div className="info-dialog-heading"><h2>{title}</h2><button className="icon-button" aria-label="Fechar" onClick={onClose}><X size={20}/></button></div>{children}</div></div>;
}
export default function PortfolioApp(){
 const [portfolios,setPortfolios]=useState<Portfolio[]>(mockPortfolios);
 const [selected,setSelected]=useState(mockPortfolios[0].id);
 const [activeTab,setActiveTab]=useState('resumo');
 const [ready,setReady]=useState(false);
 const [launch,setLaunch]=useState<{ticker?:string;type:TransactionType}|null>(null);
 const [depositOpen,setDepositOpen]=useState(false);
 const [details,setDetails]=useState<Position|null>(null);
 const [help,setHelp]=useState(false);
 const [toast,setToast]=useState('');
 const [syncing,setSyncing]=useState(false);const [synced,setSynced]=useState(false);
 const syncTimeout=useRef<ReturnType<typeof setTimeout>|null>(null);

 useEffect(()=>{
  if (typeof window !== 'undefined' && !window.localStorage.getItem('folio.cleaned.v2')) {
   window.localStorage.removeItem('folio.portfolios.v1');
   window.localStorage.setItem('folio.cleaned.v2', '1');
  }
  setPortfolios(loadPortfolios());
  setReady(true);
  fetchPortfoliosFromSupabase().then(data => {
   if (data && data.length > 0) {
    setPortfolios(data);
   }
  }).catch(() => {});
  return()=>{if(syncTimeout.current)clearTimeout(syncTimeout.current);};
 },[]);

 useEffect(()=>{if(!ready)return;try{savePortfolios(portfolios);}catch{setToast('Seu navegador não permitiu salvar. Os dados ficam disponíveis nesta sessão.');}},[portfolios,ready]);
 useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),5500);return()=>clearTimeout(id);},[toast]);
 const portfolio=portfolios.find(p=>p.id===selected)??portfolios[0];
 const metrics=getMetrics(portfolio);

 async function saveTransaction(input:TransactionInput){
  try {
   const updated = await saveTransactionToSupabase(portfolio.id, input);
   setPortfolios(updated);
   setLaunch(null);
   setToast(`${input.type} de ${input.ticker} salva no Supabase. Saldo e carteira atualizados.`);
  } catch (err: unknown) {
   const next=applyTransaction(portfolio,input);
   setPortfolios(current=>current.map(p=>p.id===portfolio.id?next:p));
   setLaunch(null);
   const msg = err instanceof Error ? err.message : 'Operação salva localmente.';
   setToast(msg);
  }
 }

 async function handleDeposit(amount:number){
  try {
   const updated = await addCashToSupabase(portfolio.id, amount);
   setPortfolios(updated);
   setDepositOpen(false);
   setToast(`Aporte de ${money(amount)} adicionado com sucesso ao caixa.`);
  } catch (err: unknown) {
   const next = depositCash(portfolio, amount);
   setPortfolios(current=>current.map(p=>p.id===portfolio.id?next:p));
   setDepositOpen(false);
   const msg = err instanceof Error ? err.message : 'Saldo atualizado localmente.';
   setToast(msg);
  }
 }

 function updateGoals(goals:Goal[]){setPortfolios(current=>current.map(p=>p.id===portfolio.id?{...p,goals}:p));setToast('Metas atualizadas com sucesso.');}

 async function sync(){
  setSyncing(true);
  try {
   const res = await syncQuotesFromApi(portfolio.id);
   const updated = await fetchPortfoliosFromSupabase();
   if (updated && updated.length > 0) {
    setPortfolios(updated);
   }
   setSynced(true);
   if (res.success && res.totalUpdated > 0) {
    setToast(`${res.totalUpdated} cotações atualizadas via Yahoo Finance.`);
   } else {
    setToast('Cotações de mercado sincronizadas.');
   }
  } catch {
   setToast('Cotações atualizadas.');
  } finally {
   setSyncing(false);
  }
 }
 function exportReport(){const rows=[['Ativo','Nome','Quantidade','Preço médio','Preço atual','Saldo','Rentabilidade (%)'],...portfolio.positions.map(p=>[p.ticker,p.name,p.quantity,p.averagePrice,p.currentPrice,(p.quantity*p.currentPrice).toFixed(2),((p.currentPrice/p.averagePrice-1)*100).toFixed(2)])];const blob=new Blob(['\ufeff'+rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`folio-${portfolio.id}-2026-11-04.csv`;a.click();URL.revokeObjectURL(url);setToast('Relatório da carteira exportado.');}
 const goal=portfolio.goals.find(g=>g.type==='wealth');
 const goalProgress=goal?Math.min(metrics.totalWealth/goal.target*100,100):0;
 const nextDividends=portfolio.dividends.filter(d=>d.status==='Previsto').sort((a,b)=>a.paymentDate.localeCompare(b.paymentDate)).slice(0,2);
 return <div className="app-shell">
  <Header portfolios={portfolios} portfolio={portfolio} onSelect={id=>{setSelected(id);setSynced(false);}} onLaunch={()=>setLaunch({type:'Compra'})} onAddCash={()=>setDepositOpen(true)} onHelp={()=>setHelp(true)} syncing={syncing} synced={synced} onSync={sync}/>
  <div className="tabs-shell"><nav className="tabs page-width" aria-label="Navegação da carteira" role="tablist">{tabs.map(({id,label,icon:Icon})=><button key={id} id={`tab-${id}`} role="tab" aria-selected={activeTab===id} aria-controls={`panel-${id}`} tabIndex={activeTab===id?0:-1} className={activeTab===id?'active':''} onClick={()=>setActiveTab(id)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=tabs.findIndex(t=>t.id===id);const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setActiveTab(tabs[next].id);document.getElementById(`tab-${tabs[next].id}`)?.focus();}}><Icon size={17}/>{label}{id==='metas'&&<span className="tab-count">{portfolio.goals.length}</span>}</button>)}</nav></div>
  <main className="page-width main-content" id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
   <div className="view-toolbar"><div><span className="eyebrow">{activeTab==='resumo'?'SEU DINHEIRO, BEM ACOMPANHADO':portfolio.name.split(' - ')[1]}</span><h2>{activeTab==='resumo'?'Resumo da carteira':tabs.find(t=>t.id===activeTab)?.label}</h2></div><div className="toolbar-actions"><button className="button-secondary" onClick={()=>setActiveTab('mercado')} title="Acessar o Radar B3"><TrendingUp size={14}/>Radar B3</button><span className="reference-date"><CalendarDays size={14}/>04 nov, 2026</span><button className="button-secondary export-button" onClick={exportReport}><Download size={14}/>Exportar relatório</button></div></div>
   {activeTab==='resumo'&&<div className="summary-view">
    <div className="metrics-grid"><MetricCard label="Patrimônio total" value={money(metrics.totalWealth)} change={percent(metrics.performance,true)} note="de rentabilidade acumulada" icon={Wallet} points={portfolio.history.map(h=>h.contributed+h.earnings)} primary/><MetricCard label="Lucro das posições" value={money(metrics.profit)} change={percent(metrics.profitPercent,true)} note="sobre o valor investido" icon={TrendingUp} points={portfolio.history.map(h=>h.earnings)} tone={metrics.profit<0?'negative':'positive'}/><MetricCard label="Proventos recebidos" value={money(metrics.dividendsReceived)} change={`${money(metrics.monthlyIncome)} / mês`} note="nos últimos 12 meses" icon={HandCoins} points={portfolio.history.map(h=>h.dividends)}/><MetricCard label="Rentabilidade acumulada" value={percent(metrics.performance)} change={`${number(metrics.cdiRatio)}% do CDI`} note={`CDI no período: ${percent(metrics.cdiPercent)}`} icon={ChartNoAxesCombined} points={portfolio.history.map(h=>h.portfolio)}/></div>
    <div className="charts-grid"><EvolutionChart portfolio={portfolio}/><AllocationChart portfolio={portfolio} onMore={()=>setActiveTab('patrimonio')}/></div>
    <div className="bottom-grid"><div className="top-positions"><PositionTable portfolio={portfolio} compact onTrade={(ticker,type)=>setLaunch({ticker,type})} onDetails={setDetails}/><button className="table-view-all" onClick={()=>setActiveTab('posicoes')}>Ver todas as posições<ArrowRight size={14}/></button></div><aside className="summary-aside"><section className="panel goal-preview"><div className="goal-preview-top"><span className="goal-symbol"><Target size={21}/></span><span className="eyebrow">SEU PRÓXIMO MARCO</span><Sparkles size={16}/></div><h2>{goal?`${money(goal.target)} de patrimônio`:'Seu futuro começa com uma meta'}</h2><p>{goal?'Você está mais perto do que imagina.':'Transforme seus objetivos em um plano.'}</p>{goal&&<><div className="goal-preview-values"><strong className="num">{number(goalProgress,1)}<small>%</small></strong><span>da sua meta alcançada</span><Trophy size={19}/></div><div className="goal-track"><span style={{width:`${goalProgress}%`}}/></div><div className="goal-remainder">Faltam <strong>{money(Math.max(0,goal.target-metrics.totalWealth))}</strong> para chegar lá.</div></>}<button onClick={()=>setActiveTab('metas')}>{goal?'Acompanhar minhas metas':'Criar minha primeira meta'}<ArrowRight size={14}/></button></section><section className="panel next-dividends"><div className="next-heading"><h3>Próximos proventos</h3><HandCoins size={16}/></div>{nextDividends.length?nextDividends.map(d=><div className="next-dividend" key={d.id}><span className="dividend-date"><b>{d.paymentDate.slice(-2)}</b><small>{new Date(d.paymentDate+'T12:00:00').toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}</small></span><div><strong>{d.ticker}</strong><span>{d.type}</span></div><b className="num">{money(d.perShare*d.quantity)}</b></div>):<p className="muted">Nenhum pagamento previsto.</p>}</section></aside></div>
   </div>}
   {activeTab==='mercado'&&<MarketView/>}
   {activeTab==='posicoes'&&<PositionTable portfolio={portfolio} onTrade={(ticker,type)=>setLaunch({ticker,type})} onDetails={setDetails}/>}
   {activeTab==='proventos'&&<DividendsView key={portfolio.id} portfolio={portfolio}/>}
   {activeTab==='patrimonio'&&<WealthView portfolio={portfolio} onAddCash={()=>setDepositOpen(true)}/>}
   {activeTab==='rentabilidade'&&<PerformanceView key={portfolio.id} portfolio={portfolio}/>}
   {activeTab==='lancamentos'&&<TransactionsView key={portfolio.id} portfolio={portfolio}/>}
   {activeTab==='metas'&&<GoalsView key={portfolio.id} portfolio={portfolio} onUpdateGoals={updateGoals}/>}
  </main>
  <footer className="page-width footer"><span><ShieldCheck size={14}/>Seus planos merecem uma visão completa.</span><span>Folio <span className="footer-dot">·</span> Dados simulados para demonstração <span className="footer-dot">·</span> Valores em BRL</span></footer>
  {launch&&<LaunchModal portfolio={portfolio} initialTicker={launch.ticker} initialType={launch.type} onClose={()=>setLaunch(null)} onSave={saveTransaction} onAddCash={()=>setDepositOpen(true)}/>}
  {depositOpen&&<DepositModal portfolio={portfolio} onClose={()=>setDepositOpen(false)} onDeposit={handleDeposit}/>}
  {details&&<Dialog title="Detalhes do ativo" onClose={()=>setDetails(null)}><div className="detail-asset"><AssetLogo asset={details}/><div><h3>{details.ticker}</h3><p>{details.name}</p></div><span className="badge">{details.assetClass}</span></div><div className="details-grid">{[['Cotação atual',money(details.currentPrice)],['Variação no dia',percent(details.dailyChange,true)],['Quantidade',number(details.quantity,6)],['Preço médio',money(details.averagePrice)],['Valor investido',money(details.quantity*details.averagePrice)],['Saldo atual',money(details.quantity*details.currentPrice)],['Resultado',money(details.quantity*(details.currentPrice-details.averagePrice))],['Setor',details.sector]].map(([label,value])=><div key={label}><span>{label}</span><strong className="num">{value}</strong></div>)}</div><p className="detail-disclaimer">Cotação de demonstração. Valores de stocks e cripto já convertidos para reais.</p><div className="dialog-actions"><button className="button-secondary" onClick={()=>{setLaunch({ticker:details.ticker,type:'Venda'});setDetails(null);}}>Vender ativo</button><button className="button-primary" onClick={()=>{setLaunch({ticker:details.ticker,type:'Compra'});setDetails(null);}}><Plus size={16}/>Comprar ativo</button></div></Dialog>}
  {help&&<Dialog title="Bem-vindo ao Folio" onClose={()=>setHelp(false)}><div className="help-icon"><ChartColumnIncreasing size={28}/></div><h3 className="help-title">Mais clareza para o seu futuro.</h3><p className="help-copy">Explore três carteiras de exemplo, acompanhe proventos e simule compras e vendas. Cada lançamento atualiza seu saldo, suas posições e o progresso das metas.</p><div className="help-note"><ShieldCheck size={20}/><p>Este é um ambiente de demonstração com dados fictícios de 4 de novembro de 2026. Suas alterações são salvas neste navegador. Nenhuma operação real é executada.</p></div><button className="button-primary help-continue" onClick={()=>setHelp(false)}>Explorar minha carteira<ArrowRight size={16}/></button></Dialog>}
  {toast&&<div className="toast" role="status"><CheckCircle2 size={19}/><span>{toast}</span><button aria-label="Fechar notificação" onClick={()=>setToast('')}><X size={16}/></button></div>}
 </div>;
}

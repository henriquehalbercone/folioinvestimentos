'use client';

import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Download, Goal as GoalIcon, Info, Landmark, Pencil, Plus, Search, Sparkles, Target, TrendingUp, Wallet, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Goal, Portfolio, Transaction } from '@/data/types';
import { REFERENCE_DATE } from '@/data/mockInvestments';
import { getAllocation, getMetrics } from '@/lib/portfolio';
import { date, money, number, percent } from '@/lib/format';
import './analytics.css';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const CHART_STYLE = { border: '1px solid #e8ecf2', borderRadius: 10, boxShadow: '0 4px 18px #1822380a', fontSize: 12 };
const AXIS = { fontSize: 11, fill: '#8b96a8' };
const perShareMoney = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(value);

function Stat({ label, value, detail, icon, positive = false }: { label: string; value: string; detail: string; icon: ReactNode; positive?: boolean }) {
  return <div className="panel av-stat"><div className="av-stat-label"><span>{label}</span><span className="av-icon-box">{icon}</span></div><strong className={`num ${positive ? 'positive' : ''}`}>{value}</strong><small>{detail}</small></div>;
}

function Empty({ text }: { text: string }) { return <div className="av-empty"><Search size={24} /><strong>Nenhum resultado por aqui</strong><span>{text}</span></div>; }

function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (page: number) => void }) {
  return <div className="av-pagination"><span>{total} {total === 1 ? 'registro' : 'registros'}<span className="av-pagination-extra"> · Página {page} de {Math.max(1, pages)}</span></span><div><button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></button><span>{page} / {Math.max(1, pages)}</span><button type="button" aria-label="Próxima página" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></button></div></div>;
}

function exportCsv(filename: string, rows: (string | number)[][]) {
  const text = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\r\n');
  const blob = new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DividendChart({ portfolio, year = 2026 }: { portfolio: Portfolio; year?: number }) {
  const data = MONTHS.map((month, index) => {
    const rows = portfolio.dividends.filter(dividend => dividend.paymentDate.startsWith(`${year}-${String(index + 1).padStart(2, '0')}`));
    return { month, Recebidos: rows.filter(row => row.status === 'Recebido').reduce((sum, row) => sum + row.quantity * row.perShare, 0), Previstos: rows.filter(row => row.status === 'Previsto').reduce((sum, row) => sum + row.quantity * row.perShare, 0) };
  });
  return <div className="av-chart" role="img" aria-label={`Gráfico de proventos recebidos e previstos em ${year}`}><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 15, right: 8, left: 0, bottom: 0 }} barSize={28}><CartesianGrid vertical={false} stroke="#edf0f5" strokeDasharray="4 4" /><XAxis dataKey="month" tick={AXIS} tickLine={false} axisLine={false} dy={8} /><YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={value => `R$ ${number(value)}`} width={72} /><Tooltip contentStyle={CHART_STYLE} cursor={{ fill: '#f6f5fd' }} formatter={(value, name) => [money(Number(value)), name]} /><Bar dataKey="Recebidos" stackId="income" fill="#6c63e6" radius={[4, 4, 0, 0]} /><Bar dataKey="Previstos" stackId="income" fill="#c8c3f5" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}

export function DividendsView({ portfolio }: { portfolio: Portfolio }) {
  const [year, setYear] = useState(2026);
  const [page, setPage] = useState(1);
  const allRows = useMemo(() => portfolio.dividends.filter(row => row.paymentDate.startsWith(String(year))).sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)), [portfolio.dividends, year]);
  const received = allRows.filter(row => row.status === 'Recebido').reduce((sum, row) => sum + row.quantity * row.perShare, 0);
  const elapsedMonths = year < 2026 ? 12 : 10;
  const nextMonth = portfolio.dividends.filter(row => row.status === 'Previsto' && row.paymentDate.startsWith('2026-12')).reduce((sum, row) => sum + row.quantity * row.perShare, 0);
  const pages = Math.ceil(allRows.length / 6); const currentPage = Math.min(page, Math.max(1, pages));
  const years = [...new Set([2026, ...portfolio.dividends.map(row => Number(row.paymentDate.slice(0, 4)))])].sort((a, b) => b - a);
  return <div className="av-view">
    <div className="av-three-grid"><Stat label={`Proventos recebidos em ${year}`} value={money(received)} detail="Dividendos, JCP e rendimentos creditados" icon={<Wallet size={18} />} positive /><Stat label="Média mensal recebida" value={money(received / elapsedMonths)} detail={`Média dos ${elapsedMonths} meses completos do ano`} icon={<CalendarDays size={18} />} /><Stat label="Previsão para dezembro" value={money(nextMonth)} detail="Pagamentos previstos · valores simulados" icon={<TrendingUp size={18} />} /></div>
    <section className="panel av-chart-panel"><div className="av-section-top"><div><h2>Proventos mês a mês</h2><p>Acompanhe a renda gerada pelos seus investimentos.</p></div><label className="av-select-label"><CalendarDays size={14} /><select aria-label="Ano dos proventos" value={year} onChange={event => { setYear(Number(event.target.value)); setPage(1); }}>{years.map(value => <option key={value}>{value}</option>)}</select></label></div><div className="av-legend"><span><i style={{ background: '#6c63e6' }} />Recebidos</span><span><i style={{ background: '#c8c3f5' }} />Previstos</span></div><DividendChart portfolio={portfolio} year={year} /></section>
    <section className="panel av-table-panel"><div className="av-section-top"><div><h2>Histórico de proventos</h2><p>Todos os detalhes de cada pagamento.</p></div><button className="button-secondary" onClick={() => exportCsv(`folio-proventos-${year}.csv`, [['Ativo', 'Tipo', 'Data Com', 'Pagamento', 'Valor por cota', 'Total', 'Status'], ...allRows.map(row => [row.ticker, row.type, row.exDate, row.paymentDate, row.perShare, row.quantity * row.perShare, row.status])])}><Download size={15} />Exportar</button></div>
      {allRows.length ? <div className="table-wrap"><table className="data-table av-data-table"><thead><tr><th>Ativo</th><th>Tipo</th><th>Data Com</th><th>Pagamento</th><th className="av-right">Valor por cota</th><th className="av-right">Valor total</th><th>Status</th></tr></thead><tbody>{allRows.slice((currentPage - 1) * 6, currentPage * 6).map(row => <tr key={row.id}><td><b>{row.ticker}</b></td><td><span className="av-type">{row.type}</span></td><td className="muted">{date(row.exDate)}</td><td>{date(row.paymentDate)}</td><td className="num av-right">{perShareMoney(row.perShare)}</td><td className="num av-right positive">{money(row.quantity * row.perShare)}</td><td><span className={`av-status ${row.status === 'Recebido' ? 'av-status-green' : ''}`}>{row.status === 'Recebido' && <Check size={11} />}{row.status}</span></td></tr>)}</tbody></table></div> : <Empty text="Não há pagamentos neste ano. Selecione outro período." />}
      <Pagination total={allRows.length} page={currentPage} pages={pages} onPage={setPage} />
    </section>
  </div>;
}

function AllocationPanel({ portfolio, by, title, subtitle }: { portfolio: Portfolio; by: 'class' | 'sector'; title: string; subtitle: string }) {
  const allocation = getAllocation(portfolio, by);
  const total = allocation.reduce((sum, row) => sum + row.value, 0);
  return <section className="panel av-allocation-panel"><div className="av-section-top"><div><h2>{title}</h2><p>{subtitle}</p></div></div><div className="av-donut-layout"><div className="av-donut" role="img" aria-label={`${title}: ${allocation.map(row => `${row.name} ${percent(row.percent)}`).join(', ')}`}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={allocation} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={70} outerRadius={96} paddingAngle={3} stroke="none">{allocation.map(row => <Cell key={row.name} fill={row.color} />)}</Pie><Tooltip formatter={value => money(Number(value))} contentStyle={CHART_STYLE} /></PieChart></ResponsiveContainer><div className="av-donut-label"><span>Total investido</span><strong className="num">{money(total)}</strong></div></div><div className="av-allocation-legend">{allocation.map(row => <div key={row.name}><span><i style={{ background: row.color }} />{row.name}</span><strong className="num">{percent(row.percent)}</strong></div>)}</div></div></section>;
}

export function WealthView({ portfolio, onAddCash }: { portfolio: Portfolio; onAddCash?: () => void }) {
  const metrics = getMetrics(portfolio);
  const positions = [...portfolio.positions].sort((a, b) => b.quantity * b.currentPrice - a.quantity * a.currentPrice);
  const biggest = positions[0]; const maxWeight = biggest ? biggest.quantity * biggest.currentPrice / (metrics.invested || 1) * 100 : 0;
  return <div className="av-view"><div className="av-two-grid"><AllocationPanel portfolio={portfolio} by="class" title="Distribuição por classe" subtitle="Um olhar sobre a composição do seu patrimônio." /><AllocationPanel portfolio={portfolio} by="sector" title="Distribuição por setor" subtitle="Diversificação entre setores da economia." /></div>
    <section className="panel av-concentration"><div className="av-section-top"><div><h2>Concentração por ativo</h2><p>Peso de cada posição sobre o total investido, sem o saldo em caixa.</p></div><span className="av-neutral-pill">{positions.length} ativos</span></div><div className={`av-insight ${maxWeight > 25 ? 'av-insight-warning' : ''}`}><Info size={18} /><span>{maxWeight > 25 ? `${biggest.ticker} representa ${percent(maxWeight)} das posições. Uma concentração acima de 25% merece atenção.` : 'Sua maior posição está abaixo de 25%. Acompanhe também a distribuição entre classes e setores.'}</span></div><div className="av-concentration-list">{positions.map((position, index) => { const value = position.quantity * position.currentPrice; const weight = value / (metrics.invested || 1) * 100; return <div className="av-concentration-row" key={position.ticker}><span className="av-rank">{String(index + 1).padStart(2, '0')}</span><div className="av-asset-name"><strong>{position.ticker}</strong><span>{position.name}</span></div><div className="av-weight-track"><div style={{ width: `${weight}%`, background: position.color }} /></div><span className="num av-weight">{percent(weight)}</span><strong className="num">{money(value)}</strong></div>; })}</div><div className="av-cash-note"><Wallet size={15} />Saldo em caixa: <strong className="num">{money(portfolio.cash)}</strong><span>Disponível para novos investimentos</span>{onAddCash && <button type="button" className="add-cash-chip" onClick={onAddCash}>+ Adicionar saldo</button>}</div></section>
  </div>;
}

type PerformancePeriod = '1 Mês' | '6 Meses' | '1 Ano' | 'Desde o início';
const PERIODS: PerformancePeriod[] = ['1 Mês', '6 Meses', '1 Ano', 'Desde o início'];

function performancePoints(portfolio: Portfolio, period: PerformancePeriod) {
  const earliest = portfolio.history[0];
  if (!earliest) return [];
  // Fixtures contain month-end cumulative returns, so the first month also needs
  // its preceding zero-return endpoint to represent a full monthly interval.
  const priorMonthEnd = new Date(`${earliest.date.slice(0, 7)}-01T00:00:00Z`);
  priorMonthEnd.setUTCDate(0);
  const baseline = {
    ...earliest,
    date: priorMonthEnd.toISOString().slice(0, 10),
    month: priorMonthEnd.toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', ''),
    portfolio: 0, cdi: 0, ibovespa: 0, earnings: 0, dividends: 0,
  };
  const history = earliest.portfolio === 0 && earliest.cdi === 0 && earliest.ibovespa === 0 ? portfolio.history : [baseline, ...portfolio.history];
  const count = period === '1 Mês' ? 2 : period === '6 Meses' ? 7 : period === '1 Ano' ? 13 : history.length;
  return history.slice(-count);
}

export function PerformanceChart({ portfolio, period = '1 Ano' }: { portfolio: Portfolio; period?: PerformancePeriod }) {
  const points = performancePoints(portfolio, period);
  const baseline = points[0];
  const data = points.map(point => ({ month: `${point.month}/${point.date.slice(2, 4)}`, Carteira: ((1 + point.portfolio / 100) / (1 + (baseline?.portfolio ?? 0) / 100) - 1) * 100, CDI: ((1 + point.cdi / 100) / (1 + (baseline?.cdi ?? 0) / 100) - 1) * 100, Ibovespa: ((1 + point.ibovespa / 100) / (1 + (baseline?.ibovespa ?? 0) / 100) - 1) * 100 }));
  return <div className="av-performance-chart" role="img" aria-label={`Rentabilidade comparativa da carteira, CDI e Ibovespa no período de ${period}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 16, right: 20, bottom: 5, left: 0 }}><CartesianGrid vertical={false} stroke="#edf0f5" strokeDasharray="4 4" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={AXIS} dy={10} /><YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={value => `${number(value, 1)}%`} width={50} /><Tooltip contentStyle={CHART_STYLE} formatter={(value, name) => [percent(Number(value)), name]} /><Line name="Carteira" type="monotone" dataKey="Carteira" stroke="#635bdb" strokeWidth={3} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 3 }} /><Line name="CDI" type="monotone" dataKey="CDI" stroke="#32a995" strokeWidth={2} dot={false} strokeDasharray="5 4" /><Line name="Ibovespa" type="monotone" dataKey="Ibovespa" stroke="#e8ac5b" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>;
}

export function PerformanceView({ portfolio }: { portfolio: Portfolio }) {
  const [period, setPeriod] = useState<PerformancePeriod>('1 Ano');
  const points = performancePoints(portfolio, period); const first = points[0]; const last = points.at(-1);
  const calculate = (field: 'portfolio' | 'cdi' | 'ibovespa') => last ? ((1 + last[field] / 100) / (1 + (first?.[field] ?? 0) / 100) - 1) * 100 : 0;
  const result = calculate('portfolio'); const cdi = calculate('cdi'); const ibovespa = calculate('ibovespa');
  const monthly = portfolio.history.map((point, index) => ({ year: point.date.slice(0, 4), month: Number(point.date.slice(5, 7)) - 1, value: ((1 + point.portfolio / 100) / (1 + (portfolio.history[index - 1]?.portfolio ?? 0) / 100) - 1) * 100 }));
  const years = [...new Set(monthly.map(row => row.year))].sort().reverse();
  return <div className="av-view"><section className="panel av-performance-panel"><div className="av-section-top"><div><h2>Seu dinheiro está trabalhando</h2><p>Compare a evolução da carteira com os principais indicadores.</p></div><div className="av-period-switch" aria-label="Período de rentabilidade">{PERIODS.map(value => <button type="button" key={value} className={period === value ? 'active' : ''} aria-pressed={period === value} onClick={() => setPeriod(value)}>{value}</button>)}</div></div><div className="av-return-stats"><div><span><i style={{ background: '#635bdb' }} />Sua carteira</span><strong className={`num ${result >= 0 ? 'positive' : 'negative'}`}>{percent(result, true)}</strong></div><div><span><i style={{ background: '#32a995' }} />CDI</span><strong className="num">{percent(cdi, true)}</strong></div><div><span><i style={{ background: '#e8ac5b' }} />Ibovespa</span><strong className="num">{percent(ibovespa, true)}</strong></div><div className="av-benchmark-pill"><TrendingUp size={16} /><span>{cdi > 0 ? `${number(result / cdi * 100, 0)}% do CDI` : 'Comparativo do período'}</span></div></div><PerformanceChart portfolio={portfolio} period={period} /><div className="av-chart-footnote"><Info size={13} />Retornos simulados, com base mensal. Os indicadores são normalizados para o início do período selecionado.</div></section>
    <section className="panel av-table-panel"><div className="av-section-top"><div><h2>Rentabilidade mês a mês</h2><p>O histórico da sua jornada, em detalhes.</p></div><span className="av-neutral-pill">Retorno percentual</span></div><div className="table-wrap"><table className="data-table av-returns-table"><thead><tr><th>Ano</th>{MONTHS.map(month => <th key={month}>{month}</th>)}<th>No ano</th></tr></thead><tbody>{years.map(year => { const rows = monthly.filter(row => row.year === year); const cumulative = (rows.reduce((total, row) => total * (1 + row.value / 100), 1) - 1) * 100; return <tr key={year}><td><strong>{year}</strong></td>{MONTHS.map((_, index) => { const row = rows.find(item => item.month === index); return <td key={index}>{row ? <span className={`av-return-cell num ${row.value >= 0 ? 'is-positive' : 'is-negative'}`}>{percent(row.value)}</span> : <span className="muted">—</span>}</td>; })}<td><strong className={`num ${cumulative >= 0 ? 'positive' : 'negative'}`}>{percent(cumulative, true)}</strong></td></tr>; })}</tbody></table></div><div className="av-chart-footnote">O acumulado anual é composto pelos retornos mensais disponíveis. Meses sem histórico aparecem com um traço.</div></section>
  </div>;
}

export function TransactionsView({ portfolio }: { portfolio: Portfolio }) {
  const [query, setQuery] = useState(''); const [type, setType] = useState('Todas'); const [page, setPage] = useState(1);
  const rows = portfolio.transactions.filter(row => row.ticker.toLowerCase().includes(query.trim().toLowerCase()) && (type === 'Todas' || row.type === type)).sort((a, b) => b.date.localeCompare(a.date));
  const pages = Math.ceil(rows.length / 8); const currentPage = Math.min(page, Math.max(1, pages));
  const gross = (row: Transaction) => row.quantity * row.unitPrice;
  const buys = rows.filter(row => row.type === 'Compra').reduce((sum, row) => sum + gross(row) + row.fees, 0);
  const sells = rows.filter(row => row.type === 'Venda').reduce((sum, row) => sum + gross(row) - row.fees, 0);
  return <div className="av-view"><div className="av-three-grid"><Stat label="Total em compras" value={money(buys)} detail="Operações filtradas · taxas incluídas" icon={<ArrowDownLeft size={18} />} /><Stat label="Total em vendas" value={money(sells)} detail="Operações filtradas · líquido de taxas" icon={<ArrowUpRight size={18} />} /><Stat label="Operações registradas" value={number(rows.length)} detail="Histórico de movimentações da carteira" icon={<Landmark size={18} />} /></div><section className="panel av-table-panel"><div className="av-section-top"><div><h2>Histórico de lançamentos</h2><p>Cada movimento, organizado em um só lugar.</p></div><button className="button-secondary" onClick={() => exportCsv('folio-lancamentos.csv', [['Tipo', 'Data', 'Ativo', 'Quantidade', 'Preço unitário', 'Valor total', 'Taxas'], ...rows.map(row => [row.type, row.date, row.ticker, row.quantity, row.unitPrice, gross(row), row.fees])])}><Download size={15} />Exportar extrato</button></div><div className="av-table-toolbar"><label className="av-search"><Search size={17} /><input aria-label="Buscar lançamento por ativo" placeholder="Buscar por ativo, ex.: BBAS3" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />{query && <button aria-label="Limpar busca" onClick={() => setQuery('')}><X size={14} /></button>}</label><select className="av-select" aria-label="Filtrar tipo de operação" value={type} onChange={event => { setType(event.target.value); setPage(1); }}><option value="Todas">Todas as operações</option><option value="Compra">Compras</option><option value="Venda">Vendas</option></select></div>
      {rows.length ? <div className="table-wrap"><table className="data-table av-data-table"><thead><tr><th>Operação</th><th>Data</th><th>Ativo</th><th className="av-right">Quantidade</th><th className="av-right">Preço unitário</th><th className="av-right">Valor total</th><th className="av-right">Taxas</th></tr></thead><tbody>{rows.slice((currentPage - 1) * 8, currentPage * 8).map(row => <tr key={row.id}><td><span className={`av-operation ${row.type === 'Compra' ? 'is-buy' : 'is-sell'}`}>{row.type === 'Compra' ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}{row.type}</span></td><td className="muted">{date(row.date)}</td><td><strong>{row.ticker}</strong></td><td className="num av-right">{number(row.quantity, 8)}</td><td className="num av-right">{money(row.unitPrice)}</td><td className="num av-right"><strong>{money(gross(row))}</strong></td><td className="num av-right muted">{money(row.fees)}</td></tr>)}</tbody></table></div> : <Empty text="Tente outro código de ativo ou altere o filtro de operação." />}
      <Pagination total={rows.length} page={currentPage} pages={pages} onPage={setPage} /></section></div>;
}

export function GoalsView({ portfolio, onUpdateGoals }: { portfolio: Portfolio; onUpdateGoals: (goals: Goal[]) => void }) {
  const [editing, setEditing] = useState<Goal | null>(null); const [formOpen, setFormOpen] = useState(false); const [error, setError] = useState('');
  const metrics = getMetrics(portfolio);
  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const target = Number(data.get('target')); const monthlyContribution = Number(data.get('monthlyContribution'));
    const title = String(data.get('title') ?? '').trim(); const deadline = String(data.get('deadline'));
    if (!title || !Number.isFinite(target) || target <= 0 || !Number.isFinite(monthlyContribution) || monthlyContribution < 0 || deadline < REFERENCE_DATE) { setError('Preencha um nome, um valor positivo e uma data futura para sua meta.'); return; }
    const goal: Goal = { id: editing?.id ?? `goal-${Date.now()}`, title, target, monthlyContribution, type: data.get('type') === 'income' ? 'income' : 'wealth', deadline };
    onUpdateGoals(editing ? portfolio.goals.map(item => item.id === editing.id ? goal : item) : [...portfolio.goals, goal]);
    setFormOpen(false); setEditing(null); setError('');
  }
  return <div className="av-view"><div className="av-goals-heading"><div><h2>Grandes planos. Um passo de cada vez.</h2><p>Transforme seus objetivos em conquistas mensuráveis.</p></div><button className="button-secondary" onClick={() => { setEditing(null); setFormOpen(true); setError(''); }}><Plus size={16} />Nova meta</button></div>
    {formOpen && <section className="panel av-goal-form"><div className="av-section-top"><h2>{editing ? 'Editar meta' : 'Uma nova conquista começa aqui'}</h2><button className="av-close" aria-label="Fechar formulário de meta" onClick={() => setFormOpen(false)}><X size={18} /></button></div><form onSubmit={saveGoal} key={editing?.id ?? 'new'}><label>Nome da meta<input required name="title" maxLength={80} defaultValue={editing?.title} placeholder="Ex.: Meu primeiro R$ 100 mil" /></label><div className="av-form-grid"><label>Objetivo<select name="type" defaultValue={editing?.type ?? 'wealth'}><option value="wealth">Patrimônio total</option><option value="income">Renda passiva mensal</option></select></label><label>Valor desejado (R$)<input required type="number" min="1" step="0.01" name="target" defaultValue={editing?.target ?? 100000} /></label><label>Prazo desejado<input required type="date" name="deadline" min={REFERENCE_DATE} defaultValue={editing?.deadline ?? '2027-12-31'} /></label><label>Aporte mensal planejado (R$)<input required type="number" min="0" step="0.01" name="monthlyContribution" defaultValue={editing?.monthlyContribution ?? 1000} /></label></div>{error && <p className="negative" role="alert">{error}</p>}<div className="av-form-actions"><button type="button" className="button-secondary" onClick={() => setFormOpen(false)}>Cancelar</button><button className="button-primary" type="submit"><Check size={16} />Salvar meta</button></div></form></section>}
    <div className="av-two-grid">{portfolio.goals.map(goal => { const current = goal.type === 'wealth' ? metrics.totalWealth : metrics.monthlyIncome; const progress = Math.min(100, current / goal.target * 100); const remaining = Math.max(0, goal.target - current); const months = goal.monthlyContribution > 0 ? Math.ceil(remaining / goal.monthlyContribution) : 0; return <section className="panel av-goal-card" key={goal.id}><div className="av-goal-card-top"><div className={`av-goal-icon ${goal.type === 'income' ? 'is-green' : ''}`}>{goal.type === 'wealth' ? <Target size={24} /> : <Wallet size={24} />}</div><button className="av-edit" aria-label={`Editar ${goal.title}`} onClick={() => { setEditing(goal); setFormOpen(true); setError(''); }}><Pencil size={15} /></button></div><span className="av-goal-kind">{goal.type === 'wealth' ? 'CONSTRUIR PATRIMÔNIO' : 'VIVER DE RENDA'}</span><h3>{goal.title}</h3><div className="av-goal-value"><strong className="num">{money(current)}</strong><span>de {money(goal.target)}{goal.type === 'income' ? ' / mês' : ''}</span></div><div className="av-goal-progress-label"><span>{progress >= 100 ? 'Meta conquistada!' : 'Seu progresso'}</span><strong className="num">{number(progress, 1)}%</strong></div><div className={`av-goal-progress ${goal.type === 'income' ? 'is-green' : ''}`} role="progressbar" aria-label={goal.title} aria-valuenow={Number(progress.toFixed(1))} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div><div className="av-goal-remaining"><span>Falta para chegar lá</span><strong className="num">{money(remaining)}{goal.type === 'income' ? '/mês' : ''}</strong></div><div className="av-goal-footer"><CalendarDays size={15} /><span>Prazo: {date(goal.deadline)}</span></div><div className="av-goal-projection"><Sparkles size={15} /><p>{remaining === 0 ? 'Você chegou lá! Que tal definir seu próximo objetivo?' : goal.type === 'wealth' && months > 0 ? `Com aportes de ${money(goal.monthlyContribution)}/mês, faltam cerca de ${months} meses, sem considerar rendimentos.` : goal.type === 'income' ? 'Acompanhe a média dos últimos 12 meses de proventos para medir sua evolução.' : 'Defina um aporte mensal para estimar o prazo da sua conquista.'}</p></div></section>; })}</div>
    {!portfolio.goals.length && <section className="panel av-empty"><GoalIcon size={28} /><strong>Qual é o seu próximo objetivo?</strong><span>Crie sua primeira meta para acompanhar o progresso.</span></section>}
    <div className="av-goal-tip"><div className="av-icon-box"><Info size={20} /></div><div><strong>Consistência constrói o futuro.</strong><p>Revise suas metas e mantenha seus aportes em dia. Pequenos passos fazem a diferença ao longo do tempo.</p></div></div>
  </div>;
}

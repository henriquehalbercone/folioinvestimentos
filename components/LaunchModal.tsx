'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, CircleAlert, Wallet, X } from 'lucide-react';
import type { Portfolio, TransactionInput, TransactionType } from '@/data/types';
import { assetCatalog, REFERENCE_DATE } from '@/data/mockInvestments';
import { money, number } from '@/lib/format';
import { AssetLogo } from './AssetLogo';
import './trading.css';

interface LaunchModalProps {
  portfolio: Portfolio;
  initialTicker?: string;
  initialType?: TransactionType;
  onClose: () => void;
  onSave: (input: TransactionInput) => void;
  onAddCash?: () => void;
}

export function LaunchModal({ portfolio, initialTicker = '', initialType = 'Compra', onClose, onSave, onAddCash }: LaunchModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [ticker, setTicker] = useState(initialTicker);
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState(() => String(assetCatalog.find(a => a.ticker === initialTicker)?.currentPrice || ''));
  const [fees, setFees] = useState('0');
  const [operationDate, setOperationDate] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    return today > REFERENCE_DATE ? today : REFERENCE_DATE;
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const tickerRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  const id = useId();
  const asset = assetCatalog.find(a => a.ticker === ticker.toUpperCase().trim());
  const position = portfolio.positions.find(p => p.ticker === ticker.toUpperCase().trim());
  const numericQuantity = Number(quantity) || 0;
  const numericPrice = Number(unitPrice) || 0;
  const numericFees = Number(fees) || 0;
  const subtotal = numericQuantity * numericPrice;
  const total = type === 'Compra' ? subtotal + numericFees : subtotal - numericFees;

  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    tickerRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]') || []);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => { document.removeEventListener('keydown', handleKey); document.body.style.overflow = previousOverflow; previousFocus?.focus(); };
  }, []);

  const updateTicker = (value: string) => {
    setTicker(value.toUpperCase());
    setError('');
    const selected = assetCatalog.find(a => a.ticker === value.toUpperCase().trim());
    if (selected) setUnitPrice(String(selected.currentPrice));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const cleanTicker = ticker.toUpperCase().trim();
    if (!cleanTicker) { setError('Informe o código do ativo.'); tickerRef.current?.focus(); return; }
    if (!Number.isFinite(Number(quantity)) || numericQuantity <= 0 || !Number.isFinite(Number(unitPrice)) || numericPrice <= 0) { setError('Informe uma quantidade e um preço maiores que zero.'); return; }
    const isFractional = !asset || ['Cripto', 'Criptomoedas', 'Stocks', 'Tesouro Direto', 'Renda Fixa'].includes(asset.assetClass);
    if (!isFractional && !Number.isInteger(numericQuantity)) { setError('A quantidade deste ativo deve ser um número inteiro.'); return; }
    if (!Number.isFinite(Number(fees)) || numericFees < 0) { setError('As taxas devem ser um valor igual ou maior que zero.'); return; }
    const today = new Date().toISOString().slice(0, 10);
    const maxDate = today > REFERENCE_DATE ? today : REFERENCE_DATE;
    if (!operationDate || operationDate > maxDate) { setError(`Informe uma data válida até ${maxDate}.`); return; }
    if (type === 'Compra' && portfolio.cash > 0 && total > portfolio.cash + 0.000001) { setError(`Saldo insuficiente. Você tem ${money(portfolio.cash)} disponíveis.`); return; }
    if (type === 'Venda' && numericQuantity > (position?.quantity || 0)) { setError(`Quantidade indisponível. Sua posição atual é de ${number(position?.quantity || 0, 8)} unidades.`); return; }
    if (type === 'Venda' && numericFees > subtotal) { setError('As taxas não podem superar o valor da venda.'); return; }
    try {
      setSaving(true);
      onSave({ type, ticker: cleanTicker, date: operationDate, quantity: numericQuantity, unitPrice: numericPrice, fees: numericFees });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar. Confira os dados e tente novamente.');
      setSaving(false);
    }
  };

  return <div className="launch-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="launch-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} ref={dialogRef}>
      <header className="launch-heading"><span className="launch-icon"><ArrowDownLeft size={23} /></span><button type="button" className="launch-close" aria-label="Fechar novo lançamento" onClick={onClose}><X size={20} /></button><h2 id={`${id}-title`}>Novo lançamento</h2><p id={`${id}-description`}>Cada investimento é um passo para o seu futuro.</p></header>
      <form onSubmit={submit}>
        <div className="launch-type-toggle" role="group" aria-label="Tipo de operação"><button type="button" aria-pressed={type === 'Compra'} className={type === 'Compra' ? 'is-selected' : ''} onClick={() => { setType('Compra'); setError(''); }}><ArrowDownLeft size={17} />Compra</button><button type="button" aria-pressed={type === 'Venda'} className={type === 'Venda' ? 'is-selected' : ''} onClick={() => { setType('Venda'); setError(''); }}><ArrowUpRight size={17} />Venda</button></div>
        <div className="launch-wallet">
          <Wallet size={16} />
          <span>{type === 'Compra' ? 'Saldo disponível em caixa' : 'Quantidade disponível'}</span>
          <strong className="num">{type === 'Compra' ? money(portfolio.cash) : `${number(position?.quantity || 0, 8)} un.`}</strong>
          {type === 'Compra' && onAddCash && (
            <button
              type="button"
              className="add-cash-chip"
              onClick={() => {
                onClose();
                onAddCash();
              }}
              title="Adicionar saldo à carteira"
            >
              + Adicionar
            </button>
          )}
        </div>
        <label className="launch-field" htmlFor={`${id}-ticker`}>Ativo<input autoComplete="off" ref={tickerRef} id={`${id}-ticker`} list={`${id}-assets`} value={ticker} onChange={e => updateTicker(e.target.value)} placeholder="Digite o código. Ex.: BBAS3" required /><datalist id={`${id}-assets`}>{assetCatalog.map(a => <option key={a.ticker} value={a.ticker}>{a.name}</option>)}</datalist></label>
        {asset && <div className="launch-selected-asset"><AssetLogo asset={asset} size="sm" /><span><strong>{asset.name}</strong><small>{asset.assetClass}</small></span><span className="num">{money(asset.currentPrice)}</span></div>}
        <div className="launch-form-grid"><label className="launch-field" htmlFor={`${id}-quantity`}>Quantidade<input id={`${id}-quantity`} type="number" inputMode="decimal" min={asset?.assetClass === 'Cripto' || asset?.assetClass === 'Criptomoedas' ? '0.00000001' : '0.00000001'} step={asset?.assetClass === 'Cripto' || asset?.assetClass === 'Criptomoedas' ? '0.00000001' : '1'} value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="0" required /></label><label className="launch-field" htmlFor={`${id}-price`}>Preço unitário (R$)<input id={`${id}-price`} type="number" inputMode="decimal" min="0.01" step="0.01" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} placeholder="0,00" required /></label><label className="launch-field" htmlFor={`${id}-date`}>Data da operação<input id={`${id}-date`} type="date" value={operationDate} onChange={e => setOperationDate(e.target.value)} required /></label><label className="launch-field" htmlFor={`${id}-fees`}>Taxas (R$)<input id={`${id}-fees`} type="number" inputMode="decimal" min="0" step="0.01" value={fees} onChange={e => setFees(e.target.value)} placeholder="0,00" required /></label></div>
        <div className="launch-total"><span>Valor total da {type.toLowerCase()}<small>{type === 'Compra' ? 'Inclui as taxas da operação' : 'Valor líquido após as taxas'}</small></span><strong className="num">{money(Math.max(0, total))}</strong></div>
        {error && <div className="launch-error" role="alert"><CircleAlert size={17} /><span>{error}</span></div>}
        <div className="launch-footer"><button type="button" className="button-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button-primary" disabled={saving}><Check size={17} />{saving ? 'Salvando…' : 'Salvar lançamento'}</button></div>
        <p className="launch-disclaimer">Operação simulada em {portfolio.name.replace(/^Carteira \d+ - /, '')}.</p>
      </form>
    </div>
  </div>;
}

export default LaunchModal;

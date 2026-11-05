'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDownLeft, Check, CircleAlert, Wallet, X } from 'lucide-react';
import type { Portfolio } from '@/data/types';
import { money } from '@/lib/format';
import './trading.css';

interface DepositModalProps {
  portfolio: Portfolio;
  onClose: () => void;
  onDeposit: (amount: number) => Promise<void> | void;
}

const PRESETS = [100, 500, 1000, 5000, 10000];

export function DepositModal({ portfolio, onClose, onDeposit }: DepositModalProps) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  const id = useId();

  const numericAmount = Number(amount) || 0;
  const currentCash = portfolio.cash;
  const nextCash = Math.round((currentCash + numericAmount + Number.EPSILON) * 100) / 100;

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]'
        ) || []
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  const addPreset = (val: number) => {
    const next = (Number(amount) || 0) + val;
    setAmount(String(next));
    setError('');
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Informe um valor de aporte maior que zero (ex.: R$ 1.000,00).');
      inputRef.current?.focus();
      return;
    }

    try {
      setSaving(true);
      await onDeposit(numericAmount);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o saldo. Tente novamente.');
      setSaving(false);
    }
  };

  return (
    <div
      className="launch-overlay"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="launch-modal deposit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        ref={dialogRef}
      >
        <header className="launch-heading">
          <span className="launch-icon">
            <Wallet size={23} />
          </span>
          <button type="button" className="launch-close" aria-label="Fechar adicionar saldo" onClick={onClose}>
            <X size={20} />
          </button>
          <h2 id={`${id}-title`}>Adicionar saldo em caixa</h2>
          <p id={`${id}-description`}>
            Aporte recursos na carteira para realizar novas compras e aportes planejados.
          </p>
        </header>

        <form onSubmit={submit}>
          <div className="launch-wallet">
            <Wallet size={16} />
            <span>Saldo atual disponível:</span>
            <strong>{money(currentCash)}</strong>
          </div>

          <label className="launch-field">
            <span>Valor do aporte (R$)</span>
            <input
              ref={inputRef}
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0,00"
              value={amount}
              onChange={e => {
                setAmount(e.target.value);
                setError('');
              }}
              required
            />
          </label>

          <div className="deposit-presets" aria-label="Valores rápidos de aporte">
            {PRESETS.map(preset => (
              <button
                type="button"
                key={preset}
                className="deposit-preset-chip"
                onClick={() => addPreset(preset)}
              >
                + {money(preset)}
              </button>
            ))}
          </div>

          {numericAmount > 0 && (
            <div className="launch-total deposit-preview">
              <span>
                Novo saldo disponível em caixa
                <small>Saldo anterior {money(currentCash)} + aporte {money(numericAmount)}</small>
              </span>
              <strong className="num positive">{money(nextCash)}</strong>
            </div>
          )}

          {error && (
            <div className="launch-error" role="alert">
              <CircleAlert size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="launch-footer">
            <button type="button" className="button-secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="button-primary" disabled={saving}>
              {saving ? 'Adicionando...' : (
                <>
                  <Check size={16} />
                  Confirmar aporte
                </>
              )}
            </button>
          </div>
        </form>

        <p className="launch-disclaimer">
          O valor é registrado diretamente no seu saldo em caixa seguro e fica disponível para novas operações.
        </p>
      </div>
    </div>
  );
}

export default DepositModal;


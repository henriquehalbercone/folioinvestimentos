export const money = (value: number) => new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'}).format(value);
export const number = (value: number, digits = 0) => new Intl.NumberFormat('pt-BR', {maximumFractionDigits:digits}).format(value);
export const percent = (value: number, signed = false) => `${signed && value > 0 ? '+' : ''}${value.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}%`;
export const date = (value: string) => new Date(value + 'T12:00:00').toLocaleDateString('pt-BR');

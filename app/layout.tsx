import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Folio — Suas carteiras, em perspectiva',
  description: 'Acompanhe suas carteiras, simule investimentos e aproxime-se dos seus objetivos com o Folio.',
  icons: { icon: '/favicon.svg' },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}

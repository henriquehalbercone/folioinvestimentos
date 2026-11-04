import type { Asset } from '@/data/types';
import './trading.css';

export function AssetLogo({ asset, size = 'md' }: { asset: Pick<Asset, 'ticker' | 'color' | 'logo'>; size?: 'sm' | 'md' }) {
  return <span className={`asset-logo asset-logo-${size}`} style={{ backgroundColor: asset.color }} aria-hidden="true">{asset.logo || asset.ticker.slice(0, 2)}</span>;
}

export default AssetLogo;

import type { Product } from '../lib/data';
import { formatIDR } from '../lib/data';
import TierBadge from './TierBadge';

export default function ProductCard({ product, onClick }: { product: Product; onClick: () => void }) {
  return (
    <div className="card" onClick={onClick} role="button" tabIndex={0}>
      <TierBadge tier={product.tier} />
      <div className="card-main">
        <div className="card-top">
          <div>
            <p className="card-name">{product.name}</p>
            {product.tagline && <p className="card-tag">{product.tagline}</p>}
          </div>
          <span className="card-price">{formatIDR(product.priceIdr)}</span>
        </div>
        <div className="card-meta">
          <span className="cat-chip">{product.categoryName}</span>
        </div>
      </div>
    </div>
  );
}

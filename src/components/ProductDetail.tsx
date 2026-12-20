import type { Product } from '../lib/data';
import { formatIDR, linkLabel, scoreLabel, specLabel } from '../lib/data';
import TierBadge from './TierBadge';
import ScoreBar from './ScoreBar';

export default function ProductDetail({ product, onClose }: { product: Product; onClose: () => void }) {
  const scoreEntries = Object.entries(product.scores).sort((a, b) => b[1] - a[1]);
  const specEntries = Object.entries(product.specs);
  const linkEntries = Object.entries(product.links);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-grab" />
        <div className="modal-head">
          <TierBadge tier={product.tier} size="lg" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>{product.name}</h2>
            {product.tagline && <div className="tag">{product.tagline}</div>}
            <div className="modal-price">{formatIDR(product.priceIdr)}</div>
            {product.value && (
              <span className="value-badge">Value 4 Money: {product.value}</span>
            )}
            <span className="cat-chip" style={{ marginLeft: product.value ? 8 : 0 }}>
              {product.categoryName}
            </span>
          </div>
        </div>

        {linkEntries.length > 0 && (
          <div className="modal-links">
            {linkEntries.map(([slot, url]) => (
              <a
                key={slot}
                className="btn"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                {linkLabel(slot)}
              </a>
            ))}
          </div>
        )}

        {product.review && (
          <div className="modal-section">
            <h3>Review</h3>
            <p className="review">{product.review}</p>
          </div>
        )}

        {scoreEntries.length > 0 && (
          <div className="modal-section">
            <h3>Skor Suara</h3>
            <div className="score-grid">
              {scoreEntries.map(([k, v]) => (
                <ScoreBar key={k} label={scoreLabel(k)} value={v} />
              ))}
            </div>
          </div>
        )}

        {specEntries.length > 0 && (
          <div className="modal-section">
            <h3>Spesifikasi</h3>
            <div className="spec-grid">
              {specEntries.map(([k, v]) => (
                <div className="spec-cell" key={k}>
                  <div className="k">{specLabel(k)}</div>
                  <div className="v">{v}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

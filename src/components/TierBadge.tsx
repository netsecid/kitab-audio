import { tierBase } from '../lib/data';

export default function TierBadge({ tier, size = 'md' }: { tier: string | null; size?: 'md' | 'lg' }) {
  const base = tierBase(tier);
  const cls = base ? `tier-${base}` : 'tier-none';
  const label = tier || '–';
  return (
    <div className={`tier-badge ${cls} ${size === 'lg' ? 'lg' : ''}`} title={tier ? `Tier ${tier}` : 'Tanpa tier'}>
      {label}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  catalogue,
  FACETS,
  GROUPS,
  TIER_ORDER,
  tierBase,
  formatIDR,
  type Product,
} from '../lib/data';
import ProductCard from './ProductCard';
import ProductDetail from './ProductDetail';

const TIERS = ['', 'S', 'A', 'B', 'C', 'D', 'E'];
const PAGE_SIZE = 20;

interface SortOption {
  id: string;
  label: string;
}
const SORTS: SortOption[] = [
  { id: 'tier', label: 'Tier terbaik' },
  { id: 'score', label: 'Skor tertinggi' },
  { id: 'price-asc', label: 'Harga termurah' },
  { id: 'price-desc', label: 'Harga termahal' },
  { id: 'name', label: 'Nama A–Z' },
];

interface PricePreset {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}
const PRICE_PRESETS: PricePreset[] = [
  { id: 'all', label: 'Semua', min: null, max: null },
  { id: 'lt1', label: '< 1jt', min: null, max: 1_000_000 },
  { id: '1-5', label: '1–5jt', min: 1_000_000, max: 5_000_000 },
  { id: '5-10', label: '5–10jt', min: 5_000_000, max: 10_000_000 },
  { id: 'gt10', label: '> 10jt', min: 10_000_000, max: null },
];

const orderedCategories = catalogue.categories.slice().sort((a, b) => {
  const ga = GROUPS.findIndex((g) => g.slug === a.group);
  const gb = GROUPS.findIndex((g) => g.slug === b.group);
  if (ga !== gb) return ga - gb;
  return a.name.localeCompare(b.name);
});

export default function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [tier, setTier] = useState<string | null>(null);
  const [priceMin, setPriceMin] = useState<number | null>(null);
  const [priceMax, setPriceMax] = useState<number | null>(null);
  const [sort, setSort] = useState('tier');
  const [facetSel, setFacetSel] = useState<Record<string, string[]>>({});
  const [selected, setSelected] = useState<Product | null>(null);
  const [page, setPage] = useState(1);
  const [showCatSheet, setShowCatSheet] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('cat');
    if (cat && catalogue.categories.some((c) => c.slug === cat)) setCategory(cat);
    const q = params.get('q');
    if (q) setQuery(q);
  }, []);

  const facets = category ? FACETS[category] : undefined;
  const currentCategory = category ? catalogue.categories.find((c) => c.slug === category) : null;

  const results = useMemo(() => {
    let list = catalogue.products;
    if (category) list = list.filter((p) => p.category === category);
    if (tier) list = list.filter((p) => tierBase(p.tier) === tier);

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        `${p.name} ${p.tagline} ${p.categoryName}`.toLowerCase().includes(q),
      );
    }

    if (priceMin !== null) list = list.filter((p) => p.priceIdr !== null && p.priceIdr >= priceMin);
    if (priceMax !== null) list = list.filter((p) => p.priceIdr !== null && p.priceIdr <= priceMax);

    if (facets) {
      for (const f of facets) {
        const sel = facetSel[f.label] || [];
        if (sel.length) {
          list = list.filter((p) => {
            const text = f.keys.map((k) => p.specs[k] || '').join(' ').toLowerCase();
            return sel.some((m) => text.includes(m));
          });
        }
      }
    }

    return list.slice().sort((a, b) => {
      switch (sort) {
        case 'score':
          return (b.scores.overall ?? -1) - (a.scores.overall ?? -1);
        case 'price-asc':
          return (a.priceIdr ?? Infinity) - (b.priceIdr ?? Infinity);
        case 'price-desc':
          return (b.priceIdr ?? -1) - (a.priceIdr ?? -1);
        case 'name':
          return a.name.localeCompare(b.name);
        case 'tier':
        default: {
          const ta = TIER_ORDER[tierBase(a.tier) ?? ''] ?? 99;
          const tb = TIER_ORDER[tierBase(b.tier) ?? ''] ?? 99;
          if (ta !== tb) return ta - tb;
          return (b.scores.overall ?? -1) - (a.scores.overall ?? -1);
        }
      }
    });
  }, [query, category, tier, priceMin, priceMax, sort, facetSel, facets]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));

  useEffect(() => setPage(1), [query, category, tier, priceMin, priceMax, sort, facetSel]);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  useEffect(() => {
    const anyOpen = !!selected || showCatSheet || showFilterSheet;
    document.body.classList.toggle('no-scroll', anyOpen);
    if (anyOpen) {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setSelected(null);
          setShowCatSheet(false);
          setShowFilterSheet(false);
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
  }, [selected, showCatSheet, showFilterSheet]);

  const selectCategory = (slug: string | null) => {
    setCategory(slug);
    setFacetSel({});
  };

  const toggleFacet = (label: string, match: string) => {
    setFacetSel((prev) => {
      const cur = prev[label] || [];
      const next = cur.includes(match) ? cur.filter((m) => m !== match) : [...cur, match];
      return { ...prev, [label]: next };
    });
  };

  const goPage = (p: number) => {
    setPage(p);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeFacets = Object.entries(facetSel).filter(([, v]) => v.length > 0);
  const activeFilterCount =
    (tier ? 1 : 0) + (priceMin !== null || priceMax !== null ? 1 : 0) +
    activeFacets.reduce((n, [, arr]) => n + arr.length, 0);

  const resetFilters = () => {
    setQuery('');
    setTier(null);
    setPriceMin(null);
    setPriceMax(null);
    setFacetSel({});
  };

  const paged = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const priceChipText =
    priceMin !== null || priceMax !== null
      ? `${priceMin !== null ? formatIDR(priceMin) : 'Rp 0'} – ${priceMax !== null ? formatIDR(priceMax) : '∞'}`
      : '';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <a class="home-link" href="/" aria-label="Beranda">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </a>
          <h1>Kitab Audio</h1>
          <button class="theme-toggle" data-theme-toggle aria-label="Ganti tema" title="Ganti tema">
            <svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
            <svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </div>

        <div className="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            placeholder="Cari produk…"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
          />
        </div>

        <div className="filterbar2">
          <button className="filterbar-btn" onClick={() => setShowCatSheet(true)}>
            <span className="filterbar-btn-label">
              {currentCategory ? currentCategory.name : 'Semua kategori'}
            </span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          <button className="filterbar-btn" onClick={() => setShowFilterSheet(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Filter</span>
            {activeFilterCount > 0 && <span className="filterbar-badge">{activeFilterCount}</span>}
          </button>
        </div>
      </header>

      <div className="meta" ref={resultsRef}>
        <span>{results.length} produk</span>
      </div>

      {activeFilterCount > 0 && (
        <div className="active-filters">
          {tier && (
            <button className="af-chip" onClick={() => setTier(null)}>
              Tier {tier} <span className="af-x">✕</span>
            </button>
          )}
          {(priceMin !== null || priceMax !== null) && (
            <button className="af-chip" onClick={() => { setPriceMin(null); setPriceMax(null); }}>
              {priceChipText} <span className="af-x">✕</span>
            </button>
          )}
          {activeFacets.map(([label, sel]) =>
            sel.map((m) => {
              const f = facets?.find((x) => x.label === label);
              const opt = f?.options.find((o) => o.match === m);
              return (
                <button key={label + m} className="af-chip" onClick={() => toggleFacet(label, m)}>
                  {label}: {opt?.label ?? m} <span className="af-x">✕</span>
                </button>
              );
            }),
          )}
          <button className="af-clear" onClick={resetFilters}>Reset</button>
        </div>
      )}

      {results.length === 0 ? (
        <div className="empty">
          <strong>Tidak ada hasil</strong>
          Coba ubah kata kunci atau reset filter.
        </div>
      ) : (
        <>
          <div className="card-list">
            {paged.map((p) => (
              <ProductCard key={p.id} product={p} onClick={() => setSelected(p)} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page <= 1} onClick={() => goPage(page - 1)}>
                ‹ Prev
              </button>
              <span className="page-info">Halaman {page} / {totalPages}</span>
              <button className="page-btn" disabled={page >= totalPages} onClick={() => goPage(page + 1)}>
                Next ›
              </button>
            </div>
          )}
        </>
      )}

      {/* Category sheet */}
      {showCatSheet && (
        <div className="modal-backdrop" onClick={() => setShowCatSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h3>Kategori</h3>
              <button className="sheet-close" onClick={() => setShowCatSheet(false)} aria-label="Tutup">✕</button>
            </div>
            <div className="sheet-body">
              <button
                className={`cat-option ${category === null ? 'active' : ''}`}
                onClick={() => { selectCategory(null); setShowCatSheet(false); }}
              >
                <span>Semua kategori</span>
                <span className="count">{catalogue.products.length}</span>
              </button>
              {GROUPS.map((g) => {
                const cats = catalogue.categories.filter((c) => c.group === g.slug);
                if (!cats.length) return null;
                return (
                  <div key={g.slug} className="cat-group">
                    <div className="cat-group-title">{g.label}</div>
                    {cats.map((c) => (
                      <button
                        key={c.slug}
                        className={`cat-option ${category === c.slug ? 'active' : ''}`}
                        onClick={() => { selectCategory(c.slug); setShowCatSheet(false); }}
                      >
                        <span>{c.name}</span>
                        <span className="count">{c.count}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Filter sheet */}
      {showFilterSheet && (
        <div className="modal-backdrop" onClick={() => setShowFilterSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h3>Filter &amp; Urutkan</h3>
              <button className="sheet-reset" onClick={resetFilters}>Reset</button>
              <button className="sheet-close" onClick={() => setShowFilterSheet(false)} aria-label="Tutup">✕</button>
            </div>
            <div className="sheet-body">
              <div className="fs-section">
                <div className="fs-label">Urutkan</div>
                <div className="fs-wrap">
                  {SORTS.map((s) => (
                    <button
                      key={s.id}
                      className={`chip sm ${sort === s.id ? 'active' : ''}`}
                      onClick={() => setSort(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="fs-section">
                <div className="fs-label">Tier</div>
                <div className="fs-wrap">
                  {TIERS.map((t) => (
                    <button
                      key={t || 'all'}
                      className={`chip sm ${tier === (t || null) ? 'active' : ''}`}
                      onClick={() => setTier(t || null)}
                    >
                      {t || 'Semua'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="fs-section">
                <div className="fs-label">Harga</div>
                <div className="price-row">
                  <input
                    className="price-input"
                    type="number"
                    inputMode="numeric"
                    placeholder="Min"
                    value={priceMin ?? ''}
                    onInput={(e) => {
                      const v = (e.target as HTMLInputElement).value;
                      setPriceMin(v === '' ? null : Number(v));
                    }}
                  />
                  <span className="price-sep">–</span>
                  <input
                    className="price-input"
                    type="number"
                    inputMode="numeric"
                    placeholder="Max"
                    value={priceMax ?? ''}
                    onInput={(e) => {
                      const v = (e.target as HTMLInputElement).value;
                      setPriceMax(v === '' ? null : Number(v));
                    }}
                  />
                </div>
                <div className="fs-wrap" style={{ marginTop: 8 }}>
                  {PRICE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      className={`chip sm ${priceMin === p.min && priceMax === p.max ? 'active' : ''}`}
                      onClick={() => { setPriceMin(p.min); setPriceMax(p.max); }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {facets && facets.length > 0 && (
                <div className="fs-section">
                  <div className="fs-label">Filter lanjutan</div>
                  {facets.map((f) => {
                    const sel = facetSel[f.label] || [];
                    return (
                      <div className="fs-facet" key={f.label}>
                        <div className="fs-facet-label">{f.label}</div>
                        <div className="fs-wrap">
                          {f.options.map((o) => (
                            <button
                              key={o.label}
                              className={`chip sm ${sel.includes(o.match) ? 'active' : ''}`}
                              onClick={() => toggleFacet(f.label, o.match)}
                            >
                              {o.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button className="btn primary sheet-apply" onClick={() => setShowFilterSheet(false)}>
                Lihat {results.length} produk
              </button>
            </div>
          </div>
        </div>
      )}

      {selected && <ProductDetail product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

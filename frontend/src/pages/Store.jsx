import { useEffect, useMemo, useState } from 'react';
import useSettings from '../hooks/useSettings';
import useCart from '../hooks/useCart';
import { apiFetch, resolveApiAssetUrl } from '../api/client';
import ProductCard from '../components/ProductCard';
import CartPanel from '../components/CartPanel';
import LoadingState from '../components/LoadingState';
import { buildCartLines } from '../utils/cart';

export default function Store() {
  const { lang, t } = useSettings();
  const { items } = useCart();
  const s = t.store;
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([apiFetch('/store/products'), apiFetch('/store/categories')])
      .then(([productsData, categoriesData]) => {
        if (cancelled) return;
        setProducts(productsData.products.map((product) => ({
          ...product,
          id: Number(product.id),
          price: Number(product.price),
          available: Boolean(product.is_active) && Number(product.stock) > 0,
          images: product.image_url ? [resolveApiAssetUrl(product.image_url)] : [],
          category: product.category ?? '',
          en: { name: product.name, description: product.description ?? '' },
          ar: { name: product.name, description: product.description ?? '' },
        })));
        setCategories(categoriesData.categories);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleProducts = useMemo(() => (
    selectedCategory === 'all'
      ? products
      : products.filter((product) => String(product.category_id) === selectedCategory)
  ), [products, selectedCategory]);

  const lines = buildCartLines(items, products, lang);

  return (
    <main className="store-main">
      <header className="store-hero">
        <div className="store-hero-copy">
          <div className="section-kicker">{s.kicker}</div>
          <h1 className="store-title">{s.title}</h1>
          <p className="store-intro">{s.intro}</p>
        </div>
        <div className="store-hero-mark" aria-hidden="true"><span>BNB</span><b>GYM</b><i>GEAR UP. SHOW UP.</i></div>
      </header>
      <div className="store-toolbar">
        <div>
          <div className="section-kicker">{s.collection}</div>
          <p className="store-result-count">{loading ? '—' : products.length} {s.productsLabel}</p>
        </div>
        {!loading && categories.length > 0 && (
          <div className="store-filters" aria-label={s.categoriesLabel}>
            <button type="button" className={`store-filter ${selectedCategory === 'all' ? 'active' : ''}`} onClick={() => setSelectedCategory('all')}>
              {s.allCategories}
            </button>
            {categories.map((category) => (
              <button
                type="button"
                className={`store-filter ${selectedCategory === String(category.id) ? 'active' : ''}`}
                key={category.id}
                onClick={() => setSelectedCategory(String(category.id))}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {loading ? (
        <div className="store-state"><LoadingState message={s.loading} /></div>
      ) : error ? (
        <div className="store-state store-load-error" role="alert">
          <span aria-hidden="true">!</span>
          <p>{s.loadError}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="store-empty"><span aria-hidden="true">ϟ</span><p>{s.empty}</p></div>
      ) : (
        <div className="store-layout">
          {visibleProducts.length > 0
            ? <div className="product-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
            : <div className="store-empty store-filter-empty"><span aria-hidden="true">ϟ</span><p>{s.categoryEmpty}</p></div>}
          <CartPanel lines={lines} />
        </div>
      )}
    </main>
  );
}

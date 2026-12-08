import { useState } from 'react';
import useSettings from '../hooks/useSettings';
import useCart from '../hooks/useCart';
import { formatPrice } from '../data/plans';

export default function ProductCard({ product }) {
  const { lang, t } = useSettings();
  const { add, items } = useCart();
  const text = product[lang];
  const image = product.images?.[0];
  const [imageFailed, setImageFailed] = useState(false);
  const cartItem = items.find((item) => String(item.id) === String(product.id));
  const stockLimitReached = cartItem?.qty >= product.stock;

  return (
    <article className="product-card">
      <div className="product-image">
        {image && !imageFailed
          ? <img src={image} alt={text.name} loading="lazy" onError={() => setImageFailed(true)} />
          : <span title={t.store.noImage}>ϟ</span>}
        {product.category && <span className="product-category">{product.category}</span>}
      </div>
      <div className="product-body">
        <h3>{text.name}</h3>
        {text.description && <p>{text.description}</p>}
        <div className="product-price">{formatPrice(product.price, lang)}</div>
        <button className="btn btn-outline" disabled={!product.available || stockLimitReached} onClick={() => add(product.id)}>
          {!product.available ? t.store.outOfStock : stockLimitReached ? t.store.stockLimit : t.store.add}
        </button>
      </div>
    </article>
  );
}

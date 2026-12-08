import { useState } from 'react';
import useSettings from '../hooks/useSettings';
import useCart from '../hooks/useCart';
import { formatPrice } from '../data/plans';
import { apiFetch } from '../api/client';
import { cartTotal } from '../utils/cart';

// Shows the chosen products, the total, and the button that opens WhatsApp with the order.
export default function CartPanel({ lines }) {
  const { lang, t } = useSettings();
  const { setQty, remove, clear } = useCart();
  const s = t.store;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [buyer, setBuyer] = useState({ name: '', phone: '' });

  const submitOrder = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const popup = window.open('', '_blank');
    try {
      const data = await apiFetch('/store/orders', {
        method: 'POST',
        body: {
          buyer_name: buyer.name.trim(),
          buyer_phone: buyer.phone.trim(),
          items: lines.map((line) => ({ product_id: line.id, quantity: line.qty })),
        },
      });

      clear();
      if (popup) {
        popup.location = data.whatsapp_url;
      } else {
        window.location.assign(data.whatsapp_url);
      }
    } catch (requestError) {
      if (popup) popup.close();
      const validationMessage = requestError.errors && Object.values(requestError.errors)
        .flat()
        .find((message) => typeof message === 'string');
      setError(validationMessage || requestError.message || s.orderError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="cart-panel" aria-label={s.cartTitle}>
      <h2>{s.cartTitle}</h2>
      {lines.length === 0 ? <p className="cart-empty">{s.cartEmpty}</p> : (
        <>
          <ul className="cart-lines">
            {lines.map((line) => (
              <li key={line.id}>
                <div className="cart-line-top">
                  <b>{line.name}</b>
                  <button type="button" className="cart-remove" onClick={() => remove(line.id)}>{s.remove}</button>
                </div>
                <div className="cart-line-bottom">
                  <div className="qty">
                    <button type="button" aria-label={s.decreaseQuantity} onClick={() => setQty(line.id, line.qty - 1)}>−</button>
                    <span>{line.qty}</span>
                    <button type="button" aria-label={s.increaseQuantity} disabled={line.qty >= line.stock} onClick={() => setQty(line.id, line.qty + 1)}>+</button>
                  </div>
                  <span className="cart-line-price">{formatPrice(line.price * line.qty, lang)}</span>
                </div>
                <small>{formatPrice(line.price, lang)} {s.each}</small>
              </li>
            ))}
          </ul>
          <div className="cart-total"><span>{s.total}</span><strong>{formatPrice(cartTotal(lines), lang)}</strong></div>
          <form className="cart-checkout-form" onSubmit={submitOrder}>
            <label>
              {s.buyerName}
              <input value={buyer.name} onChange={(event) => setBuyer((current) => ({ ...current, name: event.target.value }))} maxLength="120" required />
            </label>
            <label>
              {s.buyerPhone}
              <input type="tel" value={buyer.phone} onChange={(event) => setBuyer((current) => ({ ...current, phone: event.target.value }))} maxLength="30" required />
            </label>
            {error && <p className="payment-error" role="alert">{error}</p>}
            <button className="btn btn-primary cart-order" type="submit" disabled={submitting}>
              {submitting ? s.orderSubmitting : s.order} <span>↗</span>
            </button>
          </form>
          <button type="button" className="cart-clear" onClick={clear}>{s.clear}</button>
          <p className="cart-note">{s.note}</p>
        </>
      )}
    </aside>
  );
}

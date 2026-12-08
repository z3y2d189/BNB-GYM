import { useEffect, useState } from 'react';
import { CartContext } from './cartContext';

const MAX_QTY = 99;

// Read the saved cart; ignore anything that does not look like a valid cart.
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('bnb-cart'));
    if (!Array.isArray(saved)) return [];
    return saved.filter((i) => i
      && (typeof i.id === 'string' || (Number.isInteger(i.id) && i.id > 0))
      && Number.isInteger(i.qty)
      && i.qty > 0
      && i.qty <= MAX_QTY);
  } catch {
    return [];
  }
}

// The cart only keeps product ids and quantities. Prices always come from the products list.
export default function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem('bnb-cart', JSON.stringify(items));
    } catch {
      // Saving the cart is optional.
    }
  }, [items]);

  const add = (id) => setItems((cur) => (
    cur.some((i) => String(i.id) === String(id))
      ? cur.map((i) => (String(i.id) === String(id) ? { ...i, qty: Math.min(i.qty + 1, MAX_QTY) } : i))
      : [...cur, { id, qty: 1 }]
  ));
  const setQty = (id, qty) => setItems((cur) => (
    qty <= 0
      ? cur.filter((i) => String(i.id) !== String(id))
      : cur.map((i) => (String(i.id) === String(id) ? { ...i, qty: Math.min(qty, MAX_QTY) } : i))
  ));
  const remove = (id) => setItems((cur) => cur.filter((i) => String(i.id) !== String(id)));
  const clear = () => setItems([]);

  return <CartContext.Provider value={{ items, add, setQty, remove, clear }}>{children}</CartContext.Provider>;
}

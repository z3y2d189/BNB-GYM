import { formatPrice } from '../data/plans';

// Join cart items with product data. Items whose product no longer exists are dropped.
export function buildCartLines(items, products, lang) {
  return items
    .map((item) => {
      const product = products.find((p) => String(p.id) === String(item.id));
      if (!product || !product.available) return null;
      return { id: product.id, name: product[lang].name, price: product.price, qty: item.qty, stock: product.stock };
    })
    .filter(Boolean);
}

export const cartTotal = (lines) => lines.reduce((sum, line) => sum + line.price * line.qty, 0);

// The ready-made WhatsApp message: products, price of each, and the total.
export function buildOrderMessage(lang, lines) {
  const head = lang === 'ar'
    ? 'مرحبًا، أريد طلب المنتجات التالية من BNB GYM:'
    : 'Hello, I would like to order the following products from BNB GYM:';
  const rows = lines.map((l) => `- ${l.name}: ${l.qty} × ${formatPrice(l.price, lang)} = ${formatPrice(l.price * l.qty, lang)}`);
  const totalLabel = lang === 'ar' ? 'الإجمالي' : 'Total';
  return [head, ...rows, `${totalLabel}: ${formatPrice(cartTotal(lines), lang)}`].join('\n');
}

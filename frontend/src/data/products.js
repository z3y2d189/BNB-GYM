// Store products. This list stays empty until the Laravel backend exists:
// then the admin will add products (name, price, description, images) from the dashboard
// and this file will be replaced by a request to the API.
//
// Shape of one product:
// {
//   id: 'protein-1',
//   price: 100,                // set by the admin
//   available: true,
//   images: ['https://.../photo.jpg'],
//   en: { name: '...', description: '...' },
//   ar: { name: '...', description: '...' }
// }
export const PRODUCTS = [];

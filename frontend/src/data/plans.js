// The three confirmed BNB GYM packages. Do not add other plans or prices.
export const PLANS = [
  {
    id: 'monthly',
    price: 200,
    featured: false,
    en: { name: 'Monthly Membership', duration: '1 month', description: 'Gym membership for one month.' },
    ar: { name: 'اشتراك شهري', duration: 'شهر', description: 'اشتراك في الجيم لمدة شهر.' }
  },
  {
    id: 'half-month',
    price: 150,
    featured: false,
    en: { name: '15-Session Monthly Membership', duration: '15 sessions / 1 month', description: 'Use 15 gym sessions during one month.' },
    ar: { name: 'اشتراك 15 حصة', duration: '15 حصة خلال شهر', description: 'استخدم 15 حصة في الجيم خلال شهر.' }
  },
  {
    id: 'private-training',
    price: 800,
    featured: false,
    en: { name: 'Private Training', duration: '3 months', description: 'Private training for three months.' },
    ar: { name: 'تدريب خاص', duration: '3 شهور', description: 'تدريب خاص لمدة 3 شهور.' }
  }
];

export const formatPrice = (price, lang) => `${price} ${lang === 'ar' ? 'جنيه' : 'EGP'}`;

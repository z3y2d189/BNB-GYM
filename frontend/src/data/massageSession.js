// Massage and cupping session details, as provided by the gym owner.
// To change a price or remove the old price, edit the numbers below.
export const MASSAGE_SESSION = {
  prices: [
    { id: 'back', price: 400, oldPrice: 550, en: 'Back session', ar: 'جلسة الظهر' },
    { id: 'full-body', price: 550, oldPrice: 650, en: 'Full Body session', ar: 'جلسة الجسم بالكامل (Full Body)' }
  ],
  en: {
    kicker: 'RECOVERY SESSION',
    title: 'Massage & Cupping Session',
    includesTitle: 'What the session includes',
    includes: [
      'Therapeutic recovery massage',
      'Gun massage session to break up muscle tightness',
      'Fire towel session',
      'Therapeutic wet cupping (hijama)'
    ],
    durationLabel: 'Session length', duration: '2 to 2.5 hours',
    locationLabel: 'Location', location: 'BNB GYM, Kafr El-Zayat, Gharbia',
    pricesTitle: 'New price list', book: 'Book on WhatsApp'
  },
  ar: {
    kicker: 'جلسة استشفاء',
    title: 'جلسة مساج وحجامة',
    includesTitle: 'الجلسة بتشمل إيه',
    includes: [
      'مساج استشفائي علاجي',
      'جلسة جان مساج (Gun Massage) لتفتيت التصلبات العضلية',
      'جلسة فوطة نارية',
      'حجامة دموية (علاجية)'
    ],
    durationLabel: 'مدة الجلسة', duration: 'من ساعتين إلى ساعتين ونصف',
    locationLabel: 'المكان', location: 'BNB GYM، كفر الزيات، الغربية',
    pricesTitle: 'قائمة الأسعار الجديدة', book: 'احجز عبر واتساب'
  }
};

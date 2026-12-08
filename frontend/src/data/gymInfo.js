// Confirmed gym contact and payment details (do not change without the gym owner's approval).
export const WHATSAPP_NUMBER = '201210021752';
export const VODAFONE_CASH_NUMBER = '201020738569';
export const INSTAPAY_DETAILS = '201210021752';
export const GYM_PHONE_DISPLAY = '01210021752';

export const whatsappLink = (message = '') =>
  `https://wa.me/${WHATSAPP_NUMBER}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

// WhatsApp message sent after the customer pays: subscription details, amount, and payment method.
export const subscriptionMessage = (lang, { planName, duration, amount, methodName }) =>
  lang === 'ar'
    ? ['مرحبًا، أنا دفعت اشتراك في BNB GYM:', `الاشتراك: ${planName}`, `المدة: ${duration}`, `المبلغ: ${amount}`, `تم الدفع عن طريق: ${methodName}`].join('\n')
    : ['Hello, I have paid for a BNB GYM subscription:', `Subscription: ${planName}`, `Duration: ${duration}`, `Amount: ${amount}`, `Paid via: ${methodName}`].join('\n');

export const sessionMessage = (lang) =>
  lang === 'ar'
    ? 'مرحبًا، أريد حجز جلسة مساج وحجامة في BNB GYM.'
    : 'Hello, I would like to book a massage and cupping session at BNB GYM.';

export const trainersMessage = (lang) =>
  lang === 'ar'
    ? 'مرحبًا، أريد الاستفسار عن التدريب الخاص في BNB GYM.'
    : 'Hello, I would like to ask about private training at BNB GYM.';

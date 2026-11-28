/**
 * Teleshop Configuration
 * -------------------------------------------------------------
 * XAVFSIZLIK ESLATMASI (SECURITY NOTE):
 * - Vercel yoki Netlify'ga deploy qilganda BOT_TOKEN va CHAT_ID ni
 *   Server Environment Variables orqali kiriting! Frontendda ochiq
 *   qoldirmang.
 *
 * - Agar loyihani faqat STATIK (lokal kompyuterda index.html ochib)
 *   sinab ko‘rmoqchi bo‘lsangiz, vaqtincha `DIRECT_TELEGRAM_TEST`
 *   bo‘limiga token va chat ID yozib `enabled: true` qilishingiz mumkin.
 *   GitHub'ga push qilishdan oldin esa uni bo‘sh qoldiring!
 */
window.TELESHOP_CONFIG = {
  // Exchange rate for USD -> UZS display
  USD_TO_UZS: 12800,

  // Items per page in catalog
  ITEMS_PER_PAGE: 24,

  // Serverless endpointlar (Vercel & Netlify)
  // 'auto' hostga qarab avtomatik tanlaydi (/api/order yoki /.netlify/functions/order)
  ORDER_ENDPOINT: 'auto',

  // Faqat lokal/statik sinov uchun (production/GitHub uchun false qoldiring!)
  DIRECT_TELEGRAM_TEST: {
    enabled: false,
    BOT_TOKEN: '', // Masalan: '1234567890:ABCdefGHIjklMNOpqrsTUVwxyz'
    CHAT_ID: '',   // Masalan: '987654321' yoki '-1001234567890'
  },
};

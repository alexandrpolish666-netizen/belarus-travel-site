// Пул до 10 адресов Cloudflare Worker разных аккаунтов (для генерации фото и ИИ-гида).
// При исчерпании дневного лимита 10 000 Neurons на #1 автоматически включается #2 -> #3 ... -> #10,
// а после обновления лимита (в 00:00 UTC) запросы автоматически возвращаются к #1.
window.ALICE_IMAGE_WORKER_URLS = [
  'https://belarus-guide-image.alexandrpolish666.workers.dev', // #1 основной аккаунт
  '', // #2 резервный Cloudflare Worker (https://...workers.dev)
  '', // #3 резервный Cloudflare Worker
  '', // #4 резервный Cloudflare Worker
  '', // #5 резервный Cloudflare Worker
  '', // #6 резервный Cloudflare Worker
  '', // #7 резервный Cloudflare Worker
  '', // #8 резервный Cloudflare Worker
  '', // #9 резервный Cloudflare Worker
  '', // #10 резервный Cloudflare Worker
];

// Основной URL Cloudflare Worker (совместимость со старыми вызовами).
window.ALICE_IMAGE_WORKER_URL = window.ALICE_IMAGE_WORKER_URLS[0];

// Пул до 3 API-ключей Яндекс Карт (подключаются #1 -> #2 -> #3 при лимите/ошибке
// с автоматическим возвратом к #1 после восстановления лимита).
window.YANDEX_MAPS_API_KEYS = [
  '1c6c8eef-39c9-4ea4-99fc-d841c66cc4be', // #1 основной ключ Яндекс Карт
  '', // #2 резервный ключ Яндекс Карт
  '', // #3 резервный ключ Яндекс Карт
];
window.YANDEX_MAPS_API_KEY = window.YANDEX_MAPS_API_KEYS[0];

// Укажите username вашего Telegram-бота БЕЗ символа @ (например: 'belarus_guide_bot'),
// чтобы на сайте автоматически работали кнопка «Войти через Telegram» и переход в 1 клик.
window.TELEGRAM_BOT_USERNAME = 'sashapolish_bot';

// Адрес сервера Telegram-бота (Render) для автосинхронизации сайта, Mini App и 1-клик настройки Cloudflare.
window.BOT_SYNC_API_URL = 'https://belarus-travel-site.onrender.com';

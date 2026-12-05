
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbyroq6ddCxjaa0T8iWXMPRU9QuXnqr1JBu5qW9--t3v-cTQ5cWCcNQhl1M2ZLng7OA9vw/exec',
  SHOP_NAME: 'VAPE SHOP',
  CURRENCY: '₽',
};

const CATEGORY_NAMES = {
  all: 'Все',
  liquids: 'Жидкости',
  disposables: 'Одноразки',
  pods: 'Поды',
  devices: 'Устройства',
  coils: 'Испарители',
  accessories: 'Аксессуары',
};

const PLACEHOLDER_IMG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2a1a40"/><stop offset="1" stop-color="#0f0a1a"/>
    </linearGradient></defs>
    <rect width="100" height="100" fill="url(#g)"/>
    <text x="50" y="60" text-anchor="middle" font-size="36">💨</text>
  </svg>`
)}`;

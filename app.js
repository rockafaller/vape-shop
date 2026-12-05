const tg = window.Telegram?.WebApp;
let products = [];
let currentCategory = 'all';
let cart = JSON.parse(localStorage.getItem('vapeCart') || '{}');

const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ' + CONFIG.CURRENCY;

// ---------- INIT ----------
function initTelegram() {
  if (!tg) return;
  tg.ready(); tg.expand();
  try {
    tg.setHeaderColor('#0a0612');
    tg.setBackgroundColor('#0a0612');
    tg.enableClosingConfirmation();
  } catch (e) {}
}

async function loadProducts() {
  const grid = $('products');
  grid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
  try {
    const res = await fetch(`${CONFIG.API_URL}?action=products&t=${Date.now()}`);
    const data = await res.json();
    if (!data.ok) throw new Error('bad');
    products = data.data || [];
    $('shopName').textContent = CONFIG.SHOP_NAME;
    $('prodCount').textContent = products.length + ' товаров';
    renderCategories();
    renderProducts();
  } catch (e) {
    grid.innerHTML = '<div class="empty"><div class="empty-icon">😢</div>Не удалось загрузить товары</div>';
  }
}

// ---------- RENDER ----------
function renderCategories() {
  const cats = ['all', ...new Set(products.map(p => p.category).filter(Boolean))];
  $('categories').innerHTML = cats.map(c =>
    `<button class="cat-chip ${c === currentCategory ? 'active' : ''}" data-cat="${c}">
       ${CATEGORY_NAMES[c] || c}
     </button>`
  ).join('');
  $('categories').querySelectorAll('.cat-chip').forEach(el => {
    el.onclick = () => {
      currentCategory = el.dataset.cat;
      renderCategories();
      renderProducts();
      if (tg) tg.HapticFeedback?.selectionChanged();
    };
  });
}

function renderProducts() {
  const grid = $('products');
  const list = currentCategory === 'all'
    ? products
    : products.filter(p => p.category === currentCategory);

  if (!list.length) {
    grid.innerHTML = '<div class="empty"><div class="empty-icon">🔍</div>Товаров нет</div>';
    return;
  }

  grid.innerHTML = list.map((p, i) => `
    <div class="product" style="animation-delay:${i * 30}ms">
      <img class="product-img" src="${p.image || PLACEHOLDER_IMG}"
           onerror="this.src='${PLACEHOLDER_IMG}'" alt="${escapeHtml(p.name)}">
      <div class="product-info">
        <div class="product-name">${escapeHtml(p.name || '')}</div>
        <div class="product-flavors">${escapeHtml(p.flavors || '')}</div>
        <div class="product-bottom">
          <div class="product-price">${money(p.price)}</div>
          <button class="add-btn" data-add="${p.id}">+</button>
        </div>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('[data-add]').forEach(btn => {
    btn.onclick = () => addToCart(btn.dataset.add);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

// ---------- CART ----------
function cartItems() {
  return Object.entries(cart)
    .map(([id, qty]) => {
      const p = products.find(x => String(x.id) === id);
      return p ? { ...p, qty } : null;
    })
    .filter(Boolean);
}

function cartTotal() {
  return cartItems().reduce((s, i) => s + i.price * i.qty, 0);
}

function cartCount() {
  return Object.values(cart).reduce((a, b) => a + b, 0);
}

function saveCart() {
  localStorage.setItem('vapeCart', JSON.stringify(cart));
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  updateFab();
  if (tg) tg.HapticFeedback?.impactOccurred('light');
  showToast('Добавлено в корзину');
  if ($('cartSheet').classList.contains('open')) renderCart();
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  updateFab();
  renderCart();
  if (tg) tg.HapticFeedback?.selectionChanged();
}

function updateFab() {
  const total = cartTotal();
  const count = cartCount();
  $('cartTotal').textContent = money(total);
  $('cartBadge').textContent = count;
  $('cartFab').classList.toggle('visible', count > 0);
}

function renderCart() {
  const items = cartItems();
  const box = $('cartItems');
  if (!items.length) {
    box.innerHTML = '<div class="cart-empty"><div class="cart-empty-icon">🛒</div>Корзина пуста</div>';
    $('cartFinal').textContent = money(0);
    $('checkoutBtn').disabled = true;
    return;
  }
  box.innerHTML = items.map(i => `
    <div class="cart-item">
      <img class="cart-item-img" src="${i.image || PLACEHOLDER_IMG}"
           onerror="this.src='${PLACEHOLDER_IMG}'" alt="">
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(i.name)}</div>
        <div class="cart-item-price">${money(i.price)} × ${i.qty}</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" data-qty="${i.id}" data-d="-1">−</button>
        <span class="qty-val">${i.qty}</span>
        <button class="qty-btn" data-qty="${i.id}" data-d="1">+</button>
      </div>
    </div>
  `).join('');

  box.querySelectorAll('[data-qty]').forEach(b => {
    b.onclick = () => changeQty(b.dataset.qty, Number(b.dataset.d));
  });

  $('cartFinal').textContent = money(cartTotal());
  $('checkoutBtn').disabled = false;
}

// ---------- MODAL ----------
function openCart() {
  renderCart();
  $('overlay').classList.add('open');
  $('cartSheet').classList.add('open');
}
function closeCart() {
  $('overlay').classList.remove('open');
  $('cartSheet').classList.remove('open');
}

// ---------- ORDER ----------
async function placeOrder() {
  const items = cartItems().map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty }));
  if (!items.length) return;

  const user = tg?.initDataUnsafe?.user || {};
  const userName = user.username || user.first_name || 'Гость';
  const userId = user.id || 0;

  $('checkoutBtn').disabled = true;
  $('checkoutBtn').textContent = 'Отправляю…';

  try {
    const url = `${CONFIG.API_URL}?action=order` +
      `&items=${encodeURIComponent(JSON.stringify(items))}` +
      `&userId=${userId}` +
      `&userName=${encodeURIComponent(userName)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) throw new Error('fail');

    cart = {};
    saveCart();
    updateFab();
    closeCart();
    showToast('✅ Заказ отправлен!');
    if (tg) {
      tg.HapticFeedback?.notificationOccurred('success');
      setTimeout(() => tg.close(), 1500);
    }
  } catch (e) {
    showToast('❌ Ошибка, попробуйте ещё');
    $('checkoutBtn').disabled = false;
    $('checkoutBtn').textContent = 'Оформить заказ';
  }
}

// ---------- TOAST ----------
let toastTimer;
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- BIND ----------
function bindEvents() {
  $('cartFab').onclick = openCart;
  $('closeCart').onclick = closeCart;
  $('overlay').onclick = closeCart;
  $('checkoutBtn').onclick = placeOrder;
}

// ---------- START ----------
initTelegram();
bindEvents();
updateFab();
loadProducts();
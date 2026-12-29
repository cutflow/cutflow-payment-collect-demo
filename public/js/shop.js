const CART_KEY = 'cutflow-shop-cart';
const LEGACY_CART_KEY = 'olmo-cart';
const LANG_KEY = 'cutflow-shop-lang';

const TRANSLATIONS = {
  en: {
    titleHome: 'Cutflow Shop · objects for the home',
    titleProduct: 'Product · Cutflow Shop',
    titleCart: 'Cart · Cutflow Shop',
    titleOrder: 'Order · Cutflow Shop',
    navCatalog: 'Catalog',
    navWorkshop: 'Workshop',
    cart: 'Cart',
    language: 'Language',
    breadcrumb: 'Breadcrumb',
    backToCatalog: '← Catalog',
    heroKicker: 'Winter collection',
    heroTitle: 'Quiet objects for a house with light.',
    heroLead: 'Stoneware, linen, brass, and wool. Handmade pieces for everyday life.',
    viewCatalog: 'View catalog',
    meetWorkshop: 'Meet the workshop',
    heroAlt: 'Bright living room with a linen sofa and oak table',
    catalogKicker: 'Catalog',
    catalogTitle: 'Nine pieces for everyday life.',
    catalogLead: 'Fine materials, simple forms, and few units of each piece.',
    workshopAlt: 'Workshop table with ceramic pieces',
    workshopKicker: 'The workshop',
    workshopTitle: 'Made slowly.',
    workshopLead:
      'We work with small workshops that turn, weave, and polish each piece by hand. That is why no two come out the same: the tone, grain, and texture change a little on each one.',
    footerTagline: 'Objects for the home, made by hand.',
    requestFailed: 'Could not complete the request',
    removeOne: 'Remove one',
    addOne: 'Add one',
    addToCart: 'Add to cart',
    added: 'Added',
    missingProduct: 'Missing product.',
    workshopPiece: 'Workshop piece',
    handmade: 'Handmade in a small workshop.',
    textureVaries: 'Tone and texture vary slightly from piece to piece.',
    cartEmpty: 'Your cart is empty.',
    cartEmptyLead: 'Choose something from the catalog to get started.',
    piece: 'piece',
    pieces: 'pieces',
    yourCart: 'Your cart',
    quantity: 'Quantity',
    remove: 'Remove',
    continueShopping: 'Continue shopping',
    summary: 'Summary',
    subtotal: 'Subtotal',
    tax: 'Tax',
    total: 'Total',
    checkout: 'Go to checkout',
    pending: 'Pending',
    processing: 'Processing',
    paid: 'Paid',
    cancelled: 'Cancelled',
    missingOrder: 'Missing order.',
    orderKicker: 'Order {id}',
    thanksPaid: 'Thank you, payment received',
    orderStatus: 'Order status',
    quantityLine: 'Quantity {qty}',
    cardFallback: 'card',
    paidWith: 'Paid with {card}',
    continuePayment: 'Continue payment',
    cancelOrder: 'Cancel order',
    orderPolls: 'This page updates on its own when payment is confirmed.',
  },
  es: {
    titleHome: 'Cutflow Shop · objetos para la casa',
    titleProduct: 'Producto · Cutflow Shop',
    titleCart: 'Carrito · Cutflow Shop',
    titleOrder: 'Pedido · Cutflow Shop',
    navCatalog: 'Catálogo',
    navWorkshop: 'Taller',
    cart: 'Carrito',
    language: 'Idioma',
    breadcrumb: 'Ruta',
    backToCatalog: '← Catálogo',
    heroKicker: 'Colección de invierno',
    heroTitle: 'Objetos quietos para una casa con luz.',
    heroLead: 'Gres, lino, latón y lana. Piezas hechas a mano para acompañar el día a día.',
    viewCatalog: 'Ver catálogo',
    meetWorkshop: 'Conoce el taller',
    heroAlt: 'Sala luminosa con sofá de lino y mesa de roble',
    catalogKicker: 'Catálogo',
    catalogTitle: 'Nueve piezas para el día a día.',
    catalogLead: 'Materiales nobles, formas sencillas y pocas unidades de cada pieza.',
    workshopAlt: 'Mesa de taller con piezas de cerámica',
    workshopKicker: 'El taller',
    workshopTitle: 'Hecho despacio.',
    workshopLead:
      'Trabajamos con pequeños talleres que tornean, tejen y pulen cada pieza a mano. Por eso ninguna sale igual a otra: el tono, la veta y la textura cambian un poco en cada una.',
    footerTagline: 'Objetos para la casa, hechos a mano.',
    requestFailed: 'No se pudo completar la solicitud',
    removeOne: 'Quitar uno',
    addOne: 'Agregar uno',
    addToCart: 'Agregar al carrito',
    added: 'Agregado',
    missingProduct: 'Falta el producto.',
    workshopPiece: 'Pieza de taller',
    handmade: 'Hecha a mano en un taller pequeño.',
    textureVaries: 'El tono y la textura varían un poco entre piezas.',
    cartEmpty: 'Tu carrito está vacío.',
    cartEmptyLead: 'Elige algo del catálogo para empezar.',
    piece: 'pieza',
    pieces: 'piezas',
    yourCart: 'Tu carrito',
    quantity: 'Cantidad',
    remove: 'Quitar',
    continueShopping: 'Seguir comprando',
    summary: 'Resumen',
    subtotal: 'Subtotal',
    tax: 'Impuesto',
    total: 'Total',
    checkout: 'Ir a pagar',
    pending: 'Pendiente',
    processing: 'Procesando',
    paid: 'Pagado',
    cancelled: 'Cancelado',
    missingOrder: 'Falta el pedido.',
    orderKicker: 'Pedido {id}',
    thanksPaid: 'Gracias, pago recibido',
    orderStatus: 'Estado del pedido',
    quantityLine: 'Cantidad {qty}',
    cardFallback: 'tarjeta',
    paidWith: 'Pagado con {card}',
    continuePayment: 'Continuar el pago',
    cancelOrder: 'Cancelar pedido',
    orderPolls: 'Esta página se actualiza sola cuando se confirma el pago.',
  },
};

let shopConfig = {taxRate: 0.18, currency: 'usd'};
let lang = readLang();
let orderTimer = null;

function readLang() {
  const stored = localStorage.getItem(LANG_KEY);
  return stored === 'es' || stored === 'en' ? stored : 'en';
}

function t(key, vars) {
  let text = TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, value);
    }
  }
  return text;
}

function productName(product) {
  return lang === 'es' ? product.nameEs || product.name : product.name;
}

function productSummary(product) {
  return lang === 'es' ? product.summaryEs || product.summary : product.summary;
}

function money(value) {
  const locale = lang === 'es' ? 'es-DO' : 'en-US';
  const amount = Number(value || 0).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `$${amount}`;
}

function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    el.alt = t(el.getAttribute('data-i18n-alt'));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    const active = btn.getAttribute('data-lang') === lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function setLang(next) {
  if (next !== 'en' && next !== 'es') {
    return;
  }
  lang = next;
  localStorage.setItem(LANG_KEY, lang);
  applyI18n();
  renderPage();
}

async function loadConfig() {
  shopConfig = await getJson('/api/config');
  return shopConfig;
}

function readCart() {
  try {
    const raw = localStorage.getItem(CART_KEY) || localStorage.getItem(LEGACY_CART_KEY) || '[]';
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (ex) {
    return [];
  }
}

function writeCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  localStorage.removeItem(LEGACY_CART_KEY);
  updateCartCount();
}

function cartCount() {
  return readCart().reduce((sum, line) => sum + Number(line.qty || 0), 0);
}

function updateCartCount() {
  const badge = document.querySelector('[data-cart-count]');
  if (badge) {
    badge.textContent = String(cartCount());
  }
}

function addToCart(id, qty) {
  const cart = readCart();
  const existing = cart.find((line) => line.id === id);
  const nextQty = Math.min(20, (existing ? existing.qty : 0) + qty);
  if (existing) {
    existing.qty = nextQty;
  } else {
    cart.push({id, qty: nextQty});
  }
  writeCart(cart);
}

function setQty(id, qty) {
  const cart = readCart()
    .map((line) => (line.id === id ? {...line, qty} : line))
    .filter((line) => line.qty > 0);
  writeCart(cart);
}

async function getJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Accept-Language': lang,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || t('requestFailed'));
  }
  return data;
}

function stepper(attrs) {
  return `
    <div class="stepper">
      <button type="button" data-step="-1" ${attrs} aria-label="${t('removeOne')}">−</button>
      <input class="qty" data-qty ${attrs} type="number" min="1" max="20" value="1">
      <button type="button" data-step="1" ${attrs} aria-label="${t('addOne')}">+</button>
    </div>
  `;
}

function productCard(product) {
  const href = `/product.html?id=${encodeURIComponent(product.id)}`;
  const name = productName(product);
  return `
    <article class="card">
      <a class="card-photo" href="${href}">
        <img src="${product.image}" alt="${name}">
      </a>
      <div class="card-body">
        <div class="card-meta">
          <h3><a href="${href}">${name}</a></h3>
          <p class="price">${money(product.price)}</p>
        </div>
        <p class="summary">${productSummary(product)}</p>
        <button class="text-btn" type="button" data-add="${product.id}">${t('addToCart')}</button>
      </div>
    </article>
  `;
}

async function renderHome() {
  const grid = document.querySelector('[data-products]');
  const products = await getJson('/api/products');
  grid.innerHTML = products.map(productCard).join('');
}

async function renderProduct() {
  const id = new URLSearchParams(location.search).get('id');
  const root = document.querySelector('[data-product]');
  if (!id) {
    root.innerHTML = `<p class="notice error">${t('missingProduct')}</p>`;
    return;
  }
  try {
    const product = await getJson(`/api/products/${encodeURIComponent(id)}`);
    const name = productName(product);
    document.title = `${name} · Cutflow Shop`;
    root.innerHTML = `
      <figure class="product-photo">
        <img src="${product.image}" alt="${name}">
      </figure>
      <div class="product-copy">
        <p class="kicker">${t('workshopPiece')}</p>
        <h1>${name}</h1>
        <p class="price">${money(product.price)}</p>
        <p class="lead">${productSummary(product)}</p>
        <div class="actions">
          ${stepper('')}
          <button class="btn" type="button" data-add="${product.id}">${t('addToCart')}</button>
        </div>
        <ul class="detail-list">
          <li>${t('handmade')}</li>
          <li>${t('textureVaries')}</li>
        </ul>
      </div>
    `;
  } catch (ex) {
    root.innerHTML = `<p class="notice error">${ex.message}</p>`;
  }
}

async function renderCart() {
  const root = document.querySelector('[data-cart]');
  const cart = readCart();
  if (cart.length === 0) {
    root.innerHTML = `
      <div class="empty">
        <p class="kicker">${t('cart')}</p>
        <h1>${t('cartEmpty')}</h1>
        <p class="lead">${t('cartEmptyLead')}</p>
        <div class="actions">
          <a class="btn" href="/#catalogo">${t('viewCatalog')}</a>
        </div>
      </div>
    `;
    return;
  }
  const [products, config] = await Promise.all([
    getJson('/api/products'),
    loadConfig(),
  ]);
  const lines = cart
    .map((line) => {
      const product = products.find((item) => item.id === line.id);
      return product ? {...product, qty: line.qty, lineTotal: product.price * line.qty} : null;
    })
    .filter(Boolean);
  const amount = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const tax = Math.round(amount * config.taxRate * 100) / 100;
  const total = Math.round((amount + tax) * 100) / 100;
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  root.innerHTML = `
    <div class="page-head">
      <p class="kicker">${count} ${count === 1 ? t('piece') : t('pieces')}</p>
      <h1>${t('yourCart')}</h1>
    </div>
    <div class="cart-layout">
      <div>
        <div class="cart-lines">
          ${lines
            .map((line) => {
              const href = `/product.html?id=${encodeURIComponent(line.id)}`;
              const name = productName(line);
              return `
              <div class="cart-item">
                <a class="thumb" href="${href}"><img src="${line.image}" alt="${name}"></a>
                <div>
                  <h3><a href="${href}">${name}</a></h3>
                  <p class="unit">${money(line.price)}</p>
                  <div class="controls">
                    <div class="stepper small">
                      <button type="button" data-step="-1" data-qty-id="${line.id}" aria-label="${t('removeOne')}">−</button>
                      <input class="qty" data-qty-id="${line.id}" type="number" min="0" max="20" value="${line.qty}" aria-label="${t('quantity')}">
                      <button type="button" data-step="1" data-qty-id="${line.id}" aria-label="${t('addOne')}">+</button>
                    </div>
                    <button class="text-btn subtle" type="button" data-remove="${line.id}">${t('remove')}</button>
                  </div>
                </div>
                <p class="price">${money(line.lineTotal)}</p>
              </div>
            `;
            })
            .join('')}
        </div>
        <p class="continue"><a class="text-btn" href="/#catalogo">${t('continueShopping')}</a></p>
      </div>
      <aside class="cart-summary">
        <h2>${t('summary')}</h2>
        <div class="totals">
          <div class="row"><span>${t('subtotal')}</span><span>${money(amount)}</span></div>
          <div class="row"><span>${t('tax')}</span><span>${money(tax)}</span></div>
          <div class="row total"><span>${t('total')}</span><span>${money(total)}</span></div>
        </div>
        <button class="btn block" type="button" data-checkout>${t('checkout')}</button>
        <p class="notice error" data-error hidden></p>
      </aside>
    </div>
  `;
}

function statusLabel(status) {
  const labels = {
    pending: t('pending'),
    processing: t('processing'),
    paid: t('paid'),
    cancelled: t('cancelled'),
  };
  return labels[status] || status;
}

async function renderOrder() {
  const id = new URLSearchParams(location.search).get('id');
  const root = document.querySelector('[data-order]');
  if (orderTimer) {
    clearInterval(orderTimer);
    orderTimer = null;
  }
  if (!id) {
    root.innerHTML = `<p class="notice error">${t('missingOrder')}</p>`;
    return;
  }

  let products = [];

  async function paint() {
    const order = await getJson(`/api/orders/${encodeURIComponent(id)}`);
    if (order.status === 'paid') {
      writeCart([]);
    }
    const method = order.transaction?.paymentMethod;
    const card = method?.last4
      ? `${method.brand || t('cardFallback')} ···· ${method.last4}`
      : '';
    root.innerHTML = `
      <p class="kicker">${t('orderKicker', {id: order.id})}</p>
      <h1>${order.status === 'paid' ? t('thanksPaid') : t('orderStatus')}</h1>
      <p class="status ${order.status}">${statusLabel(order.status)}</p>
      ${order.items
        .map((line) => {
          const product = products.find((item) => item.id === line.id);
          const name = product ? productName(product) : line.name;
          return `
          <div class="cart-item">
            <span class="thumb"><img src="${line.image}" alt="${name}"></span>
            <div>
              <h3>${name}</h3>
              <p class="unit">${t('quantityLine', {qty: line.qty})}</p>
            </div>
            <p class="price">${money(line.lineTotal)}</p>
          </div>
        `;
        })
        .join('')}
      <div class="totals">
        <div class="row"><span>${t('subtotal')}</span><span>${money(order.amount)}</span></div>
        <div class="row"><span>${t('tax')}</span><span>${money(order.tax)}</span></div>
        <div class="row total"><span>${t('total')}</span><span>${money(order.total)}</span></div>
      </div>
      ${card ? `<p class="muted">${t('paidWith', {card})}</p>` : ''}
      ${
        order.status === 'pending' || order.status === 'processing'
          ? `<div class="actions">
              ${order.checkoutUrl && order.status === 'pending' ? `<a class="btn" href="${order.checkoutUrl}">${t('continuePayment')}</a>` : ''}
              ${order.status === 'pending' ? `<button class="btn secondary" type="button" data-cancel>${t('cancelOrder')}</button>` : ''}
            </div>
            <p class="muted">${t('orderPolls')}</p>`
          : ''
      }
    `;
    return order.status;
  }

  try {
    products = await getJson('/api/products');
    let status = await paint();
    orderTimer = setInterval(async () => {
      try {
        status = await paint();
        if (status === 'paid' || status === 'cancelled') {
          clearInterval(orderTimer);
          orderTimer = null;
        }
      } catch (ex) {
        clearInterval(orderTimer);
        orderTimer = null;
        root.innerHTML = `<p class="notice error">${ex.message}</p>`;
      }
    }, 2000);
  } catch (ex) {
    root.innerHTML = `<p class="notice error">${ex.message}</p>`;
  }
}

async function checkout() {
  const button = document.querySelector('[data-checkout]');
  const errorBox = document.querySelector('[data-error]');
  button.disabled = true;
  errorBox.hidden = true;
  try {
    const result = await getJson('/api/checkout', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({items: readCart()}),
    });
    location.href = result.checkoutUrl;
  } catch (ex) {
    button.disabled = false;
    errorBox.hidden = false;
    errorBox.textContent = ex.message;
  }
}

async function cancelOrder() {
  const id = new URLSearchParams(location.search).get('id');
  await getJson(`/api/orders/${encodeURIComponent(id)}/cancel`, {method: 'POST'});
  location.reload();
}

function changeQtyInput(input, delta) {
  const next = Math.max(Number(input.min || 0), Math.min(20, (Number(input.value) || 0) + delta));
  input.value = String(next);
  const cartId = input.getAttribute('data-qty-id');
  if (cartId) {
    setQty(cartId, next);
    renderCart();
  }
}

function renderPage() {
  const page = document.body.getAttribute('data-page');
  if (page === 'home') {
    renderHome().catch((ex) => {
      document.querySelector('[data-products]').innerHTML = `<p class="notice error">${ex.message}</p>`;
    });
  }
  if (page === 'product') {
    renderProduct();
  }
  if (page === 'cart') {
    renderCart();
  }
  if (page === 'order') {
    renderOrder();
  }
}

document.addEventListener('click', (event) => {
  const langBtn = event.target.closest('[data-lang]');
  if (langBtn) {
    setLang(langBtn.getAttribute('data-lang'));
    return;
  }
  const step = event.target.closest('[data-step]');
  if (step) {
    const stepperBox = step.closest('.stepper');
    const input = stepperBox && stepperBox.querySelector('.qty');
    if (input) {
      changeQtyInput(input, Number(step.getAttribute('data-step')));
    }
    return;
  }
  const remove = event.target.closest('[data-remove]');
  if (remove) {
    setQty(remove.getAttribute('data-remove'), 0);
    renderCart();
    return;
  }
  const add = event.target.closest('[data-add]');
  if (add) {
    const qtyInput = document.querySelector('[data-qty]');
    const qty = qtyInput ? Number(qtyInput.value) || 1 : 1;
    addToCart(add.getAttribute('data-add'), qty);
    add.textContent = t('added');
    setTimeout(() => {
      add.textContent = t('addToCart');
    }, 900);
  }
  if (event.target.closest('[data-checkout]')) {
    checkout();
  }
  if (event.target.closest('[data-cancel]')) {
    cancelOrder().catch((ex) => {
      alert(ex.message);
    });
  }
});

document.addEventListener('change', (event) => {
  const input = event.target.closest('[data-qty-id]');
  if (!input || input.tagName !== 'INPUT') {
    return;
  }
  setQty(input.getAttribute('data-qty-id'), Number(input.value) || 0);
  renderCart();
});

applyI18n();
updateCartCount();
renderPage();

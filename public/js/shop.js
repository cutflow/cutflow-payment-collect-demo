const CART_KEY = 'cutflow-shop-cart';
const LEGACY_CART_KEY = 'olmo-cart';

let shopConfig = {taxRate: 0.18, currency: 'usd'};

function money(value) {
  const amount = Number(value || 0).toLocaleString('es-DO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `$${amount}`;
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

async function getJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'No se pudo completar la solicitud');
  }
  return data;
}

function stepper(attrs) {
  return `
    <div class="stepper">
      <button type="button" data-step="-1" ${attrs} aria-label="Quitar uno">−</button>
      <input class="qty" data-qty ${attrs} type="number" min="1" max="20" value="1">
      <button type="button" data-step="1" ${attrs} aria-label="Agregar uno">+</button>
    </div>
  `;
}

function productCard(product) {
  const href = `/product.html?id=${encodeURIComponent(product.id)}`;
  return `
    <article class="card">
      <a class="card-photo" href="${href}">
        <img src="${product.image}" alt="${product.name}">
      </a>
      <div class="card-body">
        <div class="card-meta">
          <h3><a href="${href}">${product.name}</a></h3>
          <p class="price">${money(product.price)}</p>
        </div>
        <p class="summary">${product.summary}</p>
        <button class="text-btn" type="button" data-add="${product.id}">Agregar al carrito</button>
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
    root.innerHTML = '<p class="notice error">Falta el producto.</p>';
    return;
  }
  try {
    const product = await getJson(`/api/products/${encodeURIComponent(id)}`);
    document.title = `${product.name} · Cutflow Shop`;
    root.innerHTML = `
      <figure class="product-photo">
        <img src="${product.image}" alt="${product.name}">
      </figure>
      <div class="product-copy">
        <p class="kicker">Pieza de taller</p>
        <h1>${product.name}</h1>
        <p class="price">${money(product.price)}</p>
        <p class="lead">${product.summary}</p>
        <div class="actions">
          ${stepper('')}
          <button class="btn" type="button" data-add="${product.id}">Agregar al carrito</button>
        </div>
        <ul class="detail-list">
          <li>Hecha a mano en un taller pequeño.</li>
          <li>El tono y la textura varían un poco entre piezas.</li>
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
        <p class="kicker">Carrito</p>
        <h1>Tu carrito está vacío.</h1>
        <p class="lead">Elige algo del catálogo para empezar.</p>
        <div class="actions">
          <a class="btn" href="/#catalogo">Ver catálogo</a>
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
      <p class="kicker">${count} ${count === 1 ? 'pieza' : 'piezas'}</p>
      <h1>Tu carrito</h1>
    </div>
    <div class="cart-layout">
      <div>
        <div class="cart-lines">
          ${lines
            .map((line) => {
              const href = `/product.html?id=${encodeURIComponent(line.id)}`;
              return `
              <div class="cart-item">
                <a class="thumb" href="${href}"><img src="${line.image}" alt="${line.name}"></a>
                <div>
                  <h3><a href="${href}">${line.name}</a></h3>
                  <p class="unit">${money(line.price)}</p>
                  <div class="controls">
                    <div class="stepper small">
                      <button type="button" data-step="-1" data-qty-id="${line.id}" aria-label="Quitar uno">−</button>
                      <input class="qty" data-qty-id="${line.id}" type="number" min="0" max="20" value="${line.qty}" aria-label="Cantidad">
                      <button type="button" data-step="1" data-qty-id="${line.id}" aria-label="Agregar uno">+</button>
                    </div>
                    <button class="text-btn subtle" type="button" data-remove="${line.id}">Quitar</button>
                  </div>
                </div>
                <p class="price">${money(line.lineTotal)}</p>
              </div>
            `;
            })
            .join('')}
        </div>
        <p class="continue"><a class="text-btn" href="/#catalogo">Seguir comprando</a></p>
      </div>
      <aside class="cart-summary">
        <h2>Resumen</h2>
        <div class="totals">
          <div class="row"><span>Subtotal</span><span>${money(amount)}</span></div>
          <div class="row"><span>Impuesto</span><span>${money(tax)}</span></div>
          <div class="row total"><span>Total</span><span>${money(total)}</span></div>
        </div>
        <button class="btn block" type="button" data-checkout>Ir a pagar</button>
        <p class="notice error" data-error hidden></p>
      </aside>
    </div>
  `;
}

function statusLabel(status) {
  const labels = {
    pending: 'Pendiente',
    processing: 'Procesando',
    paid: 'Pagado',
    cancelled: 'Cancelado',
  };
  return labels[status] || status;
}

async function renderOrder() {
  const id = new URLSearchParams(location.search).get('id');
  const root = document.querySelector('[data-order]');
  if (!id) {
    root.innerHTML = '<p class="notice error">Falta el pedido.</p>';
    return;
  }

  async function paint() {
    const order = await getJson(`/api/orders/${encodeURIComponent(id)}`);
    if (order.status === 'paid') {
      writeCart([]);
    }
    const method = order.transaction?.paymentMethod;
    const card = method?.last4
      ? `${method.brand || 'tarjeta'} ···· ${method.last4}`
      : '';
    root.innerHTML = `
      <p class="kicker">Pedido ${order.id}</p>
      <h1>${order.status === 'paid' ? 'Gracias, pago recibido' : 'Estado del pedido'}</h1>
      <p class="status ${order.status}">${statusLabel(order.status)}</p>
      ${order.items
        .map(
          (line) => `
          <div class="cart-item">
            <span class="thumb"><img src="${line.image}" alt="${line.name}"></span>
            <div>
              <h3>${line.name}</h3>
              <p class="unit">Cantidad ${line.qty}</p>
            </div>
            <p class="price">${money(line.lineTotal)}</p>
          </div>
        `,
        )
        .join('')}
      <div class="totals">
        <div class="row"><span>Subtotal</span><span>${money(order.amount)}</span></div>
        <div class="row"><span>Impuesto</span><span>${money(order.tax)}</span></div>
        <div class="row total"><span>Total</span><span>${money(order.total)}</span></div>
      </div>
      ${card ? `<p class="muted">Pagado con ${card}</p>` : ''}
      ${
        order.status === 'pending' || order.status === 'processing'
          ? `<div class="actions">
              ${order.checkoutUrl && order.status === 'pending' ? `<a class="btn" href="${order.checkoutUrl}">Continuar el pago</a>` : ''}
              ${order.status === 'pending' ? '<button class="btn secondary" type="button" data-cancel>Cancelar pedido</button>' : ''}
            </div>
            <p class="muted">Esta página se actualiza sola cuando se confirma el pago.</p>`
          : ''
      }
    `;
    return order.status;
  }

  try {
    let status = await paint();
    const timer = setInterval(async () => {
      try {
        status = await paint();
        if (status === 'paid' || status === 'cancelled') {
          clearInterval(timer);
        }
      } catch (ex) {
        clearInterval(timer);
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

document.addEventListener('click', (event) => {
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
    add.textContent = 'Agregado';
    setTimeout(() => {
      add.textContent = 'Agregar al carrito';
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

updateCartCount();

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

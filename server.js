/**
 * Demo shop. Static HTML/CSS/JS plus a small Node server that
 * keeps the Cutflow access key off the browser and stores orders in JSON.
 */

const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const {URL} = require('url');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PRODUCTS_FILE = path.join(ROOT, 'data', 'products.json');
const ORDERS_FILE = path.join(ROOT, 'data', 'orders.json');

const PORT = Number(process.env.PORT) || 4173;
const CUTFLOW_API = (process.env.CUTFLOW_API || 'https://api.cutflow.app/v1').replace(
  /\/$/,
  '',
);
const ACCESS_KEY = process.env.CUTFLOW_ACCESS_KEY || '';
const WEBHOOK_SECRET = process.env.CUTFLOW_WEBHOOK_SECRET || '';
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`).replace(
  /\/$/,
  '',
);
const TAX_RATE = Number(process.env.TAX_RATE);
const taxRate = Number.isFinite(TAX_RATE) && TAX_RATE >= 0 ? TAX_RATE : 0.18;
const CURRENCY_CODES = new Set(['usd', 'cad', 'dop', 'eur']);
const currencyEnv = String(process.env.CURRENCY || 'usd').toLowerCase();
const currency = CURRENCY_CODES.has(currencyEnv) ? currencyEnv : 'usd';

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

const MESSAGES = {
  en: {
    missingAccessKey: 'Missing CUTFLOW_ACCESS_KEY on the server',
    cutflowUnreachable: 'Could not connect to Cutflow',
    invalidAccessKey: 'The Cutflow access key is not valid',
  },
  es: {
    missingAccessKey: 'Falta CUTFLOW_ACCESS_KEY en el servidor',
    cutflowUnreachable: 'No se pudo conectar con Cutflow',
    invalidAccessKey: 'El access key de Cutflow no es válido',
  },
};

let writeQueue = Promise.resolve();

function money(value) {
  return Math.round(Number(value) * 100) / 100;
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (ex) {
    return fallback;
  }
}

function writeJson(file, value) {
  writeQueue = writeQueue.then(
    () =>
      new Promise((resolve, reject) => {
        fs.writeFile(file, `${JSON.stringify(value, null, 2)}\n`, (err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      }),
  );
  return writeQueue;
}

function products() {
  return readJson(PRODUCTS_FILE, []);
}

function orders() {
  return readJson(ORDERS_FILE, []);
}

function findProduct(id) {
  return products().find((item) => item.id === id) || null;
}

function findOrder(id) {
  return orders().find((item) => item.id === id) || null;
}

function findOrderByPaymentCode(paymentCode) {
  return orders().find((item) => item.paymentCode === paymentCode) || null;
}

async function saveOrder(order) {
  const list = orders();
  const index = list.findIndex((item) => item.id === order.id);
  if (index === -1) {
    list.push(order);
  } else {
    list[index] = order;
  }
  await writeJson(ORDERS_FILE, list);
  return order;
}

function send(res, status, body, headers) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type':
      typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    ...headers,
  });
  res.end(payload);
}

function sendJson(res, status, body) {
  send(res, status, body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const relative = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.normalize(path.join(PUBLIC_DIR, relative));
  const prefix = PUBLIC_DIR.endsWith(path.sep) ? PUBLIC_DIR : `${PUBLIC_DIR}${path.sep}`;
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(prefix)) {
    return null;
  }
  return resolved;
}

function serveStatic(req, res, urlPath) {
  const filePath = safePublicPath(urlPath);
  if (!filePath) {
    send(res, 403, 'forbidden');
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      send(res, 404, 'not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {'Content-Type': MIME[ext] || 'application/octet-stream'});
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

function requestLang(req) {
  return String(req.headers['accept-language'] || '')
    .toLowerCase()
    .startsWith('es')
    ? 'es'
    : 'en';
}

function shopMessage(lang, key) {
  return (MESSAGES[lang] || MESSAGES.en)[key];
}

async function cutflow(method, apiPath, body, lang) {
  const locale = lang === 'es' ? 'es' : 'en';
  if (!ACCESS_KEY) {
    const error = new Error(shopMessage(locale, 'missingAccessKey'));
    error.status = 500;
    throw error;
  }
  let response;
  try {
    response = await fetch(`${CUTFLOW_API}${apiPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${ACCESS_KEY}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (ex) {
    const error = new Error(shopMessage(locale, 'cutflowUnreachable'));
    error.status = 502;
    error.details = ex.cause?.code || ex.message;
    throw error;
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (ex) {
    data = {message: text};
  }
  if (!response.ok) {
    const fallback = data?.message || 'Cutflow request failed';
    const message =
      response.status === 401
        ? shopMessage(locale, 'invalidAccessKey')
        : fallback;
    const error = new Error(message);
    error.status = response.status;
    error.details = data;
    throw error;
  }
  return data;
}

function isPublicBaseUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname;
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      host !== '::1'
    );
  } catch (ex) {
    return false;
  }
}

async function registerHooks() {
  if (!ACCESS_KEY || !isPublicBaseUrl(PUBLIC_BASE_URL)) {
    console.log(
      'Hooks not registered. Set a public PUBLIC_BASE_URL and CUTFLOW_ACCESS_KEY. The order page still polls retrieve.',
    );
    return;
  }
  const webhookUrl = `${PUBLIC_BASE_URL}/webhooks/cutflow`;
  const callbackUrl = `${PUBLIC_BASE_URL}/paid`;
  let hooks = null;
  try {
    const listed = await cutflow('GET', '/payment-collect/hooks');
    hooks = Array.isArray(listed?.hooks) ? listed.hooks : [];
  } catch (ex) {
    console.error('Could not list Cutflow hooks', ex.details || ex.message);
  }
  const hasHook = (type, url) =>
    Array.isArray(hooks) &&
    hooks.some((hook) => hook.type === type && hook.url === url);
  try {
    if (hasHook('webhook', webhookUrl)) {
      console.log('Cutflow webhook already registered');
    } else {
      await cutflow('POST', '/payment-collect/hooks', {
        type: 'webhook',
        url: webhookUrl,
        secret: WEBHOOK_SECRET || undefined,
      });
      console.log('Registered Cutflow webhook');
    }
    if (hasHook('callback', callbackUrl)) {
      console.log('Cutflow callback already registered');
    } else {
      await cutflow('POST', '/payment-collect/hooks', {
        type: 'callback',
        url: callbackUrl,
      });
      console.log('Registered Cutflow callback');
    }
  } catch (ex) {
    console.error('Could not register Cutflow hooks', ex.details || ex.message);
  }
}

function cartLines(input) {
  if (!Array.isArray(input) || input.length === 0) {
    return null;
  }
  const lines = [];
  for (const row of input) {
    const product = findProduct(row?.id);
    const qty = Number(row?.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      return null;
    }
    lines.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      qty,
      lineTotal: money(product.price * qty),
    });
  }
  return lines;
}

function totals(lines) {
  const amount = money(lines.reduce((sum, line) => sum + line.lineTotal, 0));
  const tax = money(amount * taxRate);
  return {amount, tax, total: money(amount + tax)};
}

function publicTransaction(transaction) {
  if (!transaction) {
    return null;
  }
  return {
    amount: transaction.amount,
    authorizationCode: transaction.authorizationCode || null,
    paymentMethod: transaction.paymentMethod
      ? {
          type: transaction.paymentMethod.type || null,
          brand: transaction.paymentMethod.brand || null,
          last4: transaction.paymentMethod.last4 || null,
        }
      : null,
  };
}

function applyLink(order, link) {
  order.status = link.status || order.status;
  order.currency = link.currency || order.currency;
  order.amount = link.amount ?? order.amount;
  order.tax = link.tax ?? order.tax;
  order.total = link.total ?? order.total;
  if (link.transaction) {
    order.transaction = publicTransaction(link.transaction);
  }
  order.updatedAt = new Date().toISOString();
}

async function refreshOrder(order, lang) {
  if (!order.paymentCode || order.status === 'paid' || order.status === 'cancelled') {
    return order;
  }
  try {
    const link = await cutflow(
      'GET',
      `/payment-collect/requests/${encodeURIComponent(order.paymentCode)}`,
      undefined,
      lang,
    );
    const previous = order.status;
    applyLink(order, link);
    if (order.status !== previous || link.status === 'paid' || link.status === 'cancelled') {
      await saveOrder(order);
    }
  } catch (ex) {
    console.error('retrieve payment link', ex.details || ex.message);
  }
  return order;
}

function publicOrder(order) {
  return {
    id: order.id,
    status: order.status,
    items: order.items,
    amount: order.amount,
    tax: order.tax,
    total: order.total,
    currency: order.currency,
    paymentCode: order.paymentCode,
    checkoutUrl: order.checkoutUrl,
    transaction: publicTransaction(order.transaction),
    createdAt: order.createdAt,
  };
}

function validSignature(rawBody, header) {
  if (!WEBHOOK_SECRET) {
    return true;
  }
  if (!header || !header.startsWith('sha256=')) {
    return false;
  }
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  const received = header.slice('sha256='.length);
  const left = Buffer.from(expected, 'utf8');
  const right = Buffer.from(received, 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

async function handleApi(req, res, url) {
  const lang = requestLang(req);

  if (req.method === 'GET' && url.pathname === '/api/config') {
    sendJson(res, 200, {taxRate, currency});
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/products') {
    sendJson(res, 200, products());
    return;
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/products/')) {
    const product = findProduct(url.pathname.slice('/api/products/'.length));
    if (!product) {
      sendJson(res, 404, {message: 'product not found'});
      return;
    }
    sendJson(res, 200, product);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/checkout') {
    const raw = await readBody(req);
    let body;
    try {
      body = JSON.parse(raw.toString('utf8') || '{}');
    } catch (ex) {
      sendJson(res, 400, {message: 'invalid json'});
      return;
    }
    const lines = cartLines(body.items);
    if (!lines) {
      sendJson(res, 400, {message: 'cart is empty or invalid'});
      return;
    }
    const price = totals(lines);
    const order = {
      id: `ord_${crypto.randomBytes(6).toString('hex')}`,
      status: 'pending',
      items: lines,
      amount: price.amount,
      tax: price.tax,
      total: price.total,
      currency,
      paymentCode: null,
      checkoutUrl: null,
      transaction: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const link = await cutflow(
        'POST',
        '/payment-collect/requests',
        {
          amount: order.amount,
          tax: order.tax,
          context: order.id,
        },
        lang,
      );
      order.paymentCode = link.paymentCode;
      order.checkoutUrl = link.url;
      applyLink(order, link);
      await saveOrder(order);
      sendJson(res, 200, {
        orderId: order.id,
        checkoutUrl: order.checkoutUrl,
      });
    } catch (ex) {
      console.error('create payment link', ex.details || ex.message);
      sendJson(res, ex.status || 500, {message: ex.message});
    }
    return;
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/orders/')) {
    const order = findOrder(url.pathname.slice('/api/orders/'.length));
    if (!order) {
      sendJson(res, 404, {message: 'order not found'});
      return;
    }
    sendJson(res, 200, publicOrder(await refreshOrder(order, lang)));
    return;
  }

  const isCancel =
    req.method === 'POST' &&
    url.pathname.startsWith('/api/orders/') &&
    url.pathname.endsWith('/cancel');
  if (isCancel) {
    const orderId = url.pathname.slice('/api/orders/'.length, -'/cancel'.length);
    const order = findOrder(orderId);
    if (!order) {
      sendJson(res, 404, {message: 'order not found'});
      return;
    }
    if (!order.paymentCode) {
      sendJson(res, 400, {message: 'order has no payment link'});
      return;
    }
    try {
      const link = await cutflow(
        'POST',
        `/payment-collect/requests/${encodeURIComponent(order.paymentCode)}/cancel`,
        undefined,
        lang,
      );
      applyLink(order, link);
      await saveOrder(order);
      sendJson(res, 200, publicOrder(order));
    } catch (ex) {
      sendJson(res, ex.status || 500, {message: ex.message});
    }
    return;
  }

  sendJson(res, 404, {message: 'not found'});
}

async function handleWebhook(req, res) {
  const raw = await readBody(req);
  if (!validSignature(raw, req.headers['x-cutflow-signature'])) {
    sendJson(res, 401, {message: 'invalid signature'});
    return;
  }
  let event;
  try {
    event = JSON.parse(raw.toString('utf8') || '{}');
  } catch (ex) {
    sendJson(res, 400, {message: 'invalid json'});
    return;
  }
  const order =
    (event.context && findOrder(event.context)) ||
    (event.paymentCode && findOrderByPaymentCode(event.paymentCode));
  if (order && (event.status === 'paid' || event.status === 'cancelled')) {
    order.status = event.status;
    order.currency = event.currency || order.currency;
    order.amount = event.amount ?? order.amount;
    order.tax = event.tax ?? order.tax;
    order.total = event.total ?? order.total;
    order.transaction = publicTransaction(event.transaction);
    order.updatedAt = new Date().toISOString();
    await saveOrder(order);
  }
  sendJson(res, 200, {ok: true});
}

function handlePaid(res, url) {
  const orderId = url.searchParams.get('context');
  const paymentCode = url.searchParams.get('paymentCode');
  const order =
    (orderId && findOrder(orderId)) ||
    (paymentCode && findOrderByPaymentCode(paymentCode));
  const target = order ? `/order.html?id=${encodeURIComponent(order.id)}` : '/';
  res.writeHead(302, {Location: target});
  res.end();
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    if (req.method === 'POST' && url.pathname === '/webhooks/cutflow') {
      await handleWebhook(req, res);
      return;
    }
    if (req.method === 'GET' && url.pathname === '/paid') {
      handlePaid(res, url);
      return;
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res, url.pathname);
      return;
    }
    send(res, 405, 'method not allowed');
  } catch (ex) {
    console.error(ex);
    sendJson(res, 500, {message: 'server error'});
  }
});

if (!fs.existsSync(ORDERS_FILE)) {
  fs.writeFileSync(ORDERS_FILE, '[]\n');
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Cutflow Shop listening on http://localhost:${PORT}`);
  registerHooks();
});

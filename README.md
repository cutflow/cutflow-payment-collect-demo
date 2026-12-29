# Cutflow Shop · Payment Collect demo

Sample store in Node.js, HTML, CSS, and JavaScript. It uses no framework and no database: the catalog and orders live in JSON.

The store is in English by default and has an EN/ES language switch.

The browser never sees the access key. The server creates the Cutflow link, the customer pays on the hosted page, and the order is confirmed by webhook, callback, or status polling.

## Run locally

```bash
cp .env.example .env
```

Edit `.env`:

- `CUTFLOW_ACCESS_KEY`: Payment Collect access key, with a merchant assigned.
- `CUTFLOW_API`: `https://api.cutflow.app/v1` in production, or `http://localhost:3000/v1` if Cutflow is running on this machine.
- `PUBLIC_BASE_URL`: public URL of this store. On localhost the hooks are not registered; the order page polls the status.
- `CURRENCY`: currency for prices. For now `usd`.

```bash
npm start
```

Open [http://localhost:4173](http://localhost:4173).

## Docker

```bash
docker build -t cutflow-shop .
docker run --rm -p 4173:3000 \
  -e CUTFLOW_API=https://api.cutflow.app/v1 \
  -e CUTFLOW_ACCESS_KEY=paste-the-access-key \
  -e PUBLIC_BASE_URL=https://your-domain \
  cutflow-shop
```

Cutflow rejects webhooks and callbacks to localhost or private networks. To receive them, publish the store and put that URL in `PUBLIC_BASE_URL`.

## Flow

1. The customer builds a cart.
2. `POST /api/checkout` creates the order and `POST /v1/payment-collect/requests`.
3. The browser opens Cutflow’s `url`.
4. Cutflow redirects to `/paid` and, if there is a public URL, sends `payment-collect-finished`.
5. `/order.html` calls `GET /api/orders/:id`, which in turn calls retrieve if the order is still open.

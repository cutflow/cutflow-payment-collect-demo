# Cutflow Shop · demo de Payment Collect

Tienda de ejemplo en Node.js, HTML, CSS y JavaScript. No usa framework ni base de datos: el catálogo y los pedidos viven en JSON.

El navegador nunca ve el access key. El servidor crea el enlace de Cutflow, el cliente paga en la página hospedada y el pedido se confirma por webhook, callback o consulta de estado.

## Correr en local

```bash
cp .env.example .env
```

Edita `.env`:

- `CUTFLOW_ACCESS_KEY`: access key de Payment Collect, con merchant asignado.
- `CUTFLOW_API`: `https://api.cutflow.app/v1` en producción, o `http://localhost:3000/v1` si Cutflow corre en esta máquina.
- `PUBLIC_BASE_URL`: URL pública de esta tienda. En localhost los hooks no se registran; la página del pedido consulta el estado.
- `CURRENCY`: moneda de los precios. Por ahora `usd`.

```bash
npm start
```

Abre [http://localhost:4173](http://localhost:4173).

## Docker

```bash
docker build -t cutflow-shop .
docker run --rm -p 4173:3000 \
  -e CUTFLOW_API=https://api.cutflow.app/v1 \
  -e CUTFLOW_ACCESS_KEY=pega-el-access-key \
  -e PUBLIC_BASE_URL=https://tu-dominio \
  cutflow-shop
```

Cutflow rechaza webhooks y callbacks hacia localhost o redes privadas. Para recibirlos, publica la tienda y pon esa URL en `PUBLIC_BASE_URL`.

## Flujo

1. El cliente arma el carrito.
2. `POST /api/checkout` crea el pedido y `POST /v1/payment-collect/requests`.
3. El navegador abre `url` de Cutflow.
4. Cutflow redirige a `/paid` y, si hay URL pública, envía `payment-collect-finished`.
5. `/order.html` consulta `GET /api/orders/:id`, que a su vez llama retrieve si el pedido sigue abierto.

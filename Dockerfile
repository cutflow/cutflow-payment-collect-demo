FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY server.js ./
COPY data/products.json ./data/products.json
COPY public ./public

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]

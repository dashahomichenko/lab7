FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000 9229

CMD ["sh", "-c", "node src/server.js --host ${HOST:-0.0.0.0} --port ${PORT:-3000} --cache ${CACHE_DIR:-/app/uploads}"]
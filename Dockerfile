FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
COPY shared ./shared
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/app/data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY server ./server
COPY shared ./shared
COPY src/context/GameContext.js ./src/context/GameContext.js
COPY src/utils/soundEngine.js ./src/utils/soundEngine.js
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["node", "server/index.js"]

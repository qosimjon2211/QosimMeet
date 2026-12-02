# 1-bosqich: Frontend'ni build qilish (devDependencies ham o'rnatiladi)
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/package-lock.json ./client/
COPY server/package.json server/package-lock.json ./server/

RUN npm --prefix client ci --include=dev \
  && npm --prefix server ci --omit=dev

COPY client ./client
RUN npm run build

# 2-bosqich: Faqat kerakli fayllar bilan yengil production server
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY server ./server
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 5000
CMD ["npm", "start"]

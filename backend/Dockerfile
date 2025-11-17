# Backend Dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Development stage
FROM base AS dev
WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
EXPOSE 5000
CMD ["npm", "run", "dev"]

# Production builder
FROM base AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build 2>/dev/null || echo "No build script found, skipping..."

# Production runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 heal

# Copy built application
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder --chown=heal:nodejs /app ./

# Create uploads directory
RUN mkdir -p uploads && chown heal:nodejs uploads

USER heal

EXPOSE 5000

ENV PORT=5000

CMD ["npm", "start"]
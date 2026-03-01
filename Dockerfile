# WhatsApp Connection Manager
# Node.js + Express API

FROM node:18-alpine

# Labels
LABEL maintainer="Becloud <becloud@toligado.com>"
LABEL description="WhatsApp Connection Manager for SaaS"
LABEL version="1.0.0"

# Working directory
WORKDIR /app

# Install dependencies first (better caching)
COPY package*.json ./
RUN npm ci --only=production

# Copy application code
COPY . .

# Environment
ENV NODE_ENV=production
ENV PORT=3000

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Non-root user
USER node

# Start application
CMD ["node", "server.js"]

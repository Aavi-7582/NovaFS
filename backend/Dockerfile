# Multi-stage Dockerfile for backend

# Build stage
FROM node:20-alpine AS build
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --silent
COPY . .
# No build step for pure Node server, but this stage ensures deps are installed

# Production stage
FROM node:20-alpine AS prod
WORKDIR /usr/src/app
# Create non-root user for better security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy only what is needed from build stage
COPY --from=build /usr/src/app/node_modules ./node_modules
COPY --from=build /usr/src/app/src ./src
COPY --from=build /usr/src/app/package.json ./package.json

# Ensure storage directories exist (may be overridden by volumes)
RUN mkdir -p /usr/src/app/uploads && chown -R appuser:appgroup /usr/src/app

USER appuser
ENV NODE_ENV=production
EXPOSE 5000
CMD [ "node", "src/server.js" ]

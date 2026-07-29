# Use the official Node.js slim image instead of a full Ubuntu install
# This drops image size from ~1GB+ to under 200MB
FROM node:18-slim

# Set a working directory inside the container
WORKDIR /app

# Copy dependency files first (layer caching optimization)
# If source code changes but package.json doesn't, npm install is skipped on rebuild
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy application source code
COPY app.js server.js ./

# Run as non-root user for security
# The 'node' user is built into the official Node.js image
USER node

# Document the port this container listens on
EXPOSE 8000

# Start the application
ENTRYPOINT ["node", "server.js"]
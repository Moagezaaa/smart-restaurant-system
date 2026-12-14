FROM node:20-alpine

WORKDIR /app

# Install dependencies first for better layer caching
COPY package*.json ./
RUN npm ci --omit=dev

# Copy backend source
COPY . .

# Runtime data directories
RUN mkdir -p qrs pictures

EXPOSE 3000

CMD ["node", "app.js"]

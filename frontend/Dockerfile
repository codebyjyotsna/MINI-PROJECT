FROM node:20-alpine

WORKDIR /app

# Install dependencies (will run successfully if package.json exists)
COPY package*.json ./
RUN if [ -f package.json ]; then npm install; fi

# Copy application source
COPY . .

# Run Next.js in development mode
CMD ["npm", "run", "dev"]

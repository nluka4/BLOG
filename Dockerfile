# Stage 1: build the React client into plain HTML, CSS and JS
FROM node:26-slim AS client
WORKDIR /build
COPY site.config.json ./
COPY client/package*.json ./client/
RUN cd client && npm ci
COPY client ./client
RUN cd client && npm run build

# Stage 2: the server, with the finished client copied in
FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
COPY --from=client /build/client/dist ./client/dist
EXPOSE 3000
CMD ["node", "server.js"]

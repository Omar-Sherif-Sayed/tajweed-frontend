# The production image of tajweed-frontend: the Angular server (server-side rendering) on Node 22, as a user without
# privileges. The backend's address is written into the browser's files, so an image belongs to one address.
# Build:  docker build --build-arg API_URL=https://api.example.org -t tajweed-frontend .
# Run:    docker run -p 4000:4000 -e NG_ALLOWED_HOSTS=example.org \
#                    -v ./qf-fonts:/app/browser/qf-fonts:ro tajweed-frontend
# The whole stack (HTTPS, database, backend): tajweed-docs/docs/deployment/README.md.

FROM node:22-slim AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig.json tsconfig.app.json .postcssrc.json ./
COPY public public
COPY src src
ARG API_URL
RUN test -n "$API_URL" || { echo "API_URL is missing: --build-arg API_URL=https://api.example.org" >&2; exit 1; }
RUN sed -i "s#https://api.example.invalid#${API_URL}#" src/environments/environment.ts \
    && grep -qF "'${API_URL}'" src/environments/environment.ts \
    && npx ng build

FROM node:22-slim
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=build /workspace/dist/tajweed-frontend/ ./
USER node
EXPOSE 4000
CMD ["node", "server/server.mjs"]

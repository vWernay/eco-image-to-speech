# syntax=docker/dockerfile:1

FROM node:26-slim AS base
WORKDIR /app

ENV ONNXRUNTIME_NODE_INSTALL=skip

RUN npm install -g pnpm@12.23.0

FROM base AS manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/node_server/package.json apps/node_server/

FROM manifests AS build
RUN pnpm install --frozen-lockfile --filter node_server
COPY apps/node_server/tsconfig.json apps/node_server/tsconfig.build.json apps/node_server/
COPY apps/node_server/src apps/node_server/src
RUN pnpm --filter node_server build

FROM manifests AS prod-deps
RUN pnpm install --frozen-lockfile --filter node_server --prod

FROM node:26-slim AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app/apps/node_server
COPY --from=prod-deps /app/node_modules /app/node_modules
COPY --from=prod-deps /app/apps/node_server ./
COPY --from=build /app/apps/node_server/dist ./dist

RUN pkg="$(dirname "$(node -p 'require.resolve("@huggingface/transformers")')")/.." \
  && mkdir /models \
  && ln -s /models "$pkg/.cache" \
  && chown node:node /models
VOLUME /models

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s \
  CMD node -e "fetch('http://localhost:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]

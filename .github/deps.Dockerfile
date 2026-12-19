FROM node:22-bookworm-slim
WORKDIR /deps
COPY package.json .
RUN npm install -g npm@11.6.2 --ignore-scripts --no-fund --no-audit && npm --version
RUN npm install --ignore-scripts --no-fund --no-audit
ENV NEXT_TELEMETRY_DISABLED=1 npm_config_cache=/tmp/npm

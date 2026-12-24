# One file for every app: docker build --build-arg APP=api-gateway -t api-gateway .
# Migrations: docker build --target migrate -t migrate .
FROM node:24-alpine AS source
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .

FROM source AS migrate
USER node
CMD ["yarn", "migration:run"]

FROM source AS build
ARG APP
RUN test -n "$APP" && yarn nest build "$APP"

FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production && yarn cache clean

FROM node:24-alpine
ARG APP
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist/apps/$APP ./dist
USER node
CMD ["node", "dist/main"]

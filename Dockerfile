# SiteZeka demo — internet yayını (Render / herhangi bir Docker barındırma).
# Yalnızca SAHTE demo verisi: veritabanı her açılışta imajın içindeki temiz seed'den başlar.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN corepack enable

WORKDIR /app
ENV CI=true \
    NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL="file:./dev.db" \
    DEMO_MODE=true

COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm exec prisma generate \
 && pnpm exec prisma migrate deploy \
 && pnpm exec tsx prisma/seed.ts \
 && pnpm exec tsx prisma/kontrol.ts
RUN pnpm --filter @sitezeka/web build

ENV NODE_ENV=production PORT=3000
EXPOSE 3000
WORKDIR /app/apps/web
# Sunucu cwd=apps/web ister (şablonlar ve demo dosyaları ../../ altından okunur).
CMD ["sh", "-c", "exec node_modules/.bin/next start -H 0.0.0.0 -p ${PORT:-3000}"]

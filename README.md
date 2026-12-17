# Boganti

Bilingual (English & Arabic) web application and admin panel for Boganti, built with Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma (PostgreSQL), and `next-intl`.

## Requirements

- Node.js 20.9+ (Node 22 LTS recommended)
- PostgreSQL 14+

## Local Development

1. Copy the example environment file and fill in your local values (`DATABASE_URL`, `JWT_SECRET`, `NEXT_PUBLIC_SITE_URL`, `IP_HASH_SALT`):

   ```bash
   cp .env.example .env
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Run database migrations and seed initial data:

   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```

4. Start the development server (runs on `http://localhost:3200`):

   ```bash
   npm run dev
   ```

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server on port `3200` |
| `npm run build` | Generate Prisma Client and create production build |
| `npm run start` | Start the production Next.js server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run db:migrate` | Run `prisma migrate dev` |
| `npm run db:migrate:deploy` | Run `prisma migrate deploy` |
| `npm run db:seed` | Seed database content via `prisma/seed.ts` |
| `npm run db:studio` | Open Prisma Studio |

## Deployment

For production setup on Ubuntu with CloudPanel, PM2, and Cloudflare, see [docs/DEPLOY.md](docs/DEPLOY.md).

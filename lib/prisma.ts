import { PrismaClient } from "@prisma/client";

/**
 * Database connections per process. `next build` renders pages in several
 * worker processes at once, each with its own pool. Prisma's default pool
 * (2 per CPU core + 1) in every worker ran PostgreSQL out of connections on a
 * many-core server, and pages were built without their data. A
 * connection_limit or pool_timeout already in DATABASE_URL wins.
 */
function databaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url) return url;
  const building = process.env.NEXT_PHASE === "phase-production-build";
  const extra = [
    /[?&]connection_limit=/.test(url) ? "" : `connection_limit=${building ? 2 : 5}`,
    /[?&]pool_timeout=/.test(url) ? "" : "pool_timeout=20",
  ].filter(Boolean);
  return extra.length ? `${url}${url.includes("?") ? "&" : "?"}${extra.join("&")}` : url;
}

/** The database restarting, refusing connections or out of them: worth another try. */
const TRANSIENT =
  /P1001|P1002|P1008|P1017|P2024|P2037|too many (clients|connections)|ECONNREFUSED|ECONNRESET|Can't reach database server|server (has )?closed the connection|Connection terminated|the database system is (starting up|shutting down|in recovery mode)|terminating connection due to administrator command/i;
/** The query never reached the database, so even a write is safe to send again. */
const NEVER_SENT = /P1001|P2024|P2037|too many (clients|connections)|ECONNREFUSED|Can't reach database server|the database system is starting up/i;
const READS = new Set(["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy"]);
const ATTEMPTS = 4; // waits 0.5 s, 1 s, 1.5 s between them

function errorText(err: unknown): string {
  const e = err as { code?: unknown; errorCode?: unknown; message?: unknown } | null;
  return `${e?.code ?? ""} ${e?.errorCode ?? ""} ${e?.message ?? String(err)}`;
}

function createClient() {
  return new PrismaClient({
    datasourceUrl: databaseUrl(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  }).$extends({
    query: {
      $allModels: {
        // A short database hiccup (restart, crash recovery, too many connections) is retried
        // instead of failing the page. A failure that remains is thrown: the site then keeps
        // serving the last good page instead of caching an empty one.
        async $allOperations({ model, operation, args, query }) {
          for (let attempt = 1; ; attempt++) {
            try {
              return await query(args);
            } catch (err) {
              const text = errorText(err);
              const retry = attempt < ATTEMPTS && (READS.has(operation) ? TRANSIENT : NEVER_SENT).test(text);
              if (!retry) throw err;
              console.warn(`[db] ${model}.${operation} failed (attempt ${attempt} of ${ATTEMPTS}), retrying: ${text.split("\n").filter(Boolean).pop()?.trim()}`);
              await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
            }
          }
        },
      },
    },
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

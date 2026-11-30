import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Prisma over the `pg` driver adapter, so the same code runs on Node (local) and on
 * Cloudflare Workers. Workers forbid sharing a connection between requests, so there
 * one client is made per request (keyed on the request's context); on Node one client
 * is shared by the whole server.
 */
function create(onWorkers: boolean) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: onWorkers ? 1 : 10 }),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };
const perRequest = new WeakMap<object, PrismaClient>();

/** The request's context on Workers (OpenNext keeps it in async storage). */
function requestKey(): object | null {
  const sym = Symbol.for("__cloudflare-context__");
  const ctx = (globalThis as Record<symbol, { ctx?: object } | undefined>)[sym];
  return ctx?.ctx ?? null;
}

function client(): PrismaClient {
  if (onWorkers) {
    const key = requestKey();
    if (!key) return create(true);
    let c = perRequest.get(key);
    if (!c) perRequest.set(key, (c = create(true)));
    return c;
  }
  return (globalForPrisma.prisma ??= create(false));
}

/** Use like a normal PrismaClient; each access resolves to the right client. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const c = client();
    const v = Reflect.get(c, prop, c);
    return typeof v === "function" ? v.bind(c) : v;
  },
});

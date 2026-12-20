import { PrismaClient } from '@prisma/client';

function getOptimizedDatabaseUrl(): string | undefined {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return rawUrl;

  try {
    const url = new URL(rawUrl);
    // Supabase Connection Pooler: port 5432 is Session Mode (limited to 15 clients).
    // Port 6543 is Transaction Mode (designed for serverless & high concurrency).
    if (url.hostname.includes('pooler.supabase.com')) {
      if (url.port === '5432' || !url.port) {
        url.port = '6543';
      }
      url.searchParams.set('pgbouncer', 'true');
      const currentLimit = Number(url.searchParams.get('connection_limit') || '0');
      if (!url.searchParams.has('connection_limit') || currentLimit === 1) {
        url.searchParams.set('connection_limit', '5');
      }
      if (!url.searchParams.has('pool_timeout')) {
        url.searchParams.set('pool_timeout', '20');
      }
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}

const optimizedUrl = getOptimizedDatabaseUrl();

const prismaClientSingleton = () => {
  return new PrismaClient({
    datasources: optimizedUrl ? { db: { url: optimizedUrl } } : undefined,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
};

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof prismaClientSingleton> | undefined;
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;

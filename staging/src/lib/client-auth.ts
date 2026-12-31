export interface ClientUser {
  id: string;
  nim_nip: string;
  name: string;
  email?: string | null;
  role: 'MAHASISWA' | 'AKADEMISI' | 'ADMIN';
  scope_level?: string | null;
  must_change_pwd?: boolean;
  created_at?: string;
}

export interface AuthMeResult {
  ok: boolean;
  status: number;
  user: ClientUser | null;
  reason?: string;
}

export interface ClientCategory {
  id: number;
  category_name: string;
  description?: string | null;
}

const AUTH_CACHE_TTL_MS = 15_000;
let cachedAuth: AuthMeResult | null = null;
let cachedAuthAt = 0;
let inFlightAuth: Promise<AuthMeResult> | null = null;

export function invalidateAuthMeCache(): void {
  cachedAuth = null;
  cachedAuthAt = 0;
}

export function fetchAuthMe(options?: { force?: boolean }): Promise<AuthMeResult> {
  const force = Boolean(options?.force);

  if (!force && cachedAuth && Date.now() - cachedAuthAt < AUTH_CACHE_TTL_MS) {
    return Promise.resolve(cachedAuth);
  }

  if (!force && inFlightAuth) {
    return inFlightAuth;
  }

  const request = fetch('/api/auth/me', { cache: 'no-store' })
    .then(async (res): Promise<AuthMeResult> => {
      const data = await res.json().catch(() => null);
      const result: AuthMeResult = res.ok
        ? {
            ok: true,
            status: res.status,
            user: data?.user ?? null,
          }
        : {
            ok: false,
            status: res.status,
            user: null,
            reason: data?.reason,
          };

      cachedAuth = result;
      cachedAuthAt = Date.now();
      return result;
    })
    .catch((): AuthMeResult => ({
      ok: false,
      status: 0,
      user: null,
    }))
    .finally(() => {
      if (inFlightAuth === request) {
        inFlightAuth = null;
      }
    });

  inFlightAuth = request;
  return request;
}

const CATEGORIES_CACHE_TTL_MS = 300_000;
let cachedCategories: ClientCategory[] | null = null;
let cachedCategoriesAt = 0;
let inFlightCategories: Promise<ClientCategory[]> | null = null;

export function fetchCategoriesCached(options?: { force?: boolean }): Promise<ClientCategory[]> {
  const force = Boolean(options?.force);

  if (!force && cachedCategories && Date.now() - cachedCategoriesAt < CATEGORIES_CACHE_TTL_MS) {
    return Promise.resolve(cachedCategories);
  }

  if (!force && inFlightCategories) {
    return inFlightCategories;
  }

  const request = fetch('/api/categories')
    .then(async (res): Promise<ClientCategory[]> => {
      if (!res.ok) return cachedCategories ?? [];
      const data = await res.json().catch(() => null);
      const list = Array.isArray(data?.categories) ? (data.categories as ClientCategory[]) : [];
      cachedCategories = list;
      cachedCategoriesAt = Date.now();
      return list;
    })
    .catch((): ClientCategory[] => cachedCategories ?? [])
    .finally(() => {
      if (inFlightCategories === request) {
        inFlightCategories = null;
      }
    });

  inFlightCategories = request;
  return request;
}

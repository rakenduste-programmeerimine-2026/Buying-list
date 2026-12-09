/**
 * Lihtne kasutajapõhine päringute piiraja (fixed window) muutvatele päringutele.
 *
 * Miks: anonüümne kasutaja luuakse automaatselt, seega võiks skript saata
 * tuhandeid „lisa pood/toode“ päringuid ja täita andmebaasi. Piirang on
 * kasutaja (JWT `sub`) kohta, mitte IP kohta, sest IP-d saab proksi taga võltsida
 * ja kõik Next.js serveri päringud jõuavad Supabase'i samalt IP-lt.
 *
 * Piirang hoitakse serveri mälus. Mitme serveri-instantsi korral (nt Vercel)
 * on piir instantsi kohta – see on teadlik lihtsustus; tootmises sobiks
 * jagatud hoidla (nt Redis / Upstash) või andmebaasi trigger.
 */

export type RateLimitOptions = {
  /** Lubatud päringute arv ühes aknas. */
  limit: number;
  /** Akna pikkus millisekundites. */
  windowMs: number;
  /** Kõige rohkem jälgitavaid võtmeid (mälu kaitse). */
  maxKeys?: number;
};

export type RateLimitResult = { allowed: true; remaining: number } | { allowed: false; retryAfterSeconds: number };

type Bucket = { count: number; resetAt: number };

export type RateLimiter = {
  take(key: string, now?: number): RateLimitResult;
  reset(): void;
  size(): number;
};

export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: RateLimitOptions): RateLimiter {
  if (!Number.isInteger(limit) || limit < 1) throw new Error("limit peab olema positiivne täisarv");
  if (!(windowMs > 0)) throw new Error("windowMs peab olema positiivne");

  const buckets = new Map<string, Bucket>();

  function prune(now: number) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
    // Kui kõik aknad on veel kehtivad, kustuta vanimad (Map hoiab lisamise järjekorda).
    while (buckets.size >= maxKeys) {
      const oldest = buckets.keys().next().value as string;
      buckets.delete(oldest);
    }
  }

  return {
    take(key, now = Date.now()) {
      let bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        if (!bucket && buckets.size >= maxKeys) prune(now);
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.delete(key);
        buckets.set(key, bucket);
      }
      if (bucket.count >= limit) {
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
      }
      bucket.count += 1;
      return { allowed: true, remaining: limit - bucket.count };
    },
    reset() {
      buckets.clear();
    },
    size() {
      return buckets.size;
    },
  };
}

/** Muutvad päringud: 60 minutis ühe kasutaja kohta (tavakasutuseks palju, skriptile vähe). */
export const WRITE_LIMIT = { limit: 60, windowMs: 60_000 } as const;

export const writeRateLimiter = createRateLimiter(WRITE_LIMIT);

export const RATE_LIMITED_MESSAGE = "Liiga palju muudatusi lühikese aja jooksul. Oota hetk ja proovi uuesti.";

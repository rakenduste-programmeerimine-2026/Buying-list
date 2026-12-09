import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRateLimiter, WRITE_LIMIT } from "@/lib/data/rateLimit";
import { createFakeSupabase, store } from "./helpers/fakeSupabase";

describe("createRateLimiter", () => {
  it("lubab limiidini, siis keeldub ja ütleb, millal uuesti proovida", () => {
    const rl = createRateLimiter({ limit: 3, windowMs: 10_000 });
    expect(rl.take("u", 0)).toEqual({ allowed: true, remaining: 2 });
    expect(rl.take("u", 1)).toEqual({ allowed: true, remaining: 1 });
    expect(rl.take("u", 2)).toEqual({ allowed: true, remaining: 0 });
    expect(rl.take("u", 2_500)).toEqual({ allowed: false, retryAfterSeconds: 8 });
  });

  it("uus aken algab pärast windowMs möödumist", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1_000 });
    expect(rl.take("u", 0).allowed).toBe(true);
    expect(rl.take("u", 999).allowed).toBe(false);
    expect(rl.take("u", 1_000).allowed).toBe(true);
  });

  it("eri kasutajad ei mõjuta üksteist", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1_000 });
    expect(rl.take("a", 0).allowed).toBe(true);
    expect(rl.take("b", 0).allowed).toBe(true);
    expect(rl.take("a", 0).allowed).toBe(false);
  });

  it("retryAfterSeconds on vähemalt 1", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1_000 });
    rl.take("u", 0);
    expect(rl.take("u", 999)).toEqual({ allowed: false, retryAfterSeconds: 1 });
  });

  it("mälu on piiratud: vanad võtmed kustutatakse", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 3 });
    for (let i = 0; i < 10; i++) rl.take(`u${i}`, i);
    expect(rl.size()).toBeLessThanOrEqual(3);
    // Aegunud aknad eemaldatakse enne kehtivaid.
    const rl2 = createRateLimiter({ limit: 1, windowMs: 100, maxKeys: 2 });
    rl2.take("old", 0);
    rl2.take("fresh", 150);
    rl2.take("new", 160);
    expect(rl2.size()).toBe(2);
    expect(rl2.take("fresh", 170).allowed).toBe(false); // „fresh“ jäi alles
  });

  it("reset() tühjendab", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1_000 });
    rl.take("u", 0);
    rl.reset();
    expect(rl.size()).toBe(0);
    expect(rl.take("u", 0).allowed).toBe(true);
  });

  it("keeldub vigastest seadetest", () => {
    expect(() => createRateLimiter({ limit: 0, windowMs: 1 })).toThrow();
    expect(() => createRateLimiter({ limit: 1.5, windowMs: 1 })).toThrow();
    expect(() => createRateLimiter({ limit: 1, windowMs: 0 })).toThrow();
  });
});

const state = vi.hoisted(() => ({ fake: null as ReturnType<typeof createFakeSupabase> | null }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => state.fake!.db) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const storesRoute = await import("@/app/api/stores/route");
const storeActions = await import("@/lib/actions/stores");

const post = (name: string) =>
  new Request("http://localhost:3000/api/stores", {
    method: "POST",
    headers: { host: "localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ name }),
  });

describe("muutvate päringute piirang (API + Server Actions)", () => {
  beforeEach(() => {
    state.fake = createFakeSupabase();
  });

  it(`POST /api/stores: ${WRITE_LIMIT.limit} lubatud, järgmine → 429 + Retry-After, andmebaasi ei küsita`, async () => {
    for (let i = 0; i < WRITE_LIMIT.limit; i++) {
      state.fake!.respond({ data: store({ name: `Pood ${i}` }) });
      expect((await storesRoute.POST(post(`Pood ${i}`))).status).toBe(201);
    }
    const callsBefore = state.fake!.calls.length;
    const res = await storesRoute.POST(post("Üks liiga palju"));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toMatchObject({ code: "RATE_LIMITED" });
    expect(state.fake!.calls.length).toBe(callsBefore);
  });

  it("lugemist ei piirata", async () => {
    for (let i = 0; i < WRITE_LIMIT.limit + 5; i++) {
      state.fake!.respond({ data: [] });
      expect((await storesRoute.GET()).status).toBe(200);
    }
  });

  it("piirang on kasutaja kohta: teine kasutaja saab edasi", async () => {
    for (let i = 0; i < WRITE_LIMIT.limit; i++) await storeActions.createStore(`P${i}`);
    expect(await storeActions.createStore("x")).toMatchObject({ ok: false, code: "RATE_LIMITED" });
    state.fake!.auth.user = { id: "55555555-5555-4555-8555-555555555555", is_anonymous: true };
    state.fake!.respond({ data: store() });
    expect(await storeActions.createStore("x")).toMatchObject({ ok: true });
  });

  it("väljalogitud kasutaja saab 401, mitte 429 (piirang ei kuluta)", async () => {
    state.fake!.signOut();
    expect((await storesRoute.POST(post("x"))).status).toBe(401);
  });
});

describe("GET /api/health", () => {
  afterEach(() => vi.unstubAllEnvs());
  const health = () => import("@/app/api/health/route");

  it("seadistus olemas → 200 ok, ei avalda võtmeid", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "salajane-anon-vaartus");
    const res = (await health()).GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body).toMatchObject({ status: "ok", checks: { supabaseConfig: "ok" } });
    expect(JSON.stringify(body)).not.toContain("salajane");
    expect(JSON.stringify(body)).not.toContain("abc.supabase.co");
  });

  it("seadistus puudub → 503 degraded", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const res = (await health()).GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: "degraded", checks: { supabaseConfig: "missing" } });
  });
});

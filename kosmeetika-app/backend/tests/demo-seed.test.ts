import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_DATA, seedDemoData } from "@/lib/data/demo";
import { createFakeSupabase, product, store, type Response } from "./helpers/fakeSupabase";

const state = vi.hoisted(() => ({ fake: null as ReturnType<typeof createFakeSupabase> | null }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => state.fake!.db) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const route = await import("@/app/api/dev/seed/route");

const id = (n: number) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** Vastuste järjekord täielikuks seemneks: getStores, siis iga pood + tooted (+ märge). */
function fullSeedResponses(existing: string[] = []): Response[] {
  const out: Response[] = [{ data: existing.map((name, i) => store({ id: id(900 + i), name })) }];
  let n = 0;
  for (const [storeName, items] of DEMO_DATA) {
    if (existing.some((e) => e.toLowerCase() === storeName.toLowerCase())) continue;
    const storeId = id(++n);
    out.push({ data: store({ id: storeId, name: storeName }) });
    for (const [productName, needed] of items) {
      const productId = id(++n);
      out.push({ data: product({ id: productId, store_id: storeId, name: productName }) });
      if (needed) out.push({ data: product({ id: productId, store_id: storeId, name: productName, is_needed: true }) });
    }
  }
  return out;
}

const totalProducts = DEMO_DATA.reduce((sum, [, items]) => sum + items.length, 0);
const neededProducts = DEMO_DATA.reduce((sum, [, items]) => sum + items.filter(([, n]) => n).length, 0);

beforeEach(() => {
  state.fake = createFakeSupabase();
});

describe("seedDemoData", () => {
  it("lisab kõik demo poed ja tooted ning märgib „vaja juurde“", async () => {
    state.fake!.respond(...fullSeedResponses());
    const result = await seedDemoData(state.fake!.db);
    expect(result).toEqual({ ok: true, data: { stores: DEMO_DATA.length, products: totalProducts, skipped: [] } });
    const updates = state.fake!.calls.filter((c) => c.chain.some(([m]) => m === "update"));
    expect(updates).toHaveLength(neededProducts);
  });

  it("ei lisa uuesti poode, mis on juba olemas (suurtäht ei loe)", async () => {
    state.fake!.respond(...fullSeedResponses(["douglas"]));
    const result = await seedDemoData(state.fake!.db);
    expect(result).toMatchObject({ ok: true, data: { stores: DEMO_DATA.length - 1, skipped: ["Douglas"] } });
  });

  it("korduval käivitamisel ei lisata midagi", async () => {
    state.fake!.respond({ data: DEMO_DATA.map(([name], i) => store({ id: id(i + 1), name })) });
    const result = await seedDemoData(state.fake!.db);
    expect(result).toEqual({
      ok: true,
      data: { stores: 0, products: 0, skipped: DEMO_DATA.map(([name]) => name) },
    });
    expect(state.fake!.calls).toHaveLength(1);
  });

  it("andmebaasi viga katkestab ja tagastab selge vea", async () => {
    state.fake!.respond({ data: [] }, { error: { code: "42501" } });
    expect(await seedDemoData(state.fake!.db)).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("poodide lugemise viga tagastatakse", async () => {
    state.fake!.respond({ error: { code: "42501" } });
    expect(await seedDemoData(state.fake!.db)).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("toote lisamise ja märkimise vead tagastatakse", async () => {
    const [, items] = DEMO_DATA[0];
    const firstNeeded = items[0][1];
    state.fake!.respond({ data: [] }, { data: store({ id: id(1), name: DEMO_DATA[0][0] }) }, { error: { code: "42501" } }, { data: true });
    expect(await seedDemoData(state.fake!.db)).toMatchObject({ ok: false });

    state.fake = createFakeSupabase();
    expect(firstNeeded).toBe(true); // esimene toode on märgitud → järgmine päring on märge
    state.fake.respond(
      { data: [] },
      { data: store({ id: id(1), name: DEMO_DATA[0][0] }) },
      { data: product({ id: id(2), store_id: id(1) }) },
      { error: { code: "42501" } },
    );
    expect(await seedDemoData(state.fake.db)).toMatchObject({ ok: false, code: "FORBIDDEN" });
  });

  it("demo nimed vastavad valideerimisreeglitele", () => {
    for (const [storeName, items] of DEMO_DATA) {
      expect(storeName.trim().length).toBeGreaterThan(0);
      expect(storeName.length).toBeLessThanOrEqual(100);
      for (const [name] of items) expect(name.length).toBeLessThanOrEqual(100);
    }
  });
});

describe("POST /api/dev/seed", () => {
  afterEach(() => vi.unstubAllEnvs());

  const post = (headers: Record<string, string> = {}) =>
    new Request("http://localhost:3000/api/dev/seed", { method: "POST", headers: { host: "localhost:3000", ...headers } });

  it("vaikimisi väljas → 404 ja andmebaasi ei puudutata", async () => {
    const res = await route.POST(post());
    expect(res.status).toBe(404);
    expect(state.fake!.calls).toHaveLength(0);
  });

  it("ENABLE_DEMO_SEED=true → 201 ja kokkuvõte", async () => {
    vi.stubEnv("ENABLE_DEMO_SEED", "true");
    state.fake!.respond(...fullSeedResponses());
    const res = await route.POST(post({ origin: "http://localhost:3000" }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ stores: DEMO_DATA.length, products: totalProducts, skipped: [] });
  });

  it("teiselt saidilt → 403", async () => {
    vi.stubEnv("ENABLE_DEMO_SEED", "true");
    const res = await route.POST(post({ origin: "https://evil.example" }));
    expect(res.status).toBe(403);
    expect(state.fake!.calls).toHaveLength(0);
  });

  it("sisse logimata → 401", async () => {
    vi.stubEnv("ENABLE_DEMO_SEED", "true");
    state.fake!.signOut();
    expect((await route.POST(post())).status).toBe(401);
  });

  it("andmebaasi viga → veavastus", async () => {
    vi.stubEnv("ENABLE_DEMO_SEED", "true");
    state.fake!.respond({ error: { code: "42501" } });
    expect((await route.POST(post())).status).toBe(403);
  });

  it("piirab ainult väärtust „true“", async () => {
    vi.stubEnv("ENABLE_DEMO_SEED", "1");
    expect((await route.POST(post())).status).toBe(404);
  });
});

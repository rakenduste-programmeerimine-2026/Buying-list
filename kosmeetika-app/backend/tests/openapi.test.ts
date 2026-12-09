import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { statusFor } from "@/lib/http/respond";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const backend = fileURLToPath(new URL("..", import.meta.url));
const apiDir = join(backend, "app", "api");
const spec = JSON.parse(readFileSync(join(backend, "docs", "openapi.json"), "utf8")) as {
  paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
  components: { schemas: { Error: { properties: { code: { enum: string[] } } } } };
};

const METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE"] as const;

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return entry === "route.ts" ? [full] : [];
  });
}

/** backend/app/api/stores/[id]/route.ts → /api/stores/{id} */
function toPath(file: string): string {
  const rel = relative(apiDir, file).split(sep).slice(0, -1).join("/");
  return `/api/${rel}`.replace(/\[([^\]]+)\]/g, "{$1}");
}

const routes = await Promise.all(
  routeFiles(apiDir).map(async (file) => {
    const mod = (await import(file)) as Record<string, unknown>;
    const methods = METHODS.filter((m) => typeof mod[m] === "function").map((m) => m.toLowerCase());
    return { path: toPath(file), methods };
  }),
);

describe("OpenAPI kirjeldus (backend/docs/openapi.json) vastab koodile", () => {
  it("leiab marsruudid", () => {
    expect(routes.length).toBeGreaterThanOrEqual(7);
  });

  it.each(routes)("$path: kõik meetodid on kirjeldatud", ({ path, methods }) => {
    const documented = Object.keys(spec.paths[path] ?? {}).filter((k) => k !== "parameters");
    expect(documented.sort()).toEqual([...methods].sort());
  });

  it("kirjelduses pole otspunkte, mida koodis pole", () => {
    expect(Object.keys(spec.paths).sort()).toEqual(routes.map((r) => r.path).sort());
  });

  it.each(routes)("$path: Next.js marsruut app/ kaustas on olemas", ({ path }) => {
    const rel = path.replace(/^\/api\//, "").replace(/\{([^}]+)\}/g, "[$1]");
    expect(existsSync(join(backend, "..", "app", "api", ...rel.split("/"), "route.ts"))).toBe(true);
  });

  it("veakoodid vastavad backendi koodidele ja HTTP staatustele", () => {
    const codes = spec.components.schemas.Error.properties.code.enum;
    for (const code of codes) expect(statusFor(code as Parameters<typeof statusFor>[0])).toBeTypeOf("number");
    expect(codes).toHaveLength(8);
  });

  it("iga muutev päring kirjeldab 429 vastust", () => {
    for (const [path, ops] of Object.entries(spec.paths)) {
      for (const [method, op] of Object.entries(ops)) {
        if (["post", "patch", "delete"].includes(method)) expect(op.responses, `${method} ${path}`).toHaveProperty("429");
      }
    }
  });
});

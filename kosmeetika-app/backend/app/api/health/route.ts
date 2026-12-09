import { getSupabaseEnv } from "@/lib/supabase/env";
import { json } from "@/lib/http/respond";

export const dynamic = "force-dynamic";

/**
 * GET /api/health – kas server töötab ja Supabase'i seadistus on olemas.
 *
 * Mõeldud demo/deploy kontrolliks (`curl /api/health`). Ei tee andmebaasi
 * päringut ega loo kasutajat, seega seda ei saa kasutada koormuse tekitamiseks.
 * Vastus ei sisalda võtmeid, URL-e ega veateateid – ainult olekud.
 */
export function GET() {
  let supabaseConfig: "ok" | "missing" = "ok";
  try {
    getSupabaseEnv();
  } catch {
    supabaseConfig = "missing";
  }
  const healthy = supabaseConfig === "ok";
  return json(
    { status: healthy ? "ok" : "degraded", checks: { supabaseConfig }, time: new Date().toISOString() },
    healthy ? 200 : 503,
  );
}

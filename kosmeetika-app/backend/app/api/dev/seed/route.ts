import { seedDemoData } from "@/lib/data/demo";
import { failure } from "@/lib/data/result";
import { revalidateStores, withDbWrite } from "@/lib/actions/run";
import { checkSameOrigin } from "@/lib/http/request";
import { errorResponse, json } from "@/lib/http/respond";

export const dynamic = "force-dynamic";

/**
 * POST /api/dev/seed – lisab sisse logitud (ka anonüümsele) kasutajale demo poed ja tooted.
 *
 * Ainult siis, kui serveri keskkonnamuutuja `ENABLE_DEMO_SEED=true` (vaikimisi väljas);
 * muidu 404, nagu otspunkti polekski. Kasutab tavalisi andmefunktsioone, seega
 * kehtivad RLS, valideerimine ja päringupiirang.
 *
 * Brauseri konsoolis (rakenduse lehel):
 *   await fetch("/api/dev/seed", { method: "POST" }).then((r) => r.json())
 */
export async function POST(request: Request) {
  if (process.env.ENABLE_DEMO_SEED !== "true") return errorResponse(failure("NOT_FOUND", "Ei leitud."));
  const originError = checkSameOrigin(request);
  if (originError) return errorResponse(originError);

  const result = await withDbWrite("POST /api/dev/seed", (db) => seedDemoData(db));
  if (!result.ok) return errorResponse(result);
  revalidateStores();
  return json(result.data, 201);
}

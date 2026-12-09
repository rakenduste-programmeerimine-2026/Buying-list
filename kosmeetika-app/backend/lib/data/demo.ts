import { success, type ActionResult } from "./result";
import * as products from "./products";
import * as stores from "./stores";
import type { DbClient } from "./types";

/** Demo andmed live-esitluseks: [poe nimi, [[toote nimi, vaja juurde?], ...]]. */
export const DEMO_DATA: ReadonlyArray<readonly [string, ReadonlyArray<readonly [string, boolean]>]> = [
  [
    "Douglas",
    [
      ["Meigieemalduspadjad", true],
      ["Niisutav näokreem", false],
      ["Ripsmetušš", true],
    ],
  ],
  [
    "Apotheka",
    [
      ["Desinfitseerimisvahend", true],
      ["Ühekordsed kindad (M)", true],
      ["Vatitikud", false],
    ],
  ],
  [
    "Õnne Ilusalongi Hulgi",
    [
      ["Kulmuvärv, pruun", false],
      ["Vahariba 100 tk", true],
    ],
  ],
];

export type DemoSeedResult = { stores: number; products: number; skipped: string[] };

/**
 * Lisab praegusele kasutajale demo poed ja tooted (tavaliste andmefunktsioonidega,
 * seega kehtivad samad valideerimis- ja RLS-reeglid). Juba olemas olevaid poode
 * (sama nimi) ei lisata uuesti, nii et käsku võib korrata.
 */
export async function seedDemoData(db: DbClient): Promise<ActionResult<DemoSeedResult>> {
  const existing = await stores.getStores(db);
  if (!existing.ok) return existing;
  const existingNames = new Set(existing.data.map((s) => s.name.toLocaleLowerCase("et")));

  const result: DemoSeedResult = { stores: 0, products: 0, skipped: [] };
  for (const [storeName, items] of DEMO_DATA) {
    if (existingNames.has(storeName.toLocaleLowerCase("et"))) {
      result.skipped.push(storeName);
      continue;
    }
    const store = await stores.createStore(db, storeName);
    if (!store.ok) return store;
    result.stores += 1;

    for (const [productName, needed] of items) {
      const product = await products.createProduct(db, store.data.id, productName);
      if (!product.ok) return product;
      if (needed) {
        const toggled = await products.toggleProductNeeded(db, product.data.id, true);
        if (!toggled.ok) return toggled;
      }
      result.products += 1;
    }
  }
  return success(result);
}

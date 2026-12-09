# Nõuded, panus ja järgmised sammud

Seis: 9. detsember 2026 (enne lõppesitlust 10. detsembril).

## Tehtud ja tegemata nõuded

### Rakenduse funktsionaalsus

| Nõue | Backend | Frontend | Märkus |
| --- | --- | --- | --- |
| Poe/tootja lisamine | ✅ | ✅ | tühja nime ei saa lisada; max 100 märki |
| Poodide loetelu tähestiku järjekorras | ✅ | ✅ | eesti tähestik (õ, ä, ö, ü õiges kohas) |
| Poe leht toodete nimekirjaga | ✅ | ✅ | |
| Toote lisamine poele | ✅ | ✅ | |
| „Vaja juurde“ märge | ✅ | ✅ | |
| Märgitud tooted nimekirja alguses | ✅ | ✅ | |
| Kõigi märgete eemaldamine korraga | ✅ | ✅ | `POST /api/stores/:id/clear-needed` |
| Poe ja toote kustutamine | ✅ | ✅ | poe kustutamine kustutab ka tooted |
| Poe ja toote ümbernimetamine | ✅ | ⬜ | backend valmis (`PATCH`), kasutajaliides puudub |
| Iga kasutaja privaatne nimekiri | ✅ | ✅ | anonüümne kasutaja + RLS, registreerimist pole vaja |
| Sama nimekiri mitmes seadmes (konto) | ✅ | ⬜ | backend valmis (`upgradeAnonymousUser`, `setPassword`), vorm puudub |
| Selged veateated eesti keeles | ✅ | ✅ | |
| Mobiilisõbralik kujundus | – | ✅ | |

### Mittefunktsionaalsed nõuded (backend)

| Nõue | Seis |
| --- | --- |
| Sisendi valideerimine serveris (Zod) ja andmebaasis (CHECK) | ✅ |
| Row Level Security: igaüks näeb ainult oma andmeid | ✅ SQL valmis ja testitud; ⚠️ Supabase'i projektis rakendamine on Supabase'i omaniku teha (`backend/supabase/sql/`) |
| CSRF-kaitse, päringu suuruse piir, turvapäised | ✅ |
| Muudatuste päringupiirang (rate limit) | ✅ uus: 60/min kasutaja kohta |
| Sõltuvustes teadaolevaid haavatavusi pole | ✅ uus: `npm audit` → 0 |
| Automaattestid + CI | ✅ 336 testi, 25 RLS/piirangu kontrolli, GitHub Actions, `npm audit` CI-s, Dependabot |
| Kogumahu piir andmebaasis | ✅ uus: kuni 200 poodi kasutaja ja 500 toodet poe kohta (`03_limits.sql`) |
| API kirjeldus | ✅ uus: OpenAPI 3.1 (`backend/docs/openapi.json`), testiga koodiga seotud |
| Demo andmed | ✅ uus: `POST /api/dev/seed` (vaikimisi väljas) |
| Seadistusjuhend ja näidis-`.env` ilma saladusteta | ✅ README + `kosmeetika-app/.env.example` |
| Health-kontroll | ✅ uus: `GET /api/health` |

### Kursuse esitamise nimekiri

| Punkt | Kus |
| --- | --- |
| Repo link | https://github.com/rakenduste-programmeerimine-2026/Buying-list |
| Seadistusjuhend + näidis-env | [README → Projekti käivitamine](../README.md#projekti-käivitamine), [`.env.example`](../kosmeetika-app/.env.example) |
| README: probleem, ulatus, edukriteerium | [README](../README.md#probleem-ulatus-ja-edukriteerium) |
| Iga liikme panus | allpool „Panus“ |
| Testid / kontrollid ja tulemused | [`KONTROLLID.md`](../kosmeetika-app/backend/docs/KONTROLLID.md) |
| Kasutajatest ja tagasiside kokkuvõte | ⬜ meeskond lisab (salvestus jagatakse õpetajaga privaatselt) |
| Parenduse tõend või põhjendatud järgmine ülesanne | allpool „Parendused“ ja „Järgmised sammud“ |
| Tehtud ja tegemata nõuded | see fail |

## Panus

Tõendid: git ajalugu (`git log --all --format='%an %ad %s' --date=short`) ja pull requestid.

| Liige | Roll | Panus (tõend) |
| --- | --- | --- |
| Maik Hellamaa | backend | Next.js + Supabase backend: HTTP API, Server Actions, valideerimine, RLS SQL ja testid, autentimine, CI, dokumentatsioon; frontendi ja backendi ühendamine üheks rakenduseks. PR-id [#1](https://github.com/rakenduste-programmeerimine-2026/Buying-list/pull/1)–[#4](https://github.com/rakenduste-programmeerimine-2026/Buying-list/pull/4) ja lõppesitluse parendused (haru `backend-maik`). Kasutas AI-assistenti (Claude); commitid on märgitud `Co-Authored-By`. |
| Markus Parts | frontend | kasutajaliides: poodide loetelu, poe leht, mock- ja HTTP-API klient (haru `Frontend-Markus`, commit „Basic frontend“) |
| Marko Rajang | Supabase / README | README nõuded ja andmemudel, `00_check_rls.sql` parandus (PR [#5](https://github.com/rakenduste-programmeerimine-2026/Buying-list/pull/5)), rakenduse ümbernimetamine (PR [#6](https://github.com/rakenduste-programmeerimine-2026/Buying-list/pull/6)), PR-ide ülevaatus ja ühendamine |
| Raimo Pregel | – | repo loomine („Initial commit“) |

> Meeskond: kontrollige ja täiendage oma rolli kirjeldust enne esitamist.

## Parendused (lõppesitluse eel)

Üksikasjad ja kontrollide tulemused: [`KONTROLLID.md`](../kosmeetika-app/backend/docs/KONTROLLID.md#leitud-ja-parandatud-tõendid-parendusest).

1. **Turvaaugud sõltuvustes parandatud**: 4 → 0 (`npm audit`), sh kriitiline (cross-spawn) ja kõrge (postcss). Ilma Next.js 16 uuenduseta.
2. **Päringupiirang**: üks kasutaja saab teha kuni 60 muudatust minutis, edasi `429 Too Many Requests`. Kaitseb andmebaasi täitmise eest, sest kasutajad tekivad automaatselt.
3. **`/api/health`**: kiire kontroll demo ja deploy jaoks.
4. **README**: probleem, ulatus, edukriteerium ja parandatud seadistusjuhend.
5. **Ülempiirid andmebaasis** (`03_limits.sql`), **demo andmed**, **OpenAPI kirjeldus**, **`npm audit` CI-s + Dependabot**.

## Järgmised sammud (põhjendatud)

| Ülesanne | Miks | Miks mitte praegu |
| --- | --- | --- |
| Rakendada RLS ja piirangute SQL (`02`, `03`) Supabase'i projektis ja kontrollida Security Advisoriga | ilma selleta kaitseb andmeid ainult backend, mitte andmebaas | Supabase'i projekt kuulub teisele liikmele; SQL ja testid on valmis |
| Konto sidumise vorm (e-post + parool) | kosmeetik tahab sama nimekirja telefonis ja arvutis | backend valmis, vaja frontendi vormi |
| Ümbernimetamine kasutajaliideses | kirjavea parandamiseks tuleb praegu kustutada ja uuesti lisada | backend valmis, vaja frontendi |
| Next.js 15 → 16 | uusim versioon, pikem tugi | suur muudatus, mis puudutab ka frontendi; enne esitlust liiga riskantne |
| Jagatud päringupiirang (nt Upstash Redis) või andmebaasi trigger | praegune piirang on serveri mälus, mitme serveri korral instantsi kohta | ühe serveriga demos piisab; vajab lisateenust |
